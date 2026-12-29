/* Turns what happens in the app into facts the engine can judge. The server does the same job from its own database. */
import { siteOf } from '../lib/buzz'
import type { Ask, Comment, List, Place, Rec, Visit } from '../lib/data'
import { dayOf, fresh, live, levelOf, record, runOf, stageOf, startOf, type Action, type Game, type Stage } from './engine.ts'
import { RUN, type BadgeId, type QuestId } from './rules.ts'

export type World = { places: Place[]; asks: Ask[]; recs: Rec[]; lists: List[]; visits: Visit[]; comments: Comment[] }
/** A short fingerprint, enough to notice the same photo coming round again. */
const print = (t: string) => { let h = 5381; for (let i = 0; i < t.length; i += t.length > 500 ? 7 : 1) h = (Math.imul(h, 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36) + t.length.toString(36) }

export function facts(w: World, me = 'you') {
  const where = (id: string) => { const p = w.places.find((x) => x.id === id); return { place: id, area: String(p?.area ?? 'Bengaluru'), cats: p?.cats ?? [] } }
  return {
    rec: (r: Pick<Rec, 'id' | 'at' | 'place' | 'text' | 'been' | 'link' | 'askId'>): Action => ({ kind: 'rec', ref: r.id, at: r.at, ...where(r.place), text: r.text, been: r.been, sourced: !!siteOf(r.link), knownBy: new Set(w.recs.filter((x) => x.place === r.place && x.by !== me).map((x) => x.by)).size, ask: r.askId && w.asks.find((a) => a.id === r.askId)?.by !== me ? r.askId : undefined }),
    list: (l: Pick<List, 'id' | 'at' | 'items'>): Action => ({ kind: 'list', ref: l.id, at: l.at, places: l.items.map((i) => i.place) }),
    visit: (v: Pick<Visit, 'id' | 'at' | 'place' | 'text' | 'photo'>): Action => ({ kind: 'visit', ref: v.id, at: v.at, ...where(v.place), text: v.text, photo: v.photo && print(v.photo) }),
    save: (id: string, at: number): Action => ({ kind: 'save', ref: id, at, ...where(id), tip: w.recs.some((r) => r.place === id && r.by !== me) }),
    comment: (c: Pick<Comment, 'id' | 'at' | 'on' | 'text'>): Action => { const post = [...w.asks, ...w.recs, ...w.lists].find((p) => p.id === c.on); return { kind: 'comment', ref: c.id, at: c.at, on: c.on, text: c.text, alone: post?.by === me && !w.comments.some((x) => x.on === c.on && x.by !== me) } },
  }
}
/** Works XP out from posts alone: for anyone who was here before XP was, and for other people's profiles. */
export function fromPosts(w: World, me: string, saves: { id: string; at: number }[] = []): Game {
  const f = facts(w, me), by = <T extends { by: string }>(xs: T[]) => xs.filter((x) => x.by === me)
  const all = [...by(w.recs).map(f.rec), ...by(w.lists).map(f.list), ...by(w.visits).map(f.visit), ...by(w.comments).map(f.comment), ...saves.map((x) => f.save(x.id, x.at))].sort((a, b) => a.at - b.at)
  return all.reduce((g, a) => record(g, a).game, fresh(me))
}

// ---- things worth a line in Activity
export type Win = { id: string; at: number } & ({ kind: 'level'; level: number } | { kind: 'badge'; badge: BadgeId } | { kind: 'quest'; quest: QuestId } | { kind: 'run'; days: number } | { kind: 'step'; stage: Stage })
export function winsOf(g: Game): Win[] {
  const out: Win[] = [], on = live(g.log); let xp = 0, top = 1, stage = 0
  g.log.forEach((e, i) => {
    xp += e.xp; if (levelOf(xp) > top) { top = levelOf(xp); out.push({ id: 'g-level' + top, at: e.at, kind: 'level', level: top }) }
    if (stage < 5) { const s = stageOf(g.log.slice(0, i + 1)); for (let k = Math.max(stage + 1, 3); k <= s; k++) out.push({ id: 'g-step' + k, at: e.at, kind: 'step', stage: k as Stage }); stage = Math.max(stage, s) }
  })
  for (const e of on) { if (e.kind === 'badge') out.push({ id: 'g-' + e.key, at: e.at, kind: 'badge', badge: e.ref as BadgeId }); if (e.kind === 'quest') out.push({ id: 'g-' + e.key, at: e.at, kind: 'quest', quest: e.ref as QuestId }) }
  const hit = new Set<number>()
  for (const d of [...new Set(on.filter((e) => e.counts && !['quest', 'badge', 'endorsed', 'followed'].includes(e.kind)).map((e) => dayOf(e.at)))]) { const n = runOf(g, startOf(d + 1) - 1).run; if (RUN.milestones.includes(n) && !hit.has(n)) { hit.add(n); out.push({ id: 'g-run' + n, at: on.findLast((e) => dayOf(e.at) === d)!.at, kind: 'run', days: n }) } }
  return stage >= 5 ? out : out.filter((w) => w.kind !== 'badge') // badges wait until the shelf is there to show them
}

// ---- made-up progress, only for looking at the later stages. Played through the real rules and never saved.
export type Trial = 'first' | 'regular' | 'seasoned'
const LINES = ['The podi dosa comes out crisp, ask for extra ghee', 'Sit near the counter, the coffee stays properly hot', 'Go before nine, afterwards the queue wraps outside', 'Mutton biryani sells out fast on Sunday afternoons', 'Upstairs tables stay quiet enough for long calls', 'Their sourdough toast needs nothing except butter', 'Order chow chow bath with two spoons to share', 'Rava idli with saagu beats everything else there', 'Filter kaapi tastes strong, sweet only when asked', 'Thin crust, blistered edges, skip the garlic bread', 'Families fill it by noon, weekdays feel calmer', 'Monsoon evenings call for their hot bajji plate']
export function trial(kind: Trial, w: World, now: number): Game {
  const n = { first: 2, regular: 9, seasoned: 52 }[kind], today = dayOf(now), f = facts({ ...w, recs: w.recs.filter((r) => r.by !== 'you') }), sorted = [...w.places].sort((a, b) => Number(b.cats.includes('breakfast') || b.cats.includes('coffee')) - Number(a.cats.includes('breakfast') || a.cats.includes('coffee')))
  const tipped = sorted.filter((p) => w.recs.some((r) => r.place === p.id && r.by !== 'you'))
  // two half-sentences and a detail, so no two notes read alike
  const note = (i: number) => { const a = LINES[i % 12].split(' '), b = LINES[(i * 5 + (i / 12 | 0) + 3) % 12].split(' '); return [...a.slice(0, 5), ...b.slice(4), 'table', String(i + 10)].join(' ') }
  let g = fresh('you'), k = 0; const people = ['ananya', 'karthik', 'farah', 'nikhil', 'sneha', 'arjun', 'rohan', 'divya'], play = (a: Action) => { g = record(g, a).game }
  for (let i = n; i >= 0; i--) {
    const d = today - i, at = startOf(d) + 13 * 36e5 + (i % 5) * 7e5; if (at > now || (n > 3 && i % 7 === 4) || (n > 20 && i % 7 === 2)) continue
    const p = sorted[k % sorted.length], id = `trial${k}`; k++
    if (k % 2 || n < 3) play(f.rec({ id, at, place: p.id, text: note(k), been: true, askId: k % 6 === 1 ? 'trial-ask' + k : undefined })); else { play(f.save(tipped[(k >> 1) % tipped.length].id, at)); if (k > tipped.length) play({ kind: 'comment', ref: id + 'd', at, on: 'chat' + k, text: note(k + 40), alone: false }) }
    if (k % 7 === 3) play(f.visit({ id: id + 'v', at: at + 1e5, place: p.id, text: 'Went back with friends', photo: 'trial' + k }))
    if (k % 5 === 2) play({ kind: 'comment', ref: id + 'c', at: at + 2e5, on: 'trial' + k, text: note(k + 97), alone: false })
    if (n > 3 && k % 3 === 0) play({ kind: 'endorsed', ref: `trial${k - 1}`, at: at + 3e5, by: people[k % 8], self: false, accountDays: 60, traded: 0, asker: false })
    if (n > 20 && k % 6 === 0) play({ kind: 'followed', ref: id + 'f', at: at + 4e5, by: people[(k / 6) % 8 | 0], self: false, rec: 'trial1' })
  }
  return g
}
