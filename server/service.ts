/* What a person can do. Clients say what happened; everything that decides XP is looked up here, never taken from the request. */
import { audit, putBack, read, record, setPace, takeBack, total, type Action, type Entry, type Game, type Result } from '../src/game/engine.ts'
import { createHash, randomUUID } from 'node:crypto'
import type { Db, Q } from './db.ts'

export class Refused extends Error { status: number; constructor(status: number, code: string) { super(code); this.status = status } }
export type Kind = 'asks' | 'recs' | 'lists' | 'visits' | 'comments'
const iso = (at: number) => new Date(at).toISOString()

// ---- the history, in and out of the database
type Row = { n: number; at: Date; kind: Entry['kind']; ref: string; key: string; xp: number; counts: boolean; reverses: number | null; detail: Partial<Entry> }
async function load(q: Q, person: string): Promise<Game> {
  const rows = await q<Row>('select n, at, kind, ref, key, xp, counts, reverses, detail from xp_events where person = $1 order by n', [person])
  const pace = await q<{ from: number; days: number }>('select from_week as from, days from run_settings where person = $1 order by from_week', [person])
  return { user: person, pace, log: rows.map((r) => ({ ...r.detail, id: 'e' + r.n, at: r.at.getTime(), kind: r.kind, ref: r.ref, key: r.key, xp: r.xp, counts: r.counts, ...(r.reverses === null ? {} : { of: 'e' + r.reverses }) })) }
}
async function store(q: Q, before: Game, after: Game) {
  for (const e of after.log.slice(before.log.length)) {
    const { id, at, kind, ref, key, xp, counts, of, ...detail } = e, n = +id.slice(1), back = of ? +of.slice(1) : null
    await q('insert into xp_events (person, n, at, kind, ref, key, xp, counts, reverses, detail) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)', [after.user, n, iso(at), kind, ref, key, xp, counts, back, JSON.stringify(detail)])
    if (kind === 'off') await q('delete from xp_claims where person = $1 and n = $2', [after.user, back])
    else if (counts || kind === 'on') { if (kind !== 'on' || after.log[back!].counts) await q('insert into xp_claims (person, key, n) values ($1,$2,$3)', [after.user, key, back ?? n]) }
  }
}
/** One at a time per person, always locked in the same order, so two taps at once can't both be first. */
const lock = async (q: Q, ...people: string[]) => { for (const p of [...new Set(people)].sort()) await q('select pg_advisory_xact_lock(hashtextextended($1, 0))', [p]) }
async function act(q: Q, person: string, a: Action): Promise<Result> { const g = await load(q, person), r = record(g, a); await store(q, g, r.game); return r }
const one = async <T,>(rows: Promise<T[]>, code: string) => { const [r] = await rows; if (!r) throw new Refused(404, code); return r }
const placeOf = (q: Q, id: string) => one(q<{ id: string; area: string; cats: string[] }>('select id, area, cats from places where id = $1', [id]), 'no_such_place')
/** A photo has to be yours. One that someone else already posted still shows, but earns nothing. */
const photoOf = async (q: Q, me: string, id?: string) => { if (!id) return; const p = await one(q<{ sha256: string; seen: boolean }>('select p.sha256, exists (select 1 from photos o where o.sha256 = p.sha256 and o.author <> p.author) as seen from photos p where p.id = $1 and p.author = $2', [id, me]), 'no_such_photo'); return p.seen ? undefined : p.sha256 }
const reply = ({ xp, why, moments }: Result) => ({ xp, why, moments })

export function service(db: Db, now: () => number = Date.now) {
  /** Same id twice is the same tap twice: the first answer stands and nothing more is earned. */
  const again = { xp: 0, repeat: true, moments: [] }
  return {
    recommend: (me: string, b: { id: string; place: string; text: string; been: boolean; link?: string; ask?: string; tags?: string[]; photo?: string }) => db.tx(async (q) => {
      await lock(q, me); const p = await placeOf(q, b.place), ask = b.ask ? await one(q<{ author: string }>('select author from asks where id = $1 and removed_at is null', [b.ask]), 'no_such_question') : undefined
      const [known] = await q<{ n: number }>('select count(distinct author)::int as n from recs where place = $1 and author <> $2 and removed_at is null', [p.id, me])
      await photoOf(q, me, b.photo)
      const made = await q('insert into recs (id, author, place, been, body, link, ask, at, tags, photo) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) on conflict (id) do nothing returning id', [b.id, me, p.id, b.been, b.text.trim(), b.link ?? null, b.ask ?? null, iso(now()), b.tags ?? [], b.photo ?? null])
      if (!made.length) return again
      return reply(await act(q, me, { kind: 'rec', ref: b.id, at: now(), place: p.id, area: p.area, cats: p.cats, text: b.text, been: b.been, sourced: !!b.link, knownBy: known.n, ask: ask && ask.author !== me ? b.ask : undefined }))
    }),
    collect: (me: string, b: { id: string; title: string; desc?: string; items: { place: string; note: string }[]; photo?: string }) => db.tx(async (q) => {
      await lock(q, me); await photoOf(q, me, b.photo); const ids = b.items.map((i) => i.place), real = await q<{ id: string }>('select id from places where id = any($1)', [ids]); if (real.length !== new Set(ids).size) throw new Refused(404, 'no_such_place')
      const made = await q('insert into lists (id, author, title, body, items, photo, at) values ($1,$2,$3,$4,$5,$6,$7) on conflict (id) do update set title = excluded.title, body = excluded.body, items = excluded.items, photo = excluded.photo, at = excluded.at where lists.author = excluded.author and lists.removed_at is null returning id', [b.id, me, b.title.trim(), (b.desc ?? '').trim(), JSON.stringify(b.items), b.photo ?? null, iso(now())])
      if (!made.length) throw new Refused(403, 'not_yours')
      return reply(await act(q, me, { kind: 'list', ref: b.id, at: now(), places: ids }))
    }),
    visit: (me: string, b: { id: string; place: string; verdict: string; text?: string; photo?: string; tip?: string }) => db.tx(async (q) => {
      const p = await placeOf(q, b.place), tip = b.tip ? (await q<{ author: string }>('select author from recs where id = $1 and place = $2 and removed_at is null', [b.tip, p.id]))[0] : undefined
      await lock(q, me, ...(tip ? [tip.author] : [])); const photo = await photoOf(q, me, b.photo)
      const made = await q('insert into visits (id, author, place, verdict, body, photo, tip, at) values ($1,$2,$3,$4,$5,$6,$7,$8) on conflict (id) do nothing returning id', [b.id, me, p.id, b.verdict, (b.text ?? '').trim(), b.photo ?? null, tip ? b.tip : null, iso(now())])
      if (!made.length) return again
      const r = await act(q, me, { kind: 'visit', ref: b.id, at: now(), place: p.id, area: p.area, cats: p.cats, text: b.text ?? '', photo })
      if (tip) await act(q, tip.author, { kind: 'followed', ref: b.id, at: now(), by: me, self: tip.author === me, rec: b.tip! })
      return reply(r)
    }),
    save: (me: string, b: { kind: 'place' | 'list' | 'ask'; ref: string; via?: string }) => db.tx(async (q) => {
      await lock(q, me); const p = b.kind === 'place' ? await placeOf(q, b.ref) : (await one(q(`select 1 from ${b.kind}s where id::text = $1 and removed_at is null`, [b.ref]), 'no_such_post'), undefined)
      const made = await q('insert into saves (person, kind, ref, via, at) values ($1,$2,$3,$4,$5) on conflict do nothing returning ref', [me, b.kind, b.ref, b.via ?? null, iso(now())]); if (!made.length || !p) return again
      const [tip] = await q<{ yes: boolean }>('select exists (select 1 from recs where place = $1 and author <> $2 and removed_at is null) as yes', [p.id, me])
      return reply(await act(q, me, { kind: 'save', ref: p.id, at: now(), place: p.id, area: p.area, cats: p.cats, tip: tip.yes }))
    }),
    unsave: (me: string, kind: string, ref: string) => db.q('delete from saves where person = $1 and kind = $2 and ref = $3', [me, kind, ref]).then(() => ({ ok: true })),
    comment: (me: string, b: { id: string; about: string; text: string; parent?: string }) => db.tx(async (q) => {
      await lock(q, me)
      const owner = (await q<{ author: string }>('select author from asks where id = $1 and removed_at is null union all select author from recs where id = $1 and removed_at is null union all select author from lists where id = $1 and removed_at is null', [b.about]))[0]; if (!owner) throw new Refused(404, 'no_such_post')
      const [others] = await q<{ yes: boolean }>('select exists (select 1 from comments where about = $1 and author <> $2) as yes', [b.about, me])
      const made = await q('insert into comments (id, author, about, body, at, parent) select $1,$2,$3,$4,$5,(select id from comments where id = $6 and about = $3) on conflict (id) do nothing returning id', [b.id, me, b.about, b.text.trim(), iso(now()), b.parent ?? null]); if (!made.length) return again
      return reply(await act(q, me, { kind: 'comment', ref: b.id, on: b.about, at: now(), text: b.text, alone: owner.author === me && !others.yes }))
    }),
    /** The XP goes to the person who wrote the tip. */
    endorse: (me: string, rec: string) => db.tx(async (q) => {
      const r = await one(q<{ author: string; asker: string | null }>('select r.author, a.author as asker from recs r left join asks a on a.id = r.ask where r.id = $1 and r.removed_at is null', [rec]), 'no_such_tip'); if (r.author === me) throw new Refused(409, 'own_tip')
      await lock(q, me, r.author)
      const made = await q('insert into endorsements (rec, person, at) values ($1,$2,$3) on conflict do nothing returning rec', [rec, me, iso(now())]); if (!made.length) return { ok: true, repeat: true }
      const [t] = await q<{ days: number; traded: number }>(`select extract(epoch from ($3::timestamptz - p.created_at)) / 86400 as days, (select count(*)::int from endorsements e join recs x on x.id = e.rec where e.person = $2 and x.author = $1 and e.at > $3::timestamptz - interval '30 days') as traded from people p where p.id = $1`, [me, r.author, iso(now())])
      await act(q, r.author, { kind: 'endorsed', ref: rec, at: now(), by: me, self: false, accountDays: Number(t.days), traded: t.traded, asker: r.asker === me }); return { ok: true }
    }),
    unendorse: (me: string, rec: string) => db.tx(async (q) => {
      const r = await one(q<{ author: string }>('select author from recs where id = $1', [rec]), 'no_such_tip'); await lock(q, me, r.author)
      const gone = await q('delete from endorsements where rec = $1 and person = $2 returning rec', [rec, me]); if (gone.length) { const g = await load(q, r.author); await store(q, g, takeBack(g, rec, now(), me, false)) } return { ok: true }
    }),
    /** Yours to delete and restore. An admin can delete anyone's, and the XP goes with it. */
    remove: (me: string, kind: Kind, id: string, back = false, admin = false) => db.tx(async (q) => {
      const [post] = await q<{ author: string }>(`select author from ${kind} where id = $1 and removed_at is ${back ? 'not null' : 'null'}`, [id]); if (!post || (post.author !== me && !admin)) throw new Refused(404, 'no_such_post')
      const tip = kind === 'visits' ? (await q<{ author: string }>('select r.author from visits v join recs r on r.id = v.tip where v.id = $1', [id]))[0]?.author : undefined, all = new Set([post.author, ...(tip ? [tip] : [])]); await lock(q, ...all)
      const hit = await q(`update ${kind} set removed_at = $2 where id = $1 and removed_at is ${back ? 'not null' : 'null'} returning id`, [id, back ? null : iso(now())]); if (!hit.length) throw new Refused(404, 'no_such_post')
      if (admin) await q('update reports set closed_at = $2 where ref = $1 and closed_at is null', [id, iso(now())])
      let lost = 0; for (const p of all) { const g = await load(q, p), after = back ? putBack(g, id, now()) : takeBack(g, id, now(), undefined, p === post.author); await store(q, g, after); if (p === me) lost = total(g.log) - total(after.log) } return { ok: true, lost }
    }),
    pace: (me: string, days: number) => db.tx(async (q) => { await lock(q, me); const g = setPace(await load(q, me), days, now()), p = g.pace.at(-1)!; await q('insert into run_settings (person, from_week, days) values ($1,$2,$3) on conflict (person, from_week) do update set days = excluded.days', [me, p.from, p.days]); return { ok: true } }),
    progress: async (me: string) => read(await load(db.q, me), now()),
    ask: (me: string, b: { id: string; title: string; body?: string; area?: string; cat?: string; budget?: string; photo?: string }) => db.tx(async (q) => { await photoOf(q, me, b.photo); await q('insert into asks (id, author, title, body, area, cat, budget, photo, at) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict (id) do nothing', [b.id, me, b.title.trim(), (b.body ?? '').trim(), b.area ?? null, b.cat ?? null, b.budget ?? null, b.photo ?? null, iso(now())]); return again }),
    addPlace: async (me: string, b: { id: string; name: string; area: string; cat?: string }) => {
      const [n] = await db.q<{ n: number }>("select count(*)::int as n from places where added_by = $1 and at > $2", [me, iso(now() - 864e5)]); if (n.n >= 10) throw new Refused(429, 'enough_places')
      await db.q('insert into places (id, name, area, cats, added_by, at) values ($1,$2,$3,$4,$5,$6) on conflict (id) do nothing', [b.id, b.name.trim(), b.area, b.cat ? [b.cat] : [], me, iso(now())]); return { ok: true }
    },
    photo: async (me: string, bytes: Uint8Array) => {
      if (bytes.length > 600_000) throw new Refused(413, 'too_big'); if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) throw new Refused(415, 'not_a_jpeg')
      const [n] = await db.q<{ n: number }>('select count(*)::int as n from photos where author = $1 and at > $2', [me, iso(now() - 864e5)]); if (n.n >= 30) throw new Refused(429, 'enough_photos')
      const id = randomUUID(); await db.q('insert into photos (id, author, sha256, bytes, at) values ($1,$2,$3,$4,$5)', [id, me, createHash('sha256').update(bytes).digest('hex'), Buffer.from(bytes), iso(now())]); return { id }
    },
    seePhoto: async (id: string) => (await one(db.q<{ bytes: Buffer }>('select bytes from photos where id = $1', [id]), 'no_such_photo')).bytes,
    follow: async (me: string, who: string, on: boolean) => { if (me === who) throw new Refused(409, 'yourself'); await db.q(on ? 'insert into follows (person, who, at) select $1, id, $3 from people where id = $2 on conflict do nothing' : 'delete from follows where person = $1 and who = $2', on ? [me, who, iso(now())] : [me, who]); return { ok: true } },
    /** Everything about you that you can change. */
    update: async (me: string, p: { name: string; taste: string; areas: string[]; look?: unknown; eats?: unknown; follow?: string[] }) => { await db.q('update people set name = $2, taste = $3, areas = $4, look = $5, eats = $6 where id = $1', [me, p.name, p.taste, p.areas, JSON.stringify(p.look ?? null), JSON.stringify(p.eats ?? null)]); for (const w of p.follow ?? []) await db.q('insert into follows (person, who, at) select $1, id, $3 from people where id = $2 and id <> $1 on conflict do nothing', [me, w, iso(now())]); return { ok: true } },
    /** The person and everything they posted, gone for good. Other people's XP stays: they did help someone. */
    erase: (me: string) => db.tx(async (q) => { await lock(q, me); await q('delete from sign_in_links where email = (select email from accounts where person = $1)', [me]); await q('delete from people where id = $1', [me]); return { ok: true } }),
    report: async (me: string, b: { kind: Kind; ref: string; reason: string }) => { await one(db.q(`select 1 from ${b.kind} where id = $1 and removed_at is null and author <> $2`, [b.ref, me]), 'no_such_post'); await db.q('insert into reports (reporter, kind, ref, reason, at) values ($1,$2,$3,$4,$5) on conflict do nothing', [me, b.kind, b.ref, b.reason, iso(now())]); return { ok: true } },
    reports: () => db.q(`select r.kind, r.ref, count(*)::int as n, array_agg(distinct r.reason) as reasons, max(coalesce(a.title, c.body, l.title, v.body, m.body)) as text, max(p.name) as who from reports r left join asks a on a.id = r.ref left join recs c on c.id = r.ref left join lists l on l.id = r.ref left join visits v on v.id = r.ref left join comments m on m.id = r.ref left join people p on p.id = coalesce(a.author, c.author, l.author, v.author, m.author) where r.closed_at is null group by r.kind, r.ref order by n desc limit 50`),
    keepPost: async (ref: string) => { await db.q('update reports set closed_at = $2 where ref = $1 and closed_at is null', [ref, iso(now())]); return { ok: true } },
    /** Counts one more change this minute, wherever the request landed. */
    tap: async (me: string, most: number) => { const [t] = await db.q<{ n: number }>("insert into taps (person, minute, n) values ($1, date_trunc('minute', $2::timestamptz), 1) on conflict (person, minute) do update set n = taps.n + 1 returning n", [me, new Date().toISOString()]); if (t.n > most) throw new Refused(429, 'slow_down'); if (t.n === 1) await db.q("delete from taps where person = $1 and minute < now() - interval '1 hour'", [me]) },
    /** What anyone may see on someone's profile. No history, no run, nothing about who helped whom. */
    profile: async (id: string) => { const r = read(await load(db.q, id), now()); return { level: r.level, name: r.name, badges: r.badges.filter((b) => b.at).map(({ id, at }) => ({ id, at })), impact: r.impact } },
    game: (me: string) => load(db.q, me),
    audit: async (id: string) => audit((await load(db.q, id)).log),
  }
}
export type Service = ReturnType<typeof service>
