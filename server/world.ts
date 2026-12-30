/* Everything a screen needs, in one read, in the shapes the app already uses. Your own things come back as "you". */
import type { Db } from './db.ts'
import { SAME_TASTE, type Service } from './service.ts'

const ms = (c: string) => `(extract(epoch from ${c}) * 1000)::float8`
const pic = (c: string) => `case when ${c} is null then null else '/api/photos/' || ${c} end`
const shown = (t: string) => `${t}.removed_at is null and ${t}.id not in (select ref from hidden)`
const tidy = (rows: Record<string, unknown>[]) =>
  rows.map((r) => Object.fromEntries(Object.entries(r).filter(([, v]) => v !== null)))

export async function world(db: Db, s: Service, me?: string, admin = false) {
  const m = me ?? '',
    by = (t: string) => `case when ${t}.author = $1 then 'you' else ${t}.author end as by`
  const [people, places, asks, recs, lists, visits, comments] = await Promise.all([
    db.q(
      `select p.id, p.name, coalesce(p.areas[1], 'Bengaluru') as area, p.taste, p.look, p.level, (select count(*)::int from follows f where f.who = p.id and f.person <> $1) as followers, coalesce((select ${SAME_TASTE('p', 'm')} from people m where m.id = $1), false) as near from people p where p.id <> $1 and p.name <> '' order by p.created_at desc limit 500`,
      [m],
    ),
    db.q<{ id: string; name: string; area: string; cats: string[] }>(
      'select id, name, area, cats from places where added_by is not null order by at desc limit 500',
    ),
    db.q(
      `select 'ask' as kind, a.id, ${by('a')}, ${ms('a.at')} as at, a.title, nullif(a.body, '') as body, a.area, a.cat, a.budget, ${pic('a.photo')} as photo from asks a where ${shown('a')} order by a.at desc limit 300`,
      [m],
    ),
    db.q(
      `select 'rec' as kind, r.id, ${by('r')}, ${ms('r.at')} as at, r.place, r.been, r.body as text, r.tags, r.link, r.ask as "askId", ${pic('r.photo')} as photo,
      (select count(*)::int from endorsements e where e.rec = r.id and e.person <> $1) as up,
      (select count(*)::int from endorsements e where e.rec = r.id and (exists (select 1 from visits v where v.author = e.person and v.place = r.place and v.removed_at is null) or exists (select 1 from recs x where x.author = e.person and x.place = r.place and x.been and x.removed_at is null))) as "upBeen"
      from recs r where ${shown('r')} order by r.at desc limit 500`,
      [m],
    ),
    db.q(
      `select 'list' as kind, l.id, ${by('l')}, ${ms('l.at')} as at, l.title, l.body as desc, l.items, ${pic('l.photo')} as photo, (select count(*)::int from saves s where s.kind = 'list' and s.ref = l.id::text and s.person <> $1) as saves from lists l where ${shown('l')} order by l.at desc limit 300`,
      [m],
    ),
    db.q(
      `select 'visit' as kind, v.id, ${by('v')}, ${ms('v.at')} as at, v.place, v.verdict, v.body as text, v.tip as via, ${pic('v.photo')} as photo from visits v where ${shown('v')} order by v.at desc limit 500`,
      [m],
    ),
    db.q(
      `select c.id, c.about as on, ${by('c')}, c.body as text, ${ms('c.at')} as at, c.parent, (select count(*)::int from comment_thanks t where t.comment = c.id and t.person <> $1) as thanks from comments c where ${shown('c')} order by c.at desc limit 1500`,
      [m],
    ),
  ])
  const all = {
    people: tidy(people).map((p) => ({ tags: [], ...p })),
    places,
    asks: tidy(asks),
    recs: tidy(recs),
    lists: tidy(lists),
    visits: tidy(visits),
    comments: tidy(comments),
  }
  if (!me) return all
  const [[p], following, up, thanked, saves, been, notices, game, reports] = await Promise.all([
    db.q<{
      name: string
      taste: string
      areas: string[]
      look: unknown
      eats: unknown
      email: string
      followers: number
    }>(
      'select p.name, p.taste, p.areas, p.look, p.eats, a.email, (select count(*)::int from follows f where f.who = p.id) as followers from people p left join accounts a on a.person = p.id where p.id = $1',
      [me],
    ),
    db.q<{ who: string }>('select who from follows where person = $1', [me]),
    db.q<{ rec: string }>('select rec from endorsements where person = $1', [me]),
    db.q<{ comment: string }>('select comment from comment_thanks where person = $1', [me]),
    db.q<{ kind: string; id: string; at: number; via?: string }>(
      `select kind, ref as id, ${ms('at')} as at, via from saves where person = $1 order by saves.at desc`,
      [me],
    ),
    db.q<{ place: string }>(
      'select place from visits where author = $1 and removed_at is null union select place from recs where author = $1 and been and removed_at is null',
      [me],
    ),
    db.q(
      `select n.id, n.type, n.by, n."to", n.line, n.quote, ${ms('n.at')} as at from (
      select 'f' || f.person as id, 'follow' as type, f.person as by, 'person-' || f.person as "to", 'followed you' as line, null as quote, f.at from follows f where f.who = $1
      union all select 'a' || r.id, 'answer', r.author, 'ask-' || a.id, case when a.author = $1 then 'answered your question' else 'answered a question you saved' end, a.title, r.at from recs r join asks a on a.id = r.ask where r.author <> $1 and ${shown('r')} and a.removed_at is null and (a.author = $1 or exists (select 1 from saves s where s.person = $1 and s.kind = 'ask' and s.ref = a.id::text))
      union all select 'e' || e.rec || e.person, 'agree', e.person, 'rec-' || r.id, 'found your tip helpful', pl.name, e.at from endorsements e join recs r on r.id = e.rec join places pl on pl.id = r.place where r.author = $1 and r.removed_at is null
      union all select 'v' || v.id, 'visit', v.author, 'rec-' || r.id, 'says they went on your tip', pl.name, v.at from visits v join recs r on r.id = v.tip join places pl on pl.id = r.place where r.author = $1 and v.author <> $1 and ${shown('v')}
      union all select 'c' || c.id, 'comment', c.author, x.kind || '-' || x.id, 'commented on your post', c.body, c.at from comments c join (select id, author, 'ask' as kind from asks where removed_at is null union all select id, author, 'rec' from recs where removed_at is null union all select id, author, 'list' from lists where removed_at is null) x on x.id = c.about where x.author = $1 and c.author <> $1 and ${shown('c')}
      union all select 'h' || t.comment || t.person, 'agree', t.person, x.kind || '-' || x.id, 'found your comment helpful', c.body, t.at from comment_thanks t join comments c on c.id = t.comment join (select id, author, 'ask' as kind from asks where removed_at is null union all select id, author, 'rec' from recs where removed_at is null union all select id, author, 'list' from lists where removed_at is null) x on x.id = c.about where c.author = $1 and c.removed_at is null
    ) n join people w on w.id = n.by and w.name <> '' order by n.at desc limit 60`,
      [me],
    ),
    s.game(me),
    admin ? s.reports() : [],
  ])
  const saved = { place: [], list: [], ask: [] } as Record<string, unknown[]>
  for (const x of tidy(saves)) saved[x.kind as string].push({ id: x.id, at: x.at, via: x.via })
  return {
    ...all,
    you: {
      me: { name: p.name, taste: p.taste, areas: p.areas, look: p.look ?? undefined, eats: p.eats ?? undefined },
      email: p.email,
      followers: p.followers,
      admin,
      following: following.map((x) => x.who),
      up: up.map((x) => x.rec),
      thanked: thanked.map((x) => x.comment),
      saved,
      been: been.map((x) => x.place),
      notices: tidy(notices),
      game,
      reports,
    },
  }
}
