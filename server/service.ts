/* What a person can do. Clients say what happened; everything that decides what counts is looked up here, never taken from the request. */
import {
  audit,
  levelOf,
  live,
  measure,
  putBack,
  read,
  swap,
  takeBack,
  type Action,
  type Entry,
  type Game,
  type Result,
} from '../src/game/engine.ts'
import { step } from '../src/game/play.ts'
import { mentions } from '../src/lib/buzz.ts'
import { createHash, randomUUID } from 'node:crypto'
import type { Db, Q } from './db.ts'

export class Refused extends Error {
  status: number
  constructor(status: number, code: string) {
    super(code)
    this.status = status
  }
}
export type Kind = 'asks' | 'recs' | 'lists' | 'visits' | 'comments'
const iso = (at: number) => new Date(at).toISOString()

// ---- the history, in and out of the database
type Row = {
  n: number
  at: Date
  kind: Entry['kind']
  ref: string
  key: string
  xp: number
  counts: boolean
  reverses: number | null
  detail: Partial<Entry>
}
async function load(q: Q, person: string): Promise<Game> {
  const rows = await q<Row>(
    'select n, at, kind, ref, key, xp, counts, reverses, detail from xp_events where person = $1 order by n',
    [person],
  )
  const [p] = await q<{ skips: number[] }>('select skips from people where id = $1', [person])
  return {
    user: person,
    v: 2,
    skips: p?.skips,
    log: rows.map((r) => ({
      ...r.detail,
      id: 'e' + r.n,
      at: r.at.getTime(),
      kind: r.kind,
      ref: r.ref,
      key: r.key,
      xp: r.xp,
      counts: r.counts,
      ...(r.reverses === null ? {} : { of: 'e' + r.reverses }),
    })),
  }
}
async function store(q: Q, before: Game, after: Game) {
  for (const e of after.log.slice(before.log.length)) {
    const { id, at, kind, ref, key, xp, counts, of, ...detail } = e,
      n = +id.slice(1),
      back = of ? +of.slice(1) : null
    await q(
      'insert into xp_events (person, n, at, kind, ref, key, xp, counts, reverses, detail) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',
      [after.user, n, iso(at), kind, ref, key, xp, counts, back, JSON.stringify(detail)],
    )
    if (kind === 'off') await q('delete from xp_claims where person = $1 and n = $2', [after.user, back])
    else if (counts || kind === 'on') {
      if (kind !== 'on' || after.log[back!].counts)
        await q('insert into xp_claims (person, key, n) values ($1,$2,$3)', [after.user, key, back ?? n])
    }
  }
  if (after.log.length > before.log.length)
    await q('update people set level = $2 where id = $1', [after.user, levelOf(measure(after.log))])
}
/** One at a time per person, always locked in the same order, so two taps at once can't both be first. */
const lock = async (q: Q, ...people: string[]) => {
  for (const p of [...new Set(people)].sort()) await q('select pg_advisory_xact_lock(hashtextextended($1, 0))', [p])
}
async function act(q: Q, person: string, a: Action): Promise<Result> {
  // eating somewhere can finish someone else's collection
  const lists =
    a.kind === 'visit' || a.kind === 'rec'
      ? await q<{ id: string; by: string; items: { place: string; note: string }[] }>(
          'select id, author as by, items from lists where author <> $1 and removed_at is null and items @> $2::jsonb order by at desc limit 200',
          [person, JSON.stringify([{ place: a.place }])],
        )
      : []
  const g = await load(q, person),
    r = step(g, a, lists, person)
  await store(q, g, r.game)
  return r
}
const one = async <T>(rows: Promise<T[]>, code: string) => {
  const [r] = await rows
  if (!r) throw new Refused(404, code)
  return r
}
const placeOf = (q: Q, id: string) =>
  one(
    q<{ id: string; area: string; cats: string[] }>('select id, area, cats from places where id = $1', [id]),
    'no_such_place',
  )
/** A photo has to be yours. One that someone else already posted still shows, but earns nothing. */
const photoOf = async (q: Q, me: string, id?: string) => {
  if (!id) return
  const p = await one(
    q<{ sha256: string; seen: boolean }>(
      'select p.sha256, exists (select 1 from photos o where o.sha256 = p.sha256 and o.author <> p.author) as seen from photos p where p.id = $1 and p.author = $2',
      [id, me],
    ),
    'no_such_photo',
  )
  return p.seen ? undefined : p.sha256
}
const reply = ({ counts, why, moments, moved }: Result) => ({ counts, why, moments, moved })
const counted = (g: Game) => live(g.log).filter((e) => e.counts).length
/** How many people are behind a place, apart from you: everyone who recommended it, everyone who agreed, and every mention outside Tindi. */
const knownBy = async (q: Q, me: string, place: string) => {
  const [r] = await q<{ n: number; tips: number }>(
    'select count(distinct r.author)::int + coalesce(sum((select count(*) from endorsements e where e.rec = r.id and e.person <> $1)), 0)::int as n, count(*)::int as tips from recs r where r.place = $2 and r.author <> $1 and r.removed_at is null',
    [me, place],
  )
  return { knownBy: r.n + mentions(place).length, tip: r.tips > 0 }
}
/** Two people who like at least two of the same things. */
export const SAME_TASTE = (a: string, b: string) =>
  `(select count(*) from jsonb_array_elements_text(${a}.eats->'likes') x where x in (select jsonb_array_elements_text(${b}.eats->'likes'))) >= 2`

export function service(db: Db, now: () => number = Date.now) {
  /** Same id twice is the same tap twice: the first answer stands and nothing more is earned. */
  const again = { counts: false, repeat: true, moments: [] }
  return {
    recommend: (
      me: string,
      b: {
        id: string
        place: string
        text: string
        been: boolean
        link?: string
        ask?: string
        tags?: string[]
        photo?: string
      },
    ) =>
      db.tx(async (q) => {
        await lock(q, me)
        const p = await placeOf(q, b.place),
          ask = b.ask
            ? await one(
                q<{ author: string }>('select author from asks where id = $1 and removed_at is null', [b.ask]),
                'no_such_question',
              )
            : undefined
        const { knownBy: known } = await knownBy(q, me, p.id)
        await photoOf(q, me, b.photo)
        const made = await q(
          'insert into recs (id, author, place, been, body, link, ask, at, tags, photo) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) on conflict (id) do nothing returning id',
          [
            b.id,
            me,
            p.id,
            b.been,
            b.text.trim(),
            b.link ?? null,
            b.ask ?? null,
            iso(now()),
            b.tags ?? [],
            b.photo ?? null,
          ],
        )
        if (!made.length) return again
        return reply(
          await act(q, me, {
            kind: 'rec',
            ref: b.id,
            at: now(),
            place: p.id,
            area: p.area,
            cats: p.cats,
            text: b.text,
            been: b.been,
            sourced: !!b.link,
            knownBy: known,
            ask: ask && ask.author !== me ? b.ask : undefined,
          }),
        )
      }),
    collect: (
      me: string,
      b: { id: string; title: string; desc?: string; items: { place: string; note: string }[]; photo?: string },
    ) =>
      db.tx(async (q) => {
        await lock(q, me)
        await photoOf(q, me, b.photo)
        const ids = b.items.map((i) => i.place),
          real = await q<{ id: string }>('select id from places where id = any($1)', [ids])
        if (real.length !== new Set(ids).size) throw new Refused(404, 'no_such_place')
        const made = await q(
          'insert into lists (id, author, title, body, items, photo, at) values ($1,$2,$3,$4,$5,$6,$7) on conflict (id) do update set title = excluded.title, body = excluded.body, items = excluded.items, photo = excluded.photo, at = excluded.at where lists.author = excluded.author and lists.removed_at is null returning id',
          [b.id, me, b.title.trim(), (b.desc ?? '').trim(), JSON.stringify(b.items), b.photo ?? null, iso(now())],
        )
        if (!made.length) throw new Refused(403, 'not_yours')
        return reply(await act(q, me, { kind: 'list', ref: b.id, at: now(), places: ids }))
      }),
    visit: (
      me: string,
      b: { id: string; place: string; verdict: string; text?: string; photo?: string; tip?: string },
    ) =>
      db.tx(async (q) => {
        const p = await placeOf(q, b.place),
          tip = b.tip
            ? (
                await q<{ author: string }>(
                  'select author from recs where id = $1 and place = $2 and removed_at is null',
                  [b.tip, p.id],
                )
              )[0]
            : undefined
        await lock(q, me, ...(tip ? [tip.author] : []))
        const photo = await photoOf(q, me, b.photo)
        const made = await q(
          'insert into visits (id, author, place, verdict, body, photo, tip, at) values ($1,$2,$3,$4,$5,$6,$7,$8) on conflict (id) do nothing returning id',
          [b.id, me, p.id, b.verdict, (b.text ?? '').trim(), b.photo ?? null, tip ? b.tip : null, iso(now())],
        )
        if (!made.length) return again
        const r = await act(q, me, {
          kind: 'visit',
          ref: b.id,
          at: now(),
          place: p.id,
          area: p.area,
          cats: p.cats,
          text: b.text ?? '',
          photo,
          ...(await knownBy(q, me, p.id)),
        })
        if (tip)
          await act(q, tip.author, {
            kind: 'followed',
            ref: b.id,
            at: now(),
            by: me,
            self: tip.author === me,
            rec: b.tip!,
          })
        return reply(r)
      }),
    save: (me: string, b: { kind: 'place' | 'list' | 'ask'; ref: string; via?: string }) =>
      db.tx(async (q) => {
        await lock(q, me)
        const p =
          b.kind === 'place'
            ? await placeOf(q, b.ref)
            : (await one(
                q(`select 1 from ${b.kind}s where id::text = $1 and removed_at is null`, [b.ref]),
                'no_such_post',
              ),
              undefined)
        const made = await q(
          'insert into saves (person, kind, ref, via, at) values ($1,$2,$3,$4,$5) on conflict do nothing returning ref',
          [me, b.kind, b.ref, b.via ?? null, iso(now())],
        )
        if (!made.length || !p) return again
        const [tip] = await q<{ yes: boolean; near: boolean }>(
          `select count(*) > 0 as yes, coalesce(bool_or(($3::text is null or r.id::text = $3) and ${SAME_TASTE('w', 'm')}), false) as near from recs r join people w on w.id = r.author join people m on m.id = $2 where r.place = $1 and r.author <> $2 and r.removed_at is null`,
          [p.id, me, b.via ?? null],
        )
        return reply(
          await act(q, me, {
            kind: 'save',
            ref: p.id,
            at: now(),
            place: p.id,
            area: p.area,
            cats: p.cats,
            tip: tip.yes,
            near: tip.near,
          }),
        )
      }),
    unsave: (me: string, kind: string, ref: string) =>
      db
        .q('delete from saves where person = $1 and kind = $2 and ref = $3', [me, kind, ref])
        .then(() => ({ ok: true })),
    comment: (me: string, b: { id: string; about: string; text: string; parent?: string }) =>
      db.tx(async (q) => {
        await lock(q, me)
        const owner = (
          await q<{ author: string }>(
            'select author from asks where id = $1 and removed_at is null union all select author from recs where id = $1 and removed_at is null union all select author from lists where id = $1 and removed_at is null',
            [b.about],
          )
        )[0]
        if (!owner) throw new Refused(404, 'no_such_post')
        const [others] = await q<{ yes: boolean }>(
          'select exists (select 1 from comments where about = $1 and author <> $2) as yes',
          [b.about, me],
        )
        const made = await q(
          'insert into comments (id, author, about, body, at, parent) select $1,$2,$3,$4,$5,(select id from comments where id = $6 and about = $3) on conflict (id) do nothing returning id',
          [b.id, me, b.about, b.text.trim(), iso(now()), b.parent ?? null],
        )
        if (!made.length) return again
        return reply(
          await act(q, me, {
            kind: 'comment',
            ref: b.id,
            on: b.about,
            at: now(),
            text: b.text,
            alone: owner.author === me && !others.yes,
          }),
        )
      }),
    /** It counts for the person who wrote the tip. */
    endorse: (me: string, rec: string) =>
      db.tx(async (q) => {
        const r = await one(
          q<{ author: string }>('select author from recs where id = $1 and removed_at is null', [rec]),
          'no_such_tip',
        )
        if (r.author === me) throw new Refused(409, 'own_tip')
        await lock(q, me, r.author)
        const made = await q(
          'insert into endorsements (rec, person, at) values ($1,$2,$3) on conflict do nothing returning rec',
          [rec, me, iso(now())],
        )
        if (!made.length) return { ok: true, repeat: true }
        const [t] = await q<{ days: number; traded: number }>(
          `select extract(epoch from ($3::timestamptz - p.created_at)) / 86400 as days, (select count(*)::int from endorsements e join recs x on x.id = e.rec where e.person = $2 and x.author = $1 and e.at > $3::timestamptz - interval '30 days') as traded from people p where p.id = $1`,
          [me, r.author, iso(now())],
        )
        await act(q, r.author, {
          kind: 'endorsed',
          ref: rec,
          at: now(),
          by: me,
          self: false,
          accountDays: Number(t.days),
          traded: t.traded,
        })
        return { ok: true }
      }),
    /** The same for a comment. */
    thank: (me: string, comment: string) =>
      db.tx(async (q) => {
        const c = await one(
          q<{ author: string }>('select author from comments where id = $1 and removed_at is null', [comment]),
          'no_such_post',
        )
        if (c.author === me) throw new Refused(409, 'own_comment')
        await lock(q, me, c.author)
        const made = await q(
          'insert into comment_thanks (comment, person, at) values ($1,$2,$3) on conflict do nothing returning comment',
          [comment, me, iso(now())],
        )
        if (!made.length) return { ok: true, repeat: true }
        const [t] = await q<{ days: number; traded: number }>(
          `select extract(epoch from ($3::timestamptz - p.created_at)) / 86400 as days, (select count(*)::int from comment_thanks e join comments x on x.id = e.comment where e.person = $2 and x.author = $1 and e.at > $3::timestamptz - interval '30 days') as traded from people p where p.id = $1`,
          [me, c.author, iso(now())],
        )
        await act(q, c.author, {
          kind: 'thanked',
          ref: comment,
          at: now(),
          by: me,
          self: false,
          accountDays: Number(t.days),
          traded: t.traded,
        })
        return { ok: true }
      }),
    unthank: (me: string, comment: string) =>
      db.tx(async (q) => {
        const c = await one(
          q<{ author: string }>('select author from comments where id = $1', [comment]),
          'no_such_post',
        )
        await lock(q, me, c.author)
        const gone = await q('delete from comment_thanks where comment = $1 and person = $2 returning comment', [
          comment,
          me,
        ])
        if (gone.length) {
          const g = await load(q, c.author)
          await store(q, g, takeBack(g, comment, now(), me, false))
        }
        return { ok: true }
      }),
    unendorse: (me: string, rec: string) =>
      db.tx(async (q) => {
        const r = await one(q<{ author: string }>('select author from recs where id = $1', [rec]), 'no_such_tip')
        await lock(q, me, r.author)
        const gone = await q('delete from endorsements where rec = $1 and person = $2 returning rec', [rec, me])
        if (gone.length) {
          const g = await load(q, r.author)
          await store(q, g, takeBack(g, rec, now(), me, false))
        }
        return { ok: true }
      }),
    /** Yours to delete and restore. An admin can delete anyone's, and what it counted towards goes with it. */
    remove: (me: string, kind: Kind, id: string, back = false, admin = false) =>
      db.tx(async (q) => {
        const [post] = await q<{ author: string }>(
          `select author from ${kind} where id = $1 and removed_at is ${back ? 'not null' : 'null'}`,
          [id],
        )
        if (!post || (post.author !== me && !admin)) throw new Refused(404, 'no_such_post')
        const tip =
            kind === 'visits'
              ? (
                  await q<{ author: string }>(
                    'select r.author from visits v join recs r on r.id = v.tip where v.id = $1',
                    [id],
                  )
                )[0]?.author
              : undefined,
          all = new Set([post.author, ...(tip ? [tip] : [])])
        await lock(q, ...all)
        const hit = await q(
          `update ${kind} set removed_at = $2 where id = $1 and removed_at is ${back ? 'not null' : 'null'} returning id`,
          [id, back ? null : iso(now())],
        )
        if (!hit.length) throw new Refused(404, 'no_such_post')
        if (admin) await q('update reports set closed_at = $2 where ref = $1 and closed_at is null', [id, iso(now())])
        let lost = 0
        for (const p of all) {
          const g = await load(q, p),
            after = back ? putBack(g, id, now()) : takeBack(g, id, now(), undefined, p === post.author)
          await store(q, g, after)
          if (p === me) lost = counted(g) - counted(after)
        }
        return { ok: true, lost }
      }),
    /** Swaps one of your three challenges for the next in its group. */
    swap: (me: string, group: 0 | 1 | 2) =>
      db.tx(async (q) => {
        await lock(q, me)
        await q('update people set skips = $2 where id = $1', [me, swap(await load(q, me), group).skips])
        return { ok: true }
      }),
    ask: (
      me: string,
      b: { id: string; title: string; body?: string; area?: string; cat?: string; budget?: string; photo?: string },
    ) =>
      db.tx(async (q) => {
        await photoOf(q, me, b.photo)
        await q(
          'insert into asks (id, author, title, body, area, cat, budget, photo, at) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict (id) do nothing',
          [
            b.id,
            me,
            b.title.trim(),
            (b.body ?? '').trim(),
            b.area ?? null,
            b.cat ?? null,
            b.budget ?? null,
            b.photo ?? null,
            iso(now()),
          ],
        )
        return again
      }),
    addPlace: async (me: string, b: { id: string; name: string; area: string; cat?: string }) => {
      const [n] = await db.q<{ n: number }>('select count(*)::int as n from places where added_by = $1 and at > $2', [
        me,
        iso(now() - 864e5),
      ])
      if (n.n >= 10) throw new Refused(429, 'enough_places')
      await db.q(
        'insert into places (id, name, area, cats, added_by, at) values ($1,$2,$3,$4,$5,$6) on conflict (id) do nothing',
        [b.id, b.name.trim(), b.area, b.cat ? [b.cat] : [], me, iso(now())],
      )
      return { ok: true }
    },
    photo: async (me: string, bytes: Uint8Array) => {
      if (bytes.length > 600_000) throw new Refused(413, 'too_big')
      if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) throw new Refused(415, 'not_a_jpeg')
      const [n] = await db.q<{ n: number }>('select count(*)::int as n from photos where author = $1 and at > $2', [
        me,
        iso(now() - 864e5),
      ])
      if (n.n >= 30) throw new Refused(429, 'enough_photos')
      const id = randomUUID()
      await db.q('insert into photos (id, author, sha256, bytes, at) values ($1,$2,$3,$4,$5)', [
        id,
        me,
        createHash('sha256').update(bytes).digest('hex'),
        Buffer.from(bytes),
        iso(now()),
      ])
      return { id }
    },
    seePhoto: async (id: string) =>
      (await one(db.q<{ bytes: Buffer }>('select bytes from photos where id = $1', [id]), 'no_such_photo')).bytes,
    follow: async (me: string, who: string, on: boolean) => {
      if (me === who) throw new Refused(409, 'yourself')
      await db.q(
        on
          ? 'insert into follows (person, who, at) select $1, id, $3 from people where id = $2 on conflict do nothing'
          : 'delete from follows where person = $1 and who = $2',
        on ? [me, who, iso(now())] : [me, who],
      )
      return { ok: true }
    },
    /** Everything about you that you can change. */
    update: async (
      me: string,
      p: { name: string; taste: string; areas: string[]; look?: unknown; eats?: unknown; follow?: string[] },
    ) => {
      await db.q('update people set name = $2, taste = $3, areas = $4, look = $5, eats = $6 where id = $1', [
        me,
        p.name,
        p.taste,
        p.areas,
        JSON.stringify(p.look ?? null),
        JSON.stringify(p.eats ?? null),
      ])
      for (const w of p.follow ?? [])
        await db.q(
          'insert into follows (person, who, at) select $1, id, $3 from people where id = $2 and id <> $1 on conflict do nothing',
          [me, w, iso(now())],
        )
      return { ok: true }
    },
    /** The person and everything they posted, gone for good. What they did for others still counts. */
    erase: (me: string) =>
      db.tx(async (q) => {
        await lock(q, me)
        await q('delete from sign_in_links where email = (select email from accounts where person = $1)', [me])
        await q('delete from people where id = $1', [me])
        return { ok: true }
      }),
    report: async (me: string, b: { kind: Kind; ref: string; reason: string }) => {
      await one(
        db.q(`select 1 from ${b.kind} where id = $1 and removed_at is null and author <> $2`, [b.ref, me]),
        'no_such_post',
      )
      await db.q(
        'insert into reports (reporter, kind, ref, reason, at) values ($1,$2,$3,$4,$5) on conflict do nothing',
        [me, b.kind, b.ref, b.reason, iso(now())],
      )
      return { ok: true }
    },
    reports: () =>
      db.q(
        `select r.kind, r.ref, count(*)::int as n, array_agg(distinct r.reason) as reasons, max(coalesce(a.title, c.body, l.title, v.body, m.body)) as text, max(p.name) as who from reports r left join asks a on a.id = r.ref left join recs c on c.id = r.ref left join lists l on l.id = r.ref left join visits v on v.id = r.ref left join comments m on m.id = r.ref left join people p on p.id = coalesce(a.author, c.author, l.author, v.author, m.author) where r.closed_at is null group by r.kind, r.ref order by n desc limit 50`,
      ),
    keepPost: async (ref: string) => {
      await db.q('update reports set closed_at = $2 where ref = $1 and closed_at is null', [ref, iso(now())])
      return { ok: true }
    },
    /** Counts one more change this minute, wherever the request landed. */
    tap: async (me: string, most: number) => {
      const [t] = await db.q<{ n: number }>(
        "insert into taps (person, minute, n) values ($1, date_trunc('minute', $2::timestamptz), 1) on conflict (person, minute) do update set n = taps.n + 1 returning n",
        [me, new Date().toISOString()],
      )
      if (t.n > most) throw new Refused(429, 'slow_down')
      if (t.n === 1) await db.q("delete from taps where person = $1 and minute < now() - interval '1 hour'", [me])
    },
    /** What anyone may see on someone's profile. No history, and nothing about who helped whom. */
    profile: async (id: string) => {
      const r = read(await load(db.q, id))
      return { level: r.level, stamps: r.stamps.filter((x) => x.at).map(({ id, at }) => ({ id, at })) }
    },
    game: (me: string) => load(db.q, me),
    audit: async (id: string) => audit((await load(db.q, id)).log),
  }
}
export type Service = ReturnType<typeof service>
