/* The rules at work. Pure functions over a history that is only ever added to: no clock, storage or screen in here.
   The app runs it on the device; the server runs the same file on facts it looked up itself. */
import {
  CHALLENGES,
  DAY_LIMIT,
  ENOUGH,
  FAMOUS,
  LEVELS,
  PER_DAY,
  STAMP_IDS,
  TRUST,
  XP,
  stamp,
  type ChallengeId,
  type Earns,
  type Measure,
  type StampId,
  type Why,
} from './rules.ts'

/** `knownBy` is how many people are already behind a place: tips, good calls and mentions elsewhere. */
type Where = { place: string; area: string; cats: string[]; knownBy: number }
export type Action = { ref: string; at: number } & (
  | ({ kind: 'rec'; text: string; been: boolean; sourced: boolean; ask?: string } & Where)
  | ({ kind: 'visit'; text: string; photo?: string; tip: boolean } & Where)
  | { kind: 'list'; places: string[] }
  | ({ kind: 'save'; tip: boolean; near: boolean } & Omit<Where, 'knownBy'>)
  | { kind: 'comment'; on: string; text: string; alone: boolean }
  | { kind: 'endorsed' | 'thanked'; by: string; self: boolean; accountDays: number; traded: number }
  | { kind: 'followed'; by: string; self: boolean; rec: string }
  | { kind: 'trail'; places: string[]; own: boolean }
)
/** One line of history. `off` takes an earlier line back, `on` puts it back again. */
export type Entry = {
  id: string
  at: number
  kind: Earns | 'challenge' | 'stamp' | 'off' | 'on'
  ref: string
  key: string
  xp: number
  counts: boolean
  why?: Why
  place?: string
  area?: string
  cats?: string[]
  first?: boolean
  been?: boolean
  gem?: boolean
  fave?: boolean
  tip?: boolean
  near?: boolean
  by?: string
  photo?: string
  sig?: string
  of?: string
}
/** `skips` is how many times each group's challenge was swapped for another. */
export type Game = { log: Entry[]; user: string; skips?: number[]; v: 2 }
export type Moment =
  { kind: 'level'; level: number } | { kind: 'stamp'; id: StampId } | { kind: 'challenge'; id: ChallengeId }
/** Something that got closer without being finished. */
export type Moved =
  | { kind: 'stamp'; id: StampId; n: number; goal: number }
  | { kind: 'challenge'; id: ChallengeId; n: number; goal: number }
export type Result = { game: Game; xp: number; counts: boolean; why?: Why; moments: Moment[]; moved?: Moved }

// ---- days, always Bengaluru time
const DAY = 864e5
export const dayOf = (at: number) => Math.floor((at + 5.5 * 36e5) / DAY)
export const startOf = (day: number) => day * DAY - 5.5 * 36e5

// ---- reading the history
/** Lines that still stand, oldest first. */
export function live(log: Entry[]) {
  const off = new Set<string>()
  for (const e of log) {
    if (e.kind === 'off') off.add(e.of!)
    else if (e.kind === 'on') off.delete(e.of!)
  }
  return log.filter((e) => e.kind !== 'off' && e.kind !== 'on' && !off.has(e.id))
}
export const total = (log: Entry[]) => log.reduce((n, e) => n + e.xp, 0)
const tipped = (e: Entry) => e.counts && (e.kind === 'rec' || e.kind === 'answer')
/** You ate there: a visit, or a recommendation from someone who has been. */
const ate = (e: Entry) => e.counts && (e.kind === 'visit' || (tipped(e) && !!e.been))
/** Different places you've eaten at, in the order you found them. */
export type Find = { place: string; area: string; cats: string[]; at: number; gem: boolean; fave: boolean }
export function findsOf(on: Entry[]): Find[] {
  const out = new Map<string, Find>()
  for (const e of on)
    if (ate(e)) {
      const f = out.get(e.place!)
      if (f) {
        f.gem ||= !!e.gem
        f.fave ||= !!e.fave
      } else
        out.set(e.place!, {
          place: e.place!,
          area: e.area!,
          cats: e.cats ?? [],
          at: e.at,
          gem: !!e.gem,
          fave: !!e.fave,
        })
    }
  return [...out.values()]
}
const uniq = <T>(xs: T[]) => [...new Set(xs)]
const words = (t: string) =>
  uniq(
    t
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 1),
  )
const alike = (a: string[], b: string[]) => {
  const both = a.filter((x) => b.includes(x)).length,
    all = new Set([...a, ...b]).size
  return all ? both / all : 0
}

// ---- judging one action
/** Somebody has mentioned it, but hardly anybody has. */
export const rare = (place: string, knownBy: number) => knownBy > 0 && knownBy <= ENOUGH.gem && !FAMOUS.includes(place)
/** What an action is worth, given everything before it. Doesn't change anything, so it also powers the preview while posting. */
export function judge(log: Entry[], a: Action): Omit<Entry, 'id'> {
  const past = live(log),
    day = dayOf(a.at),
    said = 'text' in a ? words(a.text) : [],
    sig = said.slice(0, 40).join(' ') || undefined
  const base = { at: a.at, ref: a.ref, ...('place' in a ? { place: a.place, area: a.area, cats: a.cats } : {}) }
  const no = (kind: Earns, key: string, why: Why, extra: Partial<Entry> = {}) => ({
    ...base,
    kind,
    key,
    xp: 0,
    counts: false,
    why,
    ...extra,
  })
  const yes = (kind: Earns, key: string, worth: number, extra: Partial<Entry> = {}) => {
    const today = past.filter((e) => dayOf(e.at) === day && e.xp > 0),
      left = DAY_LIMIT - today.reduce((n, e) => n + e.xp, 0)
    const xp = today.filter((e) => e.kind === kind).length >= PER_DAY[kind] ? 0 : Math.max(0, Math.min(worth, left))
    return {
      ...base,
      kind,
      key,
      xp,
      counts: true as const,
      ...(worth > 0 && xp === 0 ? { why: 'limit' as Why } : {}),
      ...extra,
    }
  }
  const used = (key: string) => past.some((e) => e.counts && e.key === key)
  const copied = () =>
    said.length > 0 && past.some((e) => e.sig && e.ref !== a.ref && alike(said, e.sig.split(' ')) >= ENOUGH.sameText)

  const crowd = (n: number) => ({ gem: 'place' in a && rare(a.place, n), fave: n >= ENOUGH.fave })
  if (a.kind === 'rec') {
    const known = past.some((e) => tipped(e) && e.place === a.place),
      first = !known,
      kind = a.ask ? 'answer' : 'rec',
      key = a.ask ? 'answer:' + a.ask : 'rec:' + a.place
    if (used(key) || (!a.ask && known)) return no(kind, key, 'repeat')
    if (said.length < ENOUGH.recWords) return no(kind, key, 'thin')
    if (copied()) return no(kind, key, 'copy')
    if (!a.been && !a.sourced) return no(kind, key, 'source')
    // An answer that is also your first word on a place is worth as much as a recommendation, so helping never earns less
    return yes(kind, key, first ? XP.rec : XP.answer, { sig, first, been: a.been, ...crowd(a.knownBy) })
  }
  if (a.kind === 'visit') {
    const key = `visit:${a.place}:${day}`
    if (
      past.some(
        (e) => e.kind === 'visit' && e.counts && e.place === a.place && day - dayOf(e.at) < ENOUGH.visitAgainDays,
      )
    )
      return no('visit', key, 'repeat')
    if (a.photo && past.some((e) => e.photo === a.photo)) return no('visit', key, 'copy')
    if (!a.photo && said.length < ENOUGH.visitWords) return no('visit', key, 'photo')
    return yes('visit', key, a.photo ? XP.visit : 0, { photo: a.photo, tip: a.tip, ...crowd(a.knownBy) })
  }
  if (a.kind === 'list') {
    const key = 'list:' + a.ref,
      set = uniq(a.places)
    if (used(key)) return no('list', key, 'repeat')
    if (set.length < ENOUGH.listPlaces) return no('list', key, 'short')
    if (past.some((e) => e.kind === 'list' && e.counts && alike(set, (e.sig ?? '').split(' ')) >= ENOUGH.sameList))
      return no('list', key, 'copy')
    return yes('list', key, XP.list, { sig: set.join(' ') })
  }
  if (a.kind === 'save') {
    const key = 'save:' + a.place
    return used(key)
      ? no('save', key, 'repeat')
      : a.tip
        ? yes('save', key, XP.save, { near: a.near })
        : no('save', key, 'notip')
  }
  if (a.kind === 'comment') {
    const key = `comment:${a.on}:${day}`
    if (a.alone) return no('comment', key, 'self')
    if (used(key)) return no('comment', key, 'repeat')
    if (said.length < ENOUGH.commentWords) return no('comment', key, 'thin')
    return copied() ? no('comment', key, 'copy') : yes('comment', key, XP.comment, { sig })
  }
  if (a.kind === 'trail') {
    const key = 'trail:' + a.ref,
      set = uniq(a.places)
    return used(key)
      ? no('trail', key, 'repeat')
      : a.own
        ? no('trail', key, 'self')
        : set.length < ENOUGH.listPlaces
          ? no('trail', key, 'short')
          : yes('trail', key, 0, { sig: set.join(' ') })
  }
  if (a.kind === 'endorsed' || a.kind === 'thanked') {
    const kind = a.kind,
      key = `${kind}:${a.ref}:${a.by}`
    if (a.self) return no(kind, key, 'self', { by: a.by })
    if (used(key)) return no(kind, key, 'repeat', { by: a.by })
    if (a.accountDays < TRUST.minAccountDays) return no(kind, key, 'newcomer', { by: a.by })
    if (a.traded >= TRUST.traded) return no(kind, key, 'traded', { by: a.by })
    if (
      past.filter((e) => e.kind === kind && e.counts && e.by === a.by && a.at - e.at < TRUST.windowDays * DAY).length >=
      TRUST.fromSamePerson
    )
      return no(kind, key, 'pair', { by: a.by })
    return yes(kind, key, XP[kind], { by: a.by })
  }
  if (a.kind !== 'followed') throw new Error('unknown action')
  const key = `followed:${a.rec}:${a.by}`
  return a.self
    ? no('followed', key, 'self')
    : used(key)
      ? no('followed', key, 'repeat')
      : yes('followed', key, 0, { by: a.by })
}

// ---- levels
/** "Bengaluru" is what a place says when nobody knows its area, so it isn't one. */
const areasOf = (finds: Pick<Find, 'area'>[]) => new Set(finds.map((f) => f.area).filter((a) => a !== 'Bengaluru'))
export function measure(log: Entry[]): Record<Measure, number> {
  const on = live(log),
    finds = findsOf(on),
    n = (f: (e: Entry) => boolean) => on.filter((e) => e.counts && f(e))
  return {
    finds: finds.length,
    tips: new Set(n(tipped).map((e) => e.place)).size,
    areas: areasOf(finds).size,
    foods: FOODS.filter((id) => finds.some((f) => fills(id, f))).length,
    gems: finds.filter((f) => f.gem).length,
    people: new Set(n((e) => ['endorsed', 'thanked', 'followed'].includes(e.kind)).map((e) => e.by)).size,
    lists: n((e) => e.kind === 'list').length,
  }
}
const met = (m: Record<Measure, number>, i: number) =>
  (Object.entries(LEVELS[i].needs) as [Measure, number][]).every(([k, goal]) => m[k] >= goal)
/** You're at the last level whose list, and every list before it, is done. */
export const levelOf = (m: Record<Measure, number>) => {
  let n = 1
  while (n < LEVELS.length && met(m, n)) n++
  return n
}

// ---- stamps
const FOODS = STAMP_IDS.filter((id) => stamp(id).page === 'food')
/** Does this find go towards this stamp? */
export const fills = (id: StampId, f: Pick<Find, 'area' | 'cats'>) => {
  const s = stamp(id)
  return s.area ? s.area === f.area : !!s.cats?.some((c) => f.cats.includes(c))
}
export function stampCount(log: Entry[], id: StampId) {
  const on = live(log),
    finds = findsOf(on),
    page = stamp(id).page,
    who = (kind: string) => new Set(on.filter((e) => e.kind === kind && e.counts).map((e) => e.by)).size,
    some = (kind: string) => on.filter((e) => e.kind === kind && e.counts).length
  if (page !== 'mile') return finds.filter((f) => fills(id, f)).length
  if (id === 'first') return finds.length
  if (id === 'gem') return finds.filter((f) => f.gem).length
  if (id === 'fave') return finds.filter((f) => f.fave).length
  return id === 'trail'
    ? some('trail')
    : id === 'curator'
      ? some('list')
      : id === 'taste'
        ? who('endorsed')
        : id === 'company'
          ? who('thanked')
          : some('challenge')
}

// ---- challenges
const hash = (t: string) => [...t].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7),
  GROUPS = [0, 1, 2] as const
const foodsIn = (f: Pick<Find, 'area' | 'cats'>[]) => FOODS.filter((id) => f.some((x) => fills(id, x)))
export type Challenge = { id: ChallengeId; goal: number; n: number; group: 0 | 1 | 2; k: number }
/** What each group is on, worked out from the history: how many are done says which is next, and only what came after the last one counts. */
export function challengesFor(g: Game, group: 0 | 1 | 2): Challenge {
  const on = live(g.log),
    k = on.filter((e) => e.key.startsWith(`challenge:${group}:`)).length,
    last = on.findLastIndex((e) => e.key.startsWith(`challenge:${group}:`)),
    before = on.slice(0, last + 1),
    since = on.slice(last + 1)
  const had = findsOf(before),
    knew = new Set(had.map((f) => f.place)),
    now = findsOf(since).filter((f) => !knew.has(f.place)),
    n = (f: (e: Entry) => boolean) => since.filter((e) => e.counts && f(e)).length
  const all = (Object.keys(CHALLENGES) as ChallengeId[]).filter((c) => CHALLENGES[c].group === group),
    done = on.filter((e) => e.kind === 'challenge').map((e) => e.ref)
  const open = (c: ChallengeId) =>
    c === 'hood' ? areasOf(had).size < 6 : c === 'newfood' ? had.length > 0 && foodsIn(had).length < FOODS.length : true
  let i = (hash(g.user) + k + (g.skips?.[group] ?? 0)) % all.length
  for (let t = 0; t < all.length && !open(all[i]); t++) i = (i + 1) % all.length
  const id = all[i],
    goal = CHALLENGES[id].goal[done.includes(id) ? 1 : 0],
    areas = areasOf(had),
    foods = foodsIn(had)
  const count = {
    cafes: () => now.filter((f) => fills('coffee', f)).length,
    newfood: () => now.filter((f) => foodsIn([f]).some((x) => !foods.includes(x))).length,
    gem: () => now.filter((f) => f.gem).length,
    trail: () => n((e) => e.kind === 'trail'),
    hood: () =>
      Math.max(0, ...[...areasOf(now)].filter((a) => !areas.has(a)).map((a) => now.filter((f) => f.area === a).length)),
    visits: () => n((e) => e.kind === 'visit'),
    sharer: () => new Set(since.filter(tipped).map((e) => e.place)).size,
    curator: () => n((e) => e.kind === 'list'),
    taker: () => new Set(since.filter((e) => e.kind === 'visit' && e.counts && e.tip).map((e) => e.place)).size,
    saver: () => n((e) => e.kind === 'save' && !!e.near),
    helper: () => n((e) => e.kind === 'answer'),
  }[id]()
  return { id, goal, n: Math.min(goal, count), group, k }
}

// ---- changing the history. Lines are added, never edited.
const add = (log: Entry[], e: Omit<Entry, 'id'>): Entry[] => [...log, { ...e, id: 'e' + log.length }]
function settle(g: Game, at: number): Game {
  let log = g.log
  const has = (key: string) => live(log).some((e) => e.key === key)
  for (const x of GROUPS) {
    const c = challengesFor({ ...g, log }, x)
    if (c.n >= c.goal)
      log = add(log, { at, kind: 'challenge', ref: c.id, key: `challenge:${x}:${c.k}`, xp: 0, counts: true })
  }
  for (const id of STAMP_IDS)
    if (!has('stamp:' + id) && stampCount(log, id) >= stamp(id).goal)
      log = add(log, { at, kind: 'stamp', ref: id, key: 'stamp:' + id, xp: 0, counts: true })
  return { ...g, log }
}
function news(a: Game, b: Game): Pick<Result, 'moments' | 'moved'> {
  const fresh = b.log.slice(a.log.length),
    up = levelOf(measure(b.log))
  if (!fresh.some((e) => e.counts)) return { moments: [] }
  const moments: Moment[] = [
    ...fresh.filter((e) => e.kind === 'stamp').map((e) => ({ kind: 'stamp' as const, id: e.ref as StampId })),
    ...(up > levelOf(measure(a.log)) ? [{ kind: 'level' as const, level: up }] : []),
    ...fresh
      .filter((e) => e.kind === 'challenge')
      .map((e) => ({ kind: 'challenge' as const, id: e.ref as ChallengeId })),
  ]
  const got = new Set(
    live(b.log)
      .filter((e) => e.kind === 'stamp')
      .map((e) => e.ref),
  )
  const near: Moved[] = [
    ...STAMP_IDS.filter((id) => !got.has(id)).map((id) => ({
      kind: 'stamp' as const,
      id,
      n: stampCount(b.log, id),
      was: stampCount(a.log, id),
      goal: stamp(id).goal,
    })),
    ...GROUPS.map((x) => ({ now: challengesFor(b, x), was: challengesFor(a, x) }))
      .filter((x) => x.now.k === x.was.k)
      .map(({ now, was }) => ({ kind: 'challenge' as const, id: now.id, n: now.n, was: was.n, goal: now.goal })),
  ]
    .filter((x) => x.n > x.was && x.n < x.goal)
    .map(({ was: _, ...x }) => x)
    .sort((x, y) => y.n / y.goal - x.n / x.goal)
  return { moments, moved: near[0] }
}
/** Not in the mood for this one: the next in its group steps in. */
export const swap = (g: Game, group: 0 | 1 | 2): Game => ({
  ...g,
  skips: GROUPS.map((x) => (g.skips?.[x] ?? 0) + Number(x === group)),
})
export function record(g: Game, a: Action): Result {
  const e = judge(g.log, a)
  if (e.why === 'repeat' && a.kind !== 'rec' && a.kind !== 'visit')
    return { game: g, xp: 0, counts: false, why: e.why, moments: [] } // pressing again isn't news
  const game = settle({ ...g, log: add(g.log, e) }, a.at)
  return { game, xp: total(game.log) - total(g.log), counts: e.counts, why: e.why, ...news(g, game) }
}
/** Takes back what a deleted post or a withdrawn good call earned. `mine` also rechecks what it led to: trails, stamps, and the last challenge in each group. Challenges before that are settled. */
export function takeBack(g: Game, ref: string, at: number, by?: string, mine = true): Game {
  let log = g.log
  const off = (e: Entry) => {
    log = add(log, { at, kind: 'off', ref: e.ref, key: e.key, xp: -e.xp, counts: false, of: e.id })
  }
  const hit = live(log).filter(
    (e) => e.ref === ref && e.kind !== 'challenge' && e.kind !== 'stamp' && (!by || e.by === by),
  )
  hit.forEach(off)
  if (mine) {
    const been = findsOf(live(log)).map((f) => f.place)
    for (const e of live(log).filter((x) => x.kind === 'trail' && !x.sig!.split(' ').every((p) => been.includes(p))))
      off(e)
    for (const x of GROUPS) {
      const e = live(log).findLast((y) => y.key.startsWith(`challenge:${x}:`))
      if (
        e &&
        challengesFor({ ...g, log: log.map((y) => (y.id === e.id ? { ...y, key: 'checking' } : y)) }, x).n <
          challengesFor({ ...g, log: g.log.slice(0, +e.id.slice(1)) }, x).goal
      )
        off(e)
    }
    for (const e of live(log).filter((x) => x.kind === 'stamp'))
      if (stampCount(log, e.ref as StampId) < stamp(e.ref as StampId).goal) off(e)
  }
  return { ...g, log }
}
/** Undo of a delete: the same lines stand again. */
export function putBack(g: Game, ref: string, at: number): Game {
  let log = g.log
  const on = new Set(live(log).map((e) => e.id)),
    last = log.findLast((e) => e.kind === 'off' && e.ref === ref)
  if (!last) return g
  for (const x of log.filter((e) => e.kind === 'off' && e.at === last.at && !on.has(e.of!))) {
    const e = log.find((y) => y.id === x.of)!
    if (!live(log).some((y) => y.key === e.key && y.counts))
      log = add(log, { at, kind: 'on', ref: e.ref, key: e.key, xp: e.xp, counts: false, of: e.id })
  }
  return { ...g, log }
}
export const fresh = (user: string): Game => ({ log: [], user, v: 2 })

// ---- everything a screen needs, in one go
export function read(g: Game) {
  const on = live(g.log),
    m = measure(g.log),
    level = levelOf(m),
    to = LEVELS[level],
    needs = to
      ? (Object.entries(to.needs) as [Measure, number][]).map(([id, goal]) => ({ id, goal, n: Math.min(goal, m[id]) }))
      : [],
    finds = findsOf(on)
  const stamps = STAMP_IDS.map((id) => ({
      id,
      goal: stamp(id).goal,
      n: Math.min(stamp(id).goal, stampCount(g.log, id)),
      at: on.find((e) => e.key === 'stamp:' + id)?.at,
    })),
    left = stamps.filter((s) => !s.at)
  return {
    started: on.some((e) => e.counts),
    level,
    name: LEVELS[level - 1].name,
    next: to && { name: to.name, needs },
    part: needs.length ? needs.reduce((n, x) => n + x.n / x.goal, 0) / needs.length : 1,
    stamps,
    got: stamps.length - left.length,
    nearest: left
      .filter((s) => s.n > 0)
      .sort((a, b) => a.goal - a.n - (b.goal - b.n) || b.n / b.goal - a.n / a.goal)[0] as
      (typeof stamps)[0] | undefined,
    finds,
    challenges: GROUPS.map((x) => challengesFor(g, x)),
    done: on.filter((e) => e.kind === 'challenge').length,
    impact: {
      people: m.people,
      visits: on.filter((e) => e.kind === 'followed' && e.counts).length,
      calls: on.filter((e) => e.kind === 'endorsed' && e.counts).length,
    },
  }
}
export type Progress = ReturnType<typeof read>

/** Checks a history against its own rules. An empty answer means it adds up. */
export function audit(log: Entry[]) {
  const bad: string[] = [],
    on = live(log),
    keys = on.filter((e) => e.counts).map((e) => e.key),
    byDay = new Map<number, number>()
  keys.filter((k, i) => keys.indexOf(k) !== i).forEach((k) => bad.push('rewarded twice: ' + k))
  log.forEach((e, i) => {
    if (e.id !== 'e' + i) bad.push('out of order: ' + e.id)
    if (e.of && !log.slice(0, i).some((x) => x.id === e.of && Math.abs(x.xp) === Math.abs(e.xp)))
      bad.push('takes back something else: ' + e.id)
    if (e.kind !== 'off' && (e.xp < 0 || (e.xp > 0 && !e.counts && e.kind !== 'on')))
      bad.push('XP without a reason: ' + e.id)
  })
  on.forEach((e) => byDay.set(dayOf(e.at), (byDay.get(dayOf(e.at)) ?? 0) + e.xp))
  byDay.forEach((n, d) => n > DAY_LIMIT && bad.push(`over the daily limit on day ${d}`))
  if (total(log) !== on.reduce((n, e) => n + e.xp, 0)) bad.push("the total doesn't match")
  return bad
}
