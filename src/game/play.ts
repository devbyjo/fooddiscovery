/* Turns what happens in the app into facts the engine can judge. The server does the same job from its own database. */
import { mentions, siteOf } from '../lib/buzz.ts'
import type { Ask, Comment, List, Place, Rec, Visit } from '../lib/data.ts'
import {
  dayOf,
  findsOf,
  fresh,
  levelOf,
  live,
  measure,
  record,
  startOf,
  type Action,
  type Game,
  type Result,
} from './engine.ts'
import { ENOUGH, type StampId } from './rules.ts'

/** `near` is who shares your tastes, when that's known. */
export type World = {
  places: Place[]
  asks: Ask[]
  recs: Rec[]
  lists: List[]
  visits: Visit[]
  comments: Comment[]
  near?: string[]
}
/** A short fingerprint, enough to notice the same photo coming round again. */
const print = (t: string) => {
  let h = 5381
  for (let i = 0; i < t.length; i += t.length > 500 ? 7 : 1) h = (Math.imul(h, 33) ^ t.charCodeAt(i)) >>> 0
  return h.toString(36) + t.length.toString(36)
}

export function facts(w: World, me = 'you') {
  const theirs = (id: string) => w.recs.filter((r) => r.place === id && r.by !== me)
  const where = (id: string) => {
    const p = w.places.find((x) => x.id === id)
    return { place: id, area: String(p?.area ?? 'Bengaluru'), cats: p?.cats ?? [] }
  }
  /** How many people are behind a place: everyone who recommended it, everyone who agreed, and every mention outside Tindi. */
  const knownBy = (id: string) =>
    new Set(theirs(id).map((r) => r.by)).size + theirs(id).reduce((n, r) => n + r.up, 0) + mentions(id).length
  return {
    known: knownBy,
    rec: (r: Pick<Rec, 'id' | 'at' | 'place' | 'text' | 'been' | 'link' | 'askId'>): Action => ({
      kind: 'rec',
      ref: r.id,
      at: r.at,
      ...where(r.place),
      knownBy: knownBy(r.place),
      text: r.text,
      been: r.been,
      sourced: !!siteOf(r.link),
      ask: r.askId && w.asks.find((a) => a.id === r.askId)?.by !== me ? r.askId : undefined,
    }),
    list: (l: Pick<List, 'id' | 'at' | 'items'>): Action => ({
      kind: 'list',
      ref: l.id,
      at: l.at,
      places: l.items.map((i) => i.place),
    }),
    visit: (v: Pick<Visit, 'id' | 'at' | 'place' | 'text' | 'photo'>): Action => ({
      kind: 'visit',
      ref: v.id,
      at: v.at,
      ...where(v.place),
      knownBy: knownBy(v.place),
      text: v.text,
      photo: v.photo && print(v.photo),
      tip: theirs(v.place).length > 0,
    }),
    save: (id: string, at: number, via?: string): Action => ({
      kind: 'save',
      ref: id,
      at,
      ...where(id),
      tip: theirs(id).length > 0,
      near: theirs(id).some((r) => (!via || r.id === via) && !!w.near?.includes(r.by)),
    }),
    comment: (c: Pick<Comment, 'id' | 'at' | 'on' | 'text'>): Action => {
      const post = [...w.asks, ...w.recs, ...w.lists].find((p) => p.id === c.on)
      return {
        kind: 'comment',
        ref: c.id,
        at: c.at,
        on: c.on,
        text: c.text,
        alone: post?.by === me && !w.comments.some((x) => x.on === c.on && x.by !== me),
      }
    },
  }
}
/** One action, plus any trail it finishes. A trail is someone else's collection, walked to the end. */
export function step(g: Game, a: Action, lists: Pick<List, 'id' | 'by' | 'items'>[], me = 'you'): Result {
  let r = record(g, a)
  if ((a.kind !== 'visit' && a.kind !== 'rec') || !r.counts) return r
  const been = findsOf(live(r.game.log)).map((f) => f.place)
  for (const l of lists) {
    const places = l.items.map((i) => i.place)
    if (
      l.by === me ||
      places.length < ENOUGH.listPlaces ||
      !places.includes(a.place) ||
      !places.every((p) => been.includes(p))
    )
      continue
    const t = record(r.game, { kind: 'trail', ref: l.id, at: a.at, places, own: false })
    r = { ...r, game: t.game, moments: [...r.moments, ...t.moments], moved: t.moved ?? r.moved }
  }
  const done = new Set(r.moments.map((m) => ('id' in m ? m.id : '')))
  return r.moved && done.has(r.moved.id) ? { ...r, moved: undefined } : r
}
/** Works progress out from posts alone: for anyone who was here before it was counted, and for other people's profiles. */
export function fromPosts(w: World, me: string, saves: { id: string; at: number; via?: string }[] = []): Game {
  const f = facts(w, me),
    by = <T extends { by: string }>(xs: T[]) => xs.filter((x) => x.by === me)
  const all = [
    ...by(w.recs).map(f.rec),
    ...by(w.lists).map(f.list),
    ...by(w.visits).map(f.visit),
    ...by(w.comments).map(f.comment),
    ...saves.map((x) => f.save(x.id, x.at, x.via)),
  ].sort((a, b) => a.at - b.at)
  return all.reduce((g, a) => step(g, a, w.lists, me).game, fresh(me))
}

// ---- things worth a line in Activity
export type Win = { id: string; at: number } & ({ kind: 'level'; level: number } | { kind: 'stamp'; stamp: StampId })
export function winsOf(g: Game): Win[] {
  const out: Win[] = [],
    on = live(g.log)
  for (const e of on)
    if (e.kind === 'stamp') out.push({ id: 'g-' + e.key, at: e.at, kind: 'stamp', stamp: e.ref as StampId })
  // when each level was reached: found by halving, since a level never comes before the one below it
  for (let l = 2, from = 0; l <= levelOf(measure(on)); l++) {
    let a = from,
      b = on.length
    while (a < b) {
      const m = (a + b) >> 1
      if (levelOf(measure(on.slice(0, m))) >= l) b = m
      else a = m + 1
    }
    from = a
    out.push({ id: 'g-level' + l, at: on[Math.max(0, a - 1)].at, kind: 'level', level: l })
  }
  return out
}

// ---- made-up progress, only for looking at the later stages. Played through the real rules and never saved.
export type Trial = 'first' | 'regular' | 'seasoned'
const LINES = [
  'The podi dosa comes out crisp, ask for extra ghee',
  'Sit near the counter, the coffee stays properly hot',
  'Go before nine, afterwards the queue wraps outside',
  'Mutton biryani sells out fast on Sunday afternoons',
  'Upstairs tables stay quiet enough for long calls',
  'Their sourdough toast needs nothing except butter',
  'Order chow chow bath with two spoons to share',
  'Rava idli with saagu beats everything else there',
  'Filter kaapi tastes strong, sweet only when asked',
  'Thin crust, blistered edges, skip the garlic bread',
  'Families fill it by noon, weekdays feel calmer',
  'Monsoon evenings call for their hot bajji plate',
]
export function trial(kind: Trial, w: World, now: number): Game {
  const n = { first: 1, regular: 7, seasoned: 30 }[kind],
    f = facts({ ...w, recs: w.recs.filter((r) => r.by !== 'you') }),
    today = dayOf(now)
  // a walk across town: finish one collection first, then a different area and kind each time
  const trail = w.lists.find((l) => l.by !== 'you' && l.items.length >= 3)?.items.map((i) => i.place) ?? [],
    rest = w.places.filter((p) => !trail.includes(p.id) && p.area !== 'Bengaluru'),
    order = [...trail]
  for (let i = 0; rest.length; i++) order.push(rest.splice((i * 7) % rest.length, 1)[0].id)
  // two half-sentences and a detail, so no two notes read alike
  const note = (i: number) => {
    const a = LINES[i % 12].split(' '),
      b = LINES[(i * 5 + ((i / 12) | 0) + 3) % 12].split(' ')
    return [...a.slice(0, 5), ...b.slice(4), 'table', String(i + 10)].join(' ')
  }
  let g = fresh('you')
  const people = ['ananya', 'karthik', 'farah', 'nikhil', 'sneha', 'arjun', 'rohan', 'divya'],
    play = (a: Action) => {
      g = step(g, a, w.lists).game
    }
  for (let k = 0; k < Math.min(n, order.length); k++) {
    const at = startOf(today - (n - k) * 2) + 13 * 36e5 + (k % 5) * 7e5,
      id = `trial${k}`,
      place = order[k]
    if (k % 3) play(f.visit({ id, at, place, text: note(k), photo: undefined }))
    else play(f.rec({ id, at, place, text: note(k), been: true, askId: k % 6 === 3 ? 'trial-ask' + k : undefined }))
    if (n > 3) {
      play(f.save(order[(k * 3 + 9) % order.length], at + 1e5))
      if (k % 3 === 0)
        play({
          kind: 'endorsed',
          ref: id,
          at: at + 3e5,
          by: people[((k / 3) % 8) | 0],
          self: false,
          accountDays: 60,
          traded: 0,
        })
    }
    if (n > 9 && k % 5 === 1)
      play({
        kind: 'thanked',
        ref: id + 'c',
        at: at + 4e5,
        by: people[((k / 5) % 8) | 0],
        self: false,
        accountDays: 60,
        traded: 0,
      })
    if (n > 9 && k === 12) play({ kind: 'list', ref: 'trial-list', at: at + 5e5, places: order.slice(5, 10) })
    if (n > 9 && k % 7 === 3)
      play({ kind: 'followed', ref: id + 'f', at: at + 6e5, by: people[((k / 7) % 8) | 0], self: false, rec: 'trial0' })
  }
  return g
}
