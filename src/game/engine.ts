/* The rules at work. Pure functions over a history that is only ever added to: no clock, storage or screen in here.
   The app runs it on the device; the server runs the same file on facts it looked up itself. */
import { BADGES, DAY_LIMIT, ENOUGH, LEVELS, PER_DAY, QUESTS, QUEST_XP, RUN, TRUST, XP, type BadgeId, type Earns, type QuestId, type Why } from './rules.ts'

type Where = { place: string; area: string; cats: string[] }
export type Action = { ref: string; at: number } & (
  | ({ kind: 'rec'; text: string; been: boolean; sourced: boolean; knownBy: number; ask?: string } & Where)
  | ({ kind: 'visit'; text: string; photo?: string } & Where)
  | { kind: 'list'; places: string[] }
  | ({ kind: 'save'; tip: boolean } & Where)
  | { kind: 'comment'; on: string; text: string; alone: boolean }
  | { kind: 'endorsed'; by: string; self: boolean; accountDays: number; traded: number; asker: boolean }
  | { kind: 'followed'; by: string; self: boolean; rec: string }
)
/** One line of history. `off` takes an earlier line back, `on` puts it back again. */
export type Entry = {
  id: string; at: number; kind: Earns | 'quest' | 'badge' | 'off' | 'on'; ref: string; key: string; xp: number; counts: boolean
  why?: Why; place?: string; area?: string; cats?: string[]; first?: boolean; gem?: boolean; by?: string; helped?: boolean; photo?: string; sig?: string; of?: string
}
export type Pace = { from: number; days: number }
export type Game = { log: Entry[]; pace: Pace[]; user: string }
export type Moment = { kind: 'level'; level: number } | { kind: 'badge'; id: BadgeId } | { kind: 'quest'; id: QuestId } | { kind: 'run'; days: number }
export type Result = { game: Game; xp: number; why?: Why; moments: Moment[] }

// ---- days and weeks, always Bengaluru time. A week starts on Monday.
const DAY = 864e5
export const dayOf = (at: number) => Math.floor((at + 5.5 * 36e5) / DAY)
export const weekOf = (day: number) => Math.floor((day + 3) / 7)
export const mondayOf = (week: number) => week * 7 - 3
export const startOf = (day: number) => day * DAY - 5.5 * 36e5

// ---- reading the history
/** Lines that still stand, oldest first. */
export function live(log: Entry[]) {
  const off = new Set<string>()
  for (const e of log) { if (e.kind === 'off') off.add(e.of!); else if (e.kind === 'on') off.delete(e.of!) }
  return log.filter((e) => e.kind !== 'off' && e.kind !== 'on' && !off.has(e.id))
}
export const total = (log: Entry[]) => log.reduce((n, e) => n + e.xp, 0)
export const levelOf = (xp: number) => LEVELS.reduce((n, l, i) => (xp >= l.at ? i + 1 : n), 1)
const ACTIVE = ['rec', 'answer', 'list', 'visit', 'save', 'comment']
/** Things you did that count, as opposed to things other people did for you. */
const active = (e: Entry) => e.counts && ACTIVE.includes(e.kind)
const tipped = (e: Entry) => e.counts && (e.kind === 'rec' || e.kind === 'answer')
const uniq = <T,>(xs: T[]) => [...new Set(xs)]
const words = (t: string) => uniq(t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((w) => w.length > 1))
const alike = (a: string[], b: string[]) => { const both = a.filter((x) => b.includes(x)).length, all = new Set([...a, ...b]).size; return all ? both / all : 0 }

// ---- judging one action
/** What an action is worth, given everything before it. Doesn't change anything, so it also powers the preview while posting. */
export function judge(log: Entry[], a: Action): Omit<Entry, 'id'> {
  const past = live(log), day = dayOf(a.at), said = 'text' in a ? words(a.text) : [], sig = said.slice(0, 40).join(' ') || undefined
  const base = { at: a.at, ref: a.ref, ...('place' in a ? { place: a.place, area: a.area, cats: a.cats } : {}) }
  const no = (kind: Earns, key: string, why: Why, extra: Partial<Entry> = {}) => ({ ...base, kind, key, xp: 0, counts: false, why, ...extra })
  const yes = (kind: Earns, key: string, worth: number, extra: Partial<Entry> = {}) => {
    const today = past.filter((e) => dayOf(e.at) === day && e.xp > 0 && e.kind !== 'quest'), left = DAY_LIMIT - today.reduce((n, e) => n + e.xp, 0)
    const xp = today.filter((e) => e.kind === kind).length >= PER_DAY[kind] ? 0 : Math.max(0, Math.min(worth, left))
    return { ...base, kind, key, xp, counts: true, ...(worth > 0 && xp === 0 ? { why: 'limit' as Why } : {}), ...extra }
  }
  const used = (key: string) => past.some((e) => e.counts && e.key === key)
  const copied = () => said.length > 0 && past.some((e) => e.sig && e.ref !== a.ref && alike(said, e.sig.split(' ')) >= ENOUGH.sameText)

  if (a.kind === 'rec') {
    const known = past.some((e) => tipped(e) && e.place === a.place), first = !known, kind = a.ask ? 'answer' : 'rec', key = a.ask ? 'answer:' + a.ask : 'rec:' + a.place
    if (used(key) || (!a.ask && known)) return no(kind, key, 'repeat')
    if (said.length < ENOUGH.recWords) return no(kind, key, 'thin')
    if (copied()) return no(kind, key, 'copy')
    if (!a.been && !a.sourced) return no(kind, key, 'source')
    // An answer that is also your first word on a place is worth as much as a recommendation, so helping never earns less
    return yes(kind, key, first ? XP.rec : XP.answer, { sig, first, gem: first && a.knownBy <= ENOUGH.gemKnownBy })
  }
  if (a.kind === 'visit') {
    const key = `visit:${a.place}:${day}`
    if (past.some((e) => e.kind === 'visit' && e.counts && e.place === a.place && day - dayOf(e.at) < ENOUGH.visitAgainDays)) return no('visit', key, 'repeat')
    if (a.photo && past.some((e) => e.photo === a.photo)) return no('visit', key, 'copy')
    if (!a.photo) return said.length >= ENOUGH.visitWords ? { ...yes('visit', key, 0), why: 'photo' } : no('visit', key, 'photo')
    return yes('visit', key, XP.visit, { photo: a.photo })
  }
  if (a.kind === 'list') {
    const key = 'list:' + a.ref, set = uniq(a.places)
    if (used(key)) return no('list', key, 'repeat')
    if (set.length < ENOUGH.listPlaces) return no('list', key, 'short')
    if (past.some((e) => e.kind === 'list' && e.counts && alike(set, (e.sig ?? '').split(' ')) >= ENOUGH.sameList)) return no('list', key, 'copy')
    return yes('list', key, XP.list, { sig: set.join(' ') })
  }
  if (a.kind === 'save') { const key = 'save:' + a.place; return used(key) ? no('save', key, 'repeat') : a.tip ? yes('save', key, XP.save) : no('save', key, 'notip') }
  if (a.kind === 'comment') {
    const key = `comment:${a.on}:${day}`
    if (a.alone) return no('comment', key, 'self')
    if (used(key)) return no('comment', key, 'repeat')
    if (said.length < ENOUGH.commentWords) return no('comment', key, 'thin')
    return copied() ? no('comment', key, 'copy') : yes('comment', key, XP.comment, { sig })
  }
  if (a.kind === 'endorsed') {
    const key = `endorsed:${a.ref}:${a.by}`, x = { by: a.by, helped: a.asker }
    if (a.self) return no('endorsed', key, 'self', { by: a.by })
    if (used(key)) return no('endorsed', key, 'repeat', { by: a.by })
    if (a.accountDays < TRUST.minAccountDays) return no('endorsed', key, 'newcomer', { by: a.by })
    if (a.traded >= TRUST.traded) return no('endorsed', key, 'traded', { by: a.by })
    if (past.filter((e) => e.kind === 'endorsed' && e.counts && e.by === a.by && a.at - e.at < TRUST.windowDays * DAY).length >= TRUST.fromSamePerson) return no('endorsed', key, 'pair', { by: a.by })
    return yes('endorsed', key, XP.endorsed, x)
  }
  const key = `followed:${a.rec}:${a.by}`
  return a.self ? no('followed', key, 'self') : used(key) ? no('followed', key, 'repeat') : yes('followed', key, 0, { by: a.by, helped: true })
}

// ---- quests
const hash = (t: string) => [...t].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7)
const FEEDS: Record<QuestId, (e: Entry) => boolean> = {
  guru: tipped, curator: (e) => e.kind === 'list' && e.counts, gem: (e) => tipped(e) && !!e.gem, hood: (e) => (tipped(e) || (e.kind === 'visit' && e.counts)), sharer: (e) => e.kind === 'visit' && e.counts,
  morning: (e) => tipped(e) && !!e.cats?.includes('breakfast'), helper: (e) => e.kind === 'answer' && e.counts, talker: (e) => e.kind === 'comment' && e.counts, saver: (e) => e.kind === 'save' && e.counts,
}
const areasOf = (log: Entry[]) => uniq(log.filter(FEEDS.hood).map((e) => e.area!))
/** Three quests for a week, one from each group. Settled by what came before Monday, so they never change midweek. */
export function questsFor(g: Game, week: number): { id: QuestId; goal: number }[] {
  const from = startOf(mondayOf(week)), before = g.log.filter((e) => e.at < from), lately = before.filter((e) => e.at >= from - 28 * DAY), level = levelOf(total(before)), seed = hash(g.user) + week
  return ([0, 1, 2] as const).map((group) => {
    const pool = (Object.keys(QUESTS) as QuestId[]).filter((q) => QUESTS[q].group === group && !(q === 'hood' && areasOf(before).length > 5)), turn = pool.map((_, i) => pool[(seed + i) % pool.length])
    // each week one group offers something close to what you already enjoy; the other two take turns
    const id = week % 3 === group && lately.length ? [...turn].sort((a, b) => lately.filter(FEEDS[b]).length - lately.filter(FEEDS[a]).length)[0] : turn[0]
    return { id, goal: QUESTS[id].goal[level >= 4 ? 1 : 0] }
  })
}
function questCount(g: Game, id: QuestId, week: number) {
  const mine = live(g.log).filter((e) => weekOf(dayOf(e.at)) === week && FEEDS[id](e))
  if (id !== 'hood') return ['guru', 'gem', 'morning'].includes(id) ? new Set(mine.map((e) => e.place)).size : mine.length
  const old = areasOf(g.log.filter((e) => e.at < startOf(mondayOf(week)))), fresh = mine.filter((e) => !old.includes(e.area!))
  return Math.max(0, ...uniq(fresh.map((e) => e.area)).map((a) => new Set(fresh.filter((e) => e.area === a).map((e) => e.place)).size))
}

// ---- badges
export function badgeCount(log: Entry[], id: BadgeId) {
  const on = live(log), tips = on.filter(tipped), places = (f: (e: Entry) => boolean) => new Set(tips.filter(f).map((e) => e.place)).size
  if (id === 'first') return Math.min(1, tips.length)
  if (id === 'coffee') return places((e) => e.cats!.some((c) => c === 'coffee' || c === 'cafes'))
  if (id === 'breakfast') return places((e) => e.cats!.includes('breakfast'))
  if (id === 'scout') return areasOf(on).length
  if (id === 'gem') return places((e) => !!e.gem)
  return id === 'taste' ? on.filter((e) => e.kind === 'endorsed' && e.counts).length : new Set(on.filter((e) => e.counts && e.helped).map((e) => e.by)).size
}

// ---- how much to show. Each step waits for the one before it, and nothing is hidden again once shown.
export type Stage = 0 | 1 | 2 | 3 | 4 | 5
export function stageOf(log: Entry[]): Stage {
  const did = log.filter(active), days = new Set(did.map((e) => dayOf(e.at))).size, xp = log.reduce((n, e) => n + Math.max(0, e.kind === 'on' ? 0 : e.xp), 0)
  const steps = [did.length > 0, did.length >= 3 || xp >= 40, days >= 2, days >= 3, days >= 5 || (days >= 3 && xp >= 150)], n = steps.findIndex((x) => !x)
  return (n < 0 ? 5 : n) as Stage
}

// ---- runs: days with a discovery, with rest days built in
export type DayMark = 'done' | 'rest' | 'spare' | 'missed' | 'today' | 'ahead' | 'none'
export function runOf(g: Game, now: number) {
  const today = dayOf(now), done = new Set(live(g.log).filter(active).map((e) => dayOf(e.at))), marks = new Map<number, DayMark>(), rests = new Map<number, number>()
  const paceFor = (week: number) => g.pace.filter((p) => p.from <= week).at(-1)?.days ?? RUN.pace
  let run = 0, best = 0, last = 0, spare = 0
  for (let d = Math.min(today, ...done); d <= today; d++) {
    const w = weekOf(d)
    if (done.has(d)) { run++; best = Math.max(best, run); marks.set(d, 'done'); if (run % RUN.spareEvery === 0) spare = Math.min(RUN.maxSpare, spare + 1) }
    else if (d === today) marks.set(d, 'today')
    else if (run) {
      if ((rests.get(w) ?? 0) < 7 - paceFor(w)) { rests.set(w, (rests.get(w) ?? 0) + 1); marks.set(d, 'rest') }
      else if (spare) { spare--; marks.set(d, 'spare') }
      else { last = run; run = 0; marks.set(d, 'missed') }
    }
  }
  const week = weekOf(today), pace = paceFor(week), restLeft = Math.max(0, 7 - pace - (rests.get(week) ?? 0)), monday = mondayOf(week)
  const days = Array.from({ length: 7 }, (_, i) => ({ day: monday + i, mark: marks.get(monday + i) ?? (monday + i > today ? 'ahead' : 'none') as DayMark }))
  return { run, best, last, spare, pace, nextPace: g.pace.at(-1)?.days ?? RUN.pace, restLeft, days, done: days.filter((d) => d.mark === 'done').length, today: done.has(today), lastCall: run > 0 && !done.has(today) && !restLeft && !spare, next: RUN.milestones.find((m) => m > run) }
}
/** The first choice applies now. Later changes start next Monday, so a pace can't be bent to rescue a week. */
export const setPace = (g: Game, days: number, now: number): Game => { const w = weekOf(dayOf(now)), from = g.pace.length ? w + 1 : w; return { ...g, pace: [...g.pace.filter((p) => p.from < from), { from, days }] } }

// ---- changing the history. Lines are added, never edited.
const add = (log: Entry[], e: Omit<Entry, 'id'>): Entry[] => [...log, { ...e, id: 'e' + log.length }]
function settle(g: Game, at: number): Game {
  let log = g.log; const has = (key: string) => live(log).some((e) => e.key === key), week = weekOf(dayOf(at))
  if (stageOf(log) >= 4) for (const q of questsFor(g, week)) { const key = `quest:${week}:${q.id}`; if (!has(key) && questCount({ ...g, log }, q.id, week) >= q.goal) log = add(log, { at, kind: 'quest', ref: q.id, key, xp: QUEST_XP, counts: true }) }
  for (const id of Object.keys(BADGES) as BadgeId[]) if (!has('badge:' + id) && badgeCount(log, id) >= BADGES[id].goal) log = add(log, { at, kind: 'badge', ref: id, key: 'badge:' + id, xp: 0, counts: true })
  return { ...g, log }
}
function moments(a: Game, b: Game, at: number): Moment[] {
  const fresh = b.log.slice(a.log.length), up = levelOf(total(b.log)), run = runOf(b, at).run, was = runOf(a, at).run
  return [...(up > levelOf(total(a.log)) ? [{ kind: 'level' as const, level: up }] : []), ...fresh.filter((e) => e.kind === 'badge').map((e) => ({ kind: 'badge' as const, id: e.ref as BadgeId })), ...fresh.filter((e) => e.kind === 'quest').map((e) => ({ kind: 'quest' as const, id: e.ref as QuestId })), ...(run > was && RUN.milestones.includes(run) ? [{ kind: 'run' as const, days: run }] : [])]
}
export function record(g: Game, a: Action): Result {
  const e = judge(g.log, a)
  if (e.why === 'repeat' && a.kind !== 'rec' && a.kind !== 'visit') return { game: g, xp: 0, why: e.why, moments: [] } // pressing again isn't news
  const game = settle({ ...g, log: add(g.log, e) }, a.at)
  return { game, xp: total(game.log) - total(g.log), why: e.why, moments: moments(g, game, a.at) }
}
/** Takes back what a deleted post or a withdrawn good call earned. `mine` also rechecks quests and badges it led to. */
export function takeBack(g: Game, ref: string, at: number, by?: string, mine = true): Game {
  let log = g.log; const off = (e: Entry) => { log = add(log, { at, kind: 'off', ref: e.ref, key: e.key, xp: -e.xp, counts: false, of: e.id }) }
  const hit = live(log).filter((e) => e.ref === ref && e.kind !== 'quest' && e.kind !== 'badge' && (!by || e.by === by)); hit.forEach(off)
  if (mine) {
    for (const w of uniq(hit.map((e) => weekOf(dayOf(e.at))))) for (const q of questsFor(g, w)) { const e = live(log).find((x) => x.key === `quest:${w}:${q.id}`); if (e && questCount({ ...g, log }, q.id, w) < q.goal) off(e) }
    for (const e of live(log).filter((x) => x.kind === 'badge')) if (badgeCount(log, e.ref as BadgeId) < BADGES[e.ref as BadgeId].goal) off(e)
  }
  return { ...g, log }
}
/** Undo of a delete: the same lines stand again. */
export function putBack(g: Game, ref: string, at: number): Game {
  let log = g.log; const on = new Set(live(log).map((e) => e.id)), last = log.findLast((e) => e.kind === 'off' && e.ref === ref); if (!last) return g
  for (const x of log.filter((e) => e.kind === 'off' && e.at === last.at && !on.has(e.of!))) { const e = log.find((y) => y.id === x.of)!; if (!live(log).some((y) => y.key === e.key && y.counts)) log = add(log, { at, kind: 'on', ref: e.ref, key: e.key, xp: e.xp, counts: false, of: e.id }) }
  return { ...g, log }
}
export const fresh = (user: string): Game => ({ log: [], pace: [], user })

// ---- everything a screen needs, in one go
export function read(g: Game, now: number) {
  const on = live(g.log), xp = total(g.log), level = levelOf(xp), from = LEVELS[level - 1].at, to = LEVELS[level]?.at, week = weekOf(dayOf(now)), stage = stageOf(g.log)
  const quests = stage >= 4 ? questsFor(g, week).map((q) => ({ ...q, n: Math.min(q.goal, questCount(g, q.id, week)), done: on.some((e) => e.key === `quest:${week}:${q.id}`) })) : []
  const badges = (Object.keys(BADGES) as BadgeId[]).map((id) => ({ id, goal: BADGES[id].goal, n: Math.min(BADGES[id].goal, badgeCount(g.log, id)), at: on.find((e) => e.key === 'badge:' + id)?.at }))
  return {
    stage, xp, level, name: LEVELS[level - 1].name, next: to === undefined ? undefined : { name: LEVELS[level].name, left: to - xp }, part: to === undefined ? 1 : (xp - from) / (to - from),
    today: on.filter((e) => dayOf(e.at) === dayOf(now)).reduce((n, e) => n + e.xp, 0), run: runOf(g, now), quests, questEnds: mondayOf(week + 1) - dayOf(now), badges,
    areas: areasOf(on), impact: { people: badgeCount(g.log, 'hero'), visits: on.filter((e) => e.kind === 'followed' && e.counts).length, calls: badgeCount(g.log, 'taste') },
  }
}
export type Progress = ReturnType<typeof read>

/** Checks a history against its own rules. An empty answer means it adds up. */
export function audit(log: Entry[]) {
  const bad: string[] = [], on = live(log), keys = on.filter((e) => e.counts).map((e) => e.key), byDay = new Map<number, number>()
  keys.filter((k, i) => keys.indexOf(k) !== i).forEach((k) => bad.push('rewarded twice: ' + k))
  log.forEach((e, i) => { if (e.id !== 'e' + i) bad.push('out of order: ' + e.id); if (e.of && !log.slice(0, i).some((x) => x.id === e.of && Math.abs(x.xp) === Math.abs(e.xp))) bad.push('takes back something else: ' + e.id); if (e.kind !== 'off' && (e.xp < 0 || (e.xp > 0 && !e.counts && e.kind !== 'on'))) bad.push('XP without a reason: ' + e.id) })
  on.filter((e) => e.kind !== 'quest').forEach((e) => byDay.set(dayOf(e.at), (byDay.get(dayOf(e.at)) ?? 0) + e.xp)); byDay.forEach((n, d) => n > DAY_LIMIT && bad.push(`over the daily limit on day ${d}`))
  if (total(log) !== on.reduce((n, e) => n + e.xp, 0)) bad.push("the total doesn't match")
  return bad
}
