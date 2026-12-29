import { test } from 'node:test'
import assert from 'node:assert/strict'
import { audit, dayOf, fresh, judge, live, mondayOf, putBack, questsFor, read, record, runOf, setPace, startOf, takeBack, total, weekOf, type Action, type Game } from '../src/game/engine.ts'
import { QUESTS } from '../src/game/rules.ts'

const MON = mondayOf(weekOf(dayOf(Date.UTC(2026, 11, 7, 6)))), at = (day: number, hour = 10) => startOf(MON + day) + hour * 36e5
const AREAS = ['Indiranagar', 'Koramangala', 'Jayanagar', 'HSR Layout', 'Malleshwaram', 'Basavanagudi']
let n = 0
const NOTE = ['Order the crisp masala dosa and sit upstairs', 'Filter coffee here tastes strong and never sweet', 'Quiet corner tables with plug points near windows', 'Their mutton biryani finishes before two on Sundays', 'Ghee podi idli arrives soft, steaming and generous', 'Share the thin crust pizza, skip dessert entirely', 'Weekday mornings mean short queues and fresh vada', 'Garden seats stay cool even during April afternoons']
const rec = (day: number, x: Partial<Extract<Action, { kind: 'rec' }>> = {}): Action => { n++; return { kind: 'rec', ref: 'r' + n, at: at(day), place: 'p' + n, area: AREAS[0], cats: ['breakfast'], text: NOTE[n % 8] + ' number' + n + ' item' + n * 7 + ' extra' + n * 3, been: true, sourced: false, knownBy: 9, ...x } }
const save = (day: number, place: string): Action => ({ kind: 'save', ref: place, at: at(day), place, area: AREAS[0], cats: [], tip: true })
const visit = (day: number, x = {}): Action => { n++; return { kind: 'visit', ref: 'v' + n, at: at(day), place: 'p' + n, area: AREAS[0], cats: [], text: 'Loved the food here', photo: 'ph' + n, ...x } }
const good = (ref: string, by: string, day: number, x = {}): Action => ({ kind: 'endorsed', ref, at: at(day), by, self: false, accountDays: 40, traded: 0, asker: false, ...x })
const play = (g: Game, ...as: Action[]) => as.reduce((s, a) => { const r = record(s, a).game; assert.deepEqual(audit(r.log), []); return r }, g)
const xp = (g: Game) => total(g.log)

test('each action earns what the brief says', () => {
  const g = fresh('me')
  assert.equal(record(g, rec(0)).xp, 20)
  assert.equal(record(g, { kind: 'list', ref: 'l', at: at(0), places: ['a', 'b', 'c'] }).xp, 35)
  assert.equal(record(g, visit(0)).xp, 20)
  assert.equal(record(g, save(0, 'x')).xp, 2)
  assert.equal(record(g, { kind: 'comment', ref: 'c', on: 'a1', at: at(0), alone: false, text: 'We went last Sunday and the wait was twenty minutes' }).xp, 5)
  assert.equal(record(g, good('r', 'nik', 0)).xp, 5)
  const known = play(g, rec(0, { place: 'z' })); assert.equal(record(known, rec(0, { place: 'z', ask: 'a1' })).xp, 15)
  assert.equal(record(g, rec(0, { ask: 'a1' })).xp, 20, 'a first word on a place earns the same inside an answer')
})
test('the same thing never pays twice', () => {
  let g = play(fresh('me'), rec(0, { place: 'z' })); assert.equal(record(g, rec(1, { place: 'z' })).why, 'repeat'); assert.equal(record(g, rec(1, { place: 'z' })).xp, 0)
  g = play(g, save(0, 'x')); const size = g.log.length; g = play(g, save(0, 'x'), save(1, 'x')); assert.equal(g.log.length, size)
  g = play(g, good('r1', 'nik', 1)); const was = xp(g); g = play(g, good('r1', 'nik', 1), good('r1', 'nik', 2)); assert.equal(xp(g), was)
  g = play(g, visit(1, { place: 'v', photo: 'same' })); assert.equal(record(g, visit(5, { place: 'v' })).why, 'repeat'); assert.equal(record(g, visit(5, { photo: 'same' })).why, 'copy'); assert.equal(record(g, visit(40, { place: 'v' })).xp, 20)
})
test('thin, copied and unsourced posts earn nothing', () => {
  const g = play(fresh('me'), rec(0, { text: 'Order the podi idli and sit outside before nine' }))
  assert.equal(record(g, rec(0, { text: 'good good good good good good' })).why, 'thin')
  assert.equal(record(g, rec(0, { text: 'Order the podi idli and sit outside before nine!!' })).why, 'copy')
  assert.equal(record(g, rec(0, { been: false })).why, 'source'); assert.equal(record(g, rec(0, { been: false, sourced: true })).xp, 20)
  assert.equal(record(g, { kind: 'list', ref: 'l', at: at(0), places: ['a', 'b', 'b'] }).why, 'short')
  const l = play(g, { kind: 'list', ref: 'l', at: at(0), places: ['a', 'b', 'c'] }); assert.equal(record(l, { kind: 'list', ref: 'm', at: at(1), places: ['c', 'b', 'a'] }).why, 'copy')
  assert.equal(record(g, { kind: 'comment', ref: 'c', on: 'x', at: at(0), alone: false, text: 'nice nice' }).why, 'thin')
})
test('self, traded, repeated and brand-new good calls are ignored', () => {
  const g = fresh('me')
  assert.equal(record(g, good('r', 'me', 0, { self: true })).xp, 0); assert.equal(record(g, good('r', 'a', 0, { accountDays: 0 })).why, 'newcomer'); assert.equal(record(g, good('r', 'a', 0, { traded: 3 })).why, 'traded')
  const three = play(g, good('r1', 'a', 0), good('r2', 'a', 1), good('r3', 'a', 2)); assert.equal(xp(three), 15); assert.equal(record(three, good('r4', 'a', 3)).why, 'pair'); assert.equal(record(three, good('r4', 'b', 3)).xp, 5)
})
test('daily limits hold, per kind and overall', () => {
  let g = play(fresh('me'), ...Array.from({ length: 6 }, () => rec(0))); assert.equal(xp(g), 100); assert.equal(g.log.filter((e) => e.why === 'limit').length, 1)
  g = play(g, { kind: 'list', ref: 'l', at: at(0), places: ['a', 'b', 'c'] }, visit(0), visit(0)); assert.equal(xp(g), 150)
  assert.equal(record(g, rec(1)).xp >= 20, true, 'the next day starts fresh')
})
test('levels change at the right totals', () => {
  let g = play(fresh('me'), ...Array.from({ length: 5 }, () => rec(0)), { kind: 'list', ref: 'l', at: at(0), places: ['a', 'b', 'c'] }); assert.equal(read(g, at(0)).level, 1)
  const r = record(g, visit(0)); assert.equal(total(r.game.log), 150); assert.deepEqual(r.moments[0], { kind: 'level', level: 2 }); assert.equal(read(r.game, at(0)).name, 'Food Explorer'); assert.equal(read(r.game, at(0)).next!.left, 250)
})
test('a run survives rest days, then spares, then starts again without losing the best', () => {
  let g = play(fresh('me'), save(0, 'a'), save(1, 'b')); const run = (d: number) => runOf(g, at(d, 20))
  assert.equal(run(1).run, 2); assert.equal(run(4).run, 2, 'two rest days a week by default'); assert.equal(run(5).run, 0); assert.equal(run(5).last, 2)
  g = play(g, save(4, 'c')); assert.deepEqual(run(4).days.map((d) => d.mark), ['done', 'done', 'rest', 'rest', 'done', 'ahead', 'ahead'])
  let h = play(fresh('me'), ...[0, 1, 2, 3, 4, 5, 6].map((d) => save(d, 's' + d))); assert.equal(runOf(h, at(6)).spare, 1)
  assert.equal(runOf(h, at(10)).run, 7, 'rest, rest, spare'); assert.equal(runOf(h, at(11)).run, 0); assert.equal(runOf(h, at(11)).best, 7)
  h = setPace(fresh('me'), 3, at(0)); h = play(h, save(0, 'a')); assert.equal(runOf(h, at(5)).run, 1, 'an easy pace gives four rest days'); assert.equal(runOf(setPace(h, 7, at(5)), at(5)).pace, 3, 'changes wait for Monday')
})
test('a day turns over at midnight in Bengaluru', () => { assert.equal(dayOf(Date.UTC(2026, 11, 7, 18, 29)) + 1, dayOf(Date.UTC(2026, 11, 7, 18, 30))) })
test('quests open on the third day, stay put all week and pay once', () => {
  let g = play(fresh('me'), save(0, 'a'), save(1, 'b')); assert.equal(read(g, at(1)).quests.length, 0)
  g = play(g, save(2, 'c')); const q = read(g, at(2)).quests; assert.equal(q.length, 3); assert.equal(new Set(q.map((x) => QUESTS[x.id].group)).size, 3)
  g = play(g, ...Array.from({ length: 5 }, () => rec(3, { knownBy: 0, area: 'Hebbal' })), ...[1, 2, 3].map((i) => ({ kind: 'comment' as const, ref: 'c' + i, on: 'q' + i, at: at(4), alone: false, text: NOTE[i] + ' indeed' })), rec(5, { ask: 'a1' }), visit(5), visit(6), save(5, 'd'), save(5, 'e'), { kind: 'list', ref: 'l', at: at(5), places: ['a', 'b', 'c'] })
  const end = read(g, at(6)); assert.deepEqual(end.quests.map((x) => x.id), q.map((x) => x.id)); assert.ok(end.quests.every((x) => x.done)); assert.equal(live(g.log).filter((e) => e.kind === 'quest').length, 3)
  assert.notDeepEqual(questsFor(g, weekOf(MON) + 1).map((x) => x.id), q.map((x) => x.id)); assert.equal(read(g, at(7)).quests.some((x) => x.done), false)
})
test('every quest can be finished and all of them come round', () => { const seen = new Set<string>(); for (let w = 0; w < 12; w++) questsFor(fresh('u' + (w % 3)), weekOf(MON) + w).forEach((q) => seen.add(q.id)); assert.equal(seen.size, Object.keys(QUESTS).length) })
test('badges count different places, areas and people', () => {
  let g = play(fresh('me'), ...AREAS.slice(0, 5).map((area, i) => rec(i, { area, cats: ['coffee'], knownBy: 0 }))); const b = (id: string) => read(g, at(9)).badges.find((x) => x.id === id)!
  assert.ok(b('first').at && b('scout').at && b('gem').at); assert.equal(b('coffee').n, 5); assert.equal(b('coffee').at, undefined)
  g = play(g, ...Array.from({ length: 20 }, (_, i) => ({ kind: 'followed' as const, ref: 'v' + i, at: at(6 + (i >> 3)), by: 'u' + i, self: false, rec: 'r1' }))); assert.ok(b('hero').at); assert.equal(read(g, at(9)).impact.visits, 20)
  const same = play(fresh('me'), ...Array.from({ length: 5 }, (_, i) => ({ kind: 'followed' as const, ref: 'w' + i, at: at(i), by: 'one', self: false, rec: 'r' + i }))); assert.equal(read(same, at(6)).impact.people, 1)
})
test('deleting takes XP, quests and badges back; undo returns them; nothing is erased', () => {
  const a = rec(0); let g = play(fresh('me'), a); const size = g.log.length
  g = takeBack(g, a.ref, at(0, 11)); assert.equal(xp(g), 0); assert.equal(read(g, at(0)).badges[0].at, undefined); assert.ok(g.log.length > size); assert.deepEqual(audit(g.log), [])
  g = putBack(g, a.ref, at(0, 12)); assert.equal(xp(g), 20); assert.ok(read(g, at(0)).badges[0].at); assert.deepEqual(audit(g.log), [])
  for (let i = 0; i < 4; i++) { const r = rec(0, { place: 'loop' }); g = play(g, r); g = takeBack(g, r.ref, at(0, 13 + i)) } assert.equal(xp(g), 20, 'post and delete gains nothing')
})
test('history replays to the same total, and tampering shows', () => {
  const as = [rec(0), save(0, 'q'), visit(1), rec(2), good('r', 'z', 2)]; const a = play(fresh('me'), ...as), b = play(fresh('me'), ...as); assert.deepEqual(a.log, b.log)
  const cheat = a.log.map((e, i) => (i ? e : { ...e, xp: 5000 })); assert.ok(audit(cheat).length); assert.ok(audit([...a.log, { ...a.log[0], id: 'e' + a.log.length }]).length)
})
test('things appear one step at a time and never vanish', () => {
  let g = fresh('me'); assert.equal(read(g, at(0)).stage, 0); const a = save(0, 'a'); g = play(g, a); assert.equal(read(g, at(0)).stage, 1); g = play(g, save(0, 'b'), save(0, 'c')); assert.equal(read(g, at(0)).stage, 2)
  g = play(g, save(1, 'd')); assert.equal(read(g, at(1)).stage, 3); g = play(g, save(2, 'e')); assert.equal(read(g, at(2)).stage, 4); g = play(g, save(4, 'f'), save(5, 'g')); assert.equal(read(g, at(5)).stage, 5); assert.equal(read(takeBack(g, a.ref, at(5)), at(5)).stage, 5)
})
test('looking at what something would earn changes nothing', () => { const g = play(fresh('me'), rec(0)), copy = structuredClone(g); judge(g.log, rec(1)); assert.deepEqual(g, copy) })
