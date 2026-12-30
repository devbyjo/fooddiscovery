import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  audit,
  dayOf,
  fresh,
  judge,
  putBack,
  read,
  record,
  startOf,
  takeBack,
  swap,
  total,
  type Action,
  type Game,
} from '../src/game/engine.ts'
import { CHALLENGES, LEVELS } from '../src/game/rules.ts'

const MON = dayOf(Date.UTC(2026, 11, 7, 6)),
  at = (day: number, hour = 10) => startOf(MON + day) + hour * 36e5
const AREAS = ['Indiranagar', 'Koramangala', 'Jayanagar', 'HSR Layout', 'Malleshwaram', 'Basavanagudi']
let n = 0
const NOTE = [
  'Order the crisp masala dosa and sit upstairs',
  'Filter coffee here tastes strong and never sweet',
  'Quiet corner tables with plug points near windows',
  'Their mutton biryani finishes before two on Sundays',
  'Ghee podi idli arrives soft, steaming and generous',
  'Share the thin crust pizza, skip dessert entirely',
  'Weekday mornings mean short queues and fresh vada',
  'Garden seats stay cool even during April afternoons',
]
const rec = (day: number, x: Partial<Extract<Action, { kind: 'rec' }>> = {}): Action => {
  n++
  return {
    kind: 'rec',
    ref: 'r' + n,
    at: at(day),
    place: 'p' + n,
    area: AREAS[0],
    cats: ['breakfast'],
    text: NOTE[n % 8] + ' number' + n + ' item' + n * 7 + ' extra' + n * 3,
    been: true,
    sourced: false,
    knownBy: 5,
    ...x,
  }
}
const save = (day: number, place: string): Action => ({
  kind: 'save',
  ref: place,
  at: at(day),
  place,
  area: AREAS[0],
  cats: [],
  tip: true,
  near: false,
})
const visit = (day: number, x = {}): Action => {
  n++
  return {
    kind: 'visit',
    ref: 'v' + n,
    at: at(day),
    place: 'p' + n,
    area: AREAS[0],
    cats: [],
    knownBy: 5,
    tip: false,
    text: 'Loved the food here',
    photo: 'ph' + n,
    ...x,
  }
}
const good = (ref: string, by: string, day: number, x = {}): Action => ({
  kind: 'endorsed',
  ref,
  at: at(day),
  by,
  self: false,
  accountDays: 40,
  traded: 0,
  ...x,
})
const play = (g: Game, ...as: Action[]) =>
  as.reduce((s, a) => {
    const r = record(s, a).game
    assert.deepEqual(audit(r.log), [])
    return r
  }, g)
const xp = (g: Game) => total(g.log)

test('each action earns what the brief says', () => {
  const g = fresh('me')
  assert.equal(record(g, rec(0)).xp, 20)
  assert.equal(record(g, { kind: 'list', ref: 'l', at: at(0), places: ['a', 'b', 'c'] }).xp, 35)
  assert.equal(record(g, visit(0)).xp, 20)
  assert.equal(record(g, save(0, 'x')).xp, 2)
  assert.equal(
    record(g, {
      kind: 'comment',
      ref: 'c',
      on: 'a1',
      at: at(0),
      alone: false,
      text: 'We went last Sunday and the wait was twenty minutes',
    }).xp,
    5,
  )
  assert.equal(record(g, good('r', 'nik', 0)).xp, 5)
  const known = play(g, rec(0, { place: 'z' }))
  assert.equal(record(known, rec(0, { place: 'z', ask: 'a1' })).xp, 15)
  assert.equal(record(g, rec(0, { ask: 'a1' })).xp, 20, 'a first word on a place earns the same inside an answer')
})
test('the same thing never pays twice', () => {
  let g = play(fresh('me'), rec(0, { place: 'z' }))
  assert.equal(record(g, rec(1, { place: 'z' })).why, 'repeat')
  assert.equal(record(g, rec(1, { place: 'z' })).xp, 0)
  g = play(g, save(0, 'x'))
  const size = g.log.length
  g = play(g, save(0, 'x'), save(1, 'x'))
  assert.equal(g.log.length, size)
  g = play(g, good('r1', 'nik', 1))
  const was = xp(g)
  g = play(g, good('r1', 'nik', 1), good('r1', 'nik', 2))
  assert.equal(xp(g), was)
  g = play(g, visit(1, { place: 'v', photo: 'same' }))
  assert.equal(record(g, visit(5, { place: 'v' })).why, 'repeat')
  assert.equal(record(g, visit(5, { photo: 'same' })).why, 'copy')
  assert.equal(record(g, visit(40, { place: 'v' })).xp, 20)
})
test('thin, copied and unsourced posts earn nothing', () => {
  const g = play(fresh('me'), rec(0, { text: 'Order the podi idli and sit outside before nine' }))
  assert.equal(record(g, rec(0, { text: 'good good good good good good' })).why, 'thin')
  assert.equal(record(g, rec(0, { text: 'Order the podi idli and sit outside before nine!!' })).why, 'copy')
  assert.equal(record(g, rec(0, { been: false })).why, 'source')
  assert.equal(record(g, rec(0, { been: false, sourced: true })).xp, 20)
  assert.equal(record(g, { kind: 'list', ref: 'l', at: at(0), places: ['a', 'b', 'b'] }).why, 'short')
  const l = play(g, { kind: 'list', ref: 'l', at: at(0), places: ['a', 'b', 'c'] })
  assert.equal(record(l, { kind: 'list', ref: 'm', at: at(1), places: ['c', 'b', 'a'] }).why, 'copy')
  assert.equal(
    record(g, { kind: 'comment', ref: 'c', on: 'x', at: at(0), alone: false, text: 'nice nice' }).why,
    'thin',
  )
})
test('self, traded, repeated and brand-new good calls are ignored', () => {
  const g = fresh('me')
  assert.equal(record(g, good('r', 'me', 0, { self: true })).xp, 0)
  assert.equal(record(g, good('r', 'a', 0, { accountDays: 0 })).why, 'newcomer')
  assert.equal(record(g, good('r', 'a', 0, { traded: 3 })).why, 'traded')
  const three = play(g, good('r1', 'a', 0), good('r2', 'a', 1), good('r3', 'a', 2))
  assert.equal(xp(three), 15)
  assert.equal(record(three, good('r4', 'a', 3)).why, 'pair')
  assert.equal(record(three, good('r4', 'b', 3)).xp, 5)
})
test('daily limits hold, per kind and overall', () => {
  let g = play(fresh('me'), ...Array.from({ length: 6 }, () => rec(0)))
  assert.equal(xp(g), 100)
  assert.equal(g.log.filter((e) => e.why === 'limit').length, 1)
  g = play(g, { kind: 'list', ref: 'l', at: at(0), places: ['a', 'b', 'c'] }, visit(0), visit(0))
  assert.equal(xp(g), 150)
  assert.equal(record(g, rec(1)).xp >= 20, true, 'the next day starts fresh')
})
test('history replays to the same total, and tampering shows', () => {
  const as = [rec(0), save(0, 'q'), visit(1), rec(2), good('r', 'z', 2)]
  const a = play(fresh('me'), ...as),
    b = play(fresh('me'), ...as)
  assert.deepEqual(a.log, b.log)
  const cheat = a.log.map((e, i) => (i ? e : { ...e, xp: 5000 }))
  assert.ok(audit(cheat).length)
  assert.ok(audit([...a.log, { ...a.log[0], id: 'e' + a.log.length }]).length)
})
test('looking at what something would earn changes nothing', () => {
  const g = play(fresh('me'), rec(0)),
    copy = structuredClone(g)
  judge(g.log, rec(1))
  assert.deepEqual(g, copy)
})
test('levels ask for different things, and repeating one never gets you there', () => {
  let g = play(fresh('me'), rec(0), visit(1), visit(2))
  assert.equal(read(g).name, 'Food Scout')
  assert.deepEqual(
    read(g).next!.needs.map((x) => x.id),
    ['finds', 'areas', 'gems'],
  )
  const same = play(
    fresh('me'),
    ...Array.from({ length: 40 }, (_, i) => save(i, 's' + i)),
    ...Array.from({ length: 9 }, (_, i) => rec(i * 2, { been: false, sourced: true })),
  )
  assert.equal(read(same).level, 1, 'saving and hearsay are not finds')
  const r = record(
    play(g, visit(3), visit(3), visit(4, { area: AREAS[1], knownBy: 1 }), visit(5, { area: AREAS[1] })),
    visit(6, { area: AREAS[2], knownBy: 1 }),
  )
  assert.ok(r.moments.some((m) => m.kind === 'level' && m.level === 3))
  assert.equal(read(r.game).name, 'Hidden Gem Hunter')
  assert.equal(LEVELS.length, 5)
})
test('stamps count different places, and say how close you are', () => {
  let g = fresh('me')
  const s = (id: string) => read(g).stamps.find((x) => x.id === id)!
  const r = record(g, visit(0, { place: 'a', cats: ['coffee'] }))
  assert.ok(r.moments.some((m) => m.kind === 'stamp' && m.id === 'first'))
  assert.deepEqual([r.moved!.n, r.moved!.goal], [1, 2])
  g = r.game
  assert.equal(s('indiranagar').n, 1)
  g = play(g, visit(40, { place: 'a', cats: ['coffee'] }))
  assert.equal(s('indiranagar').at, undefined, 'the same place twice is one find')
  assert.equal(read(g).nearest!.n, 1)
  g = play(g, visit(41, { cats: ['cafes'] }))
  assert.ok(s('indiranagar').at && s('coffee').at)
  assert.equal(s('gem').at, undefined)
  g = play(g, visit(42, { knownBy: 2 }))
  assert.ok(s('gem').at)
  g = play(g, ...[0, 1, 2].map((i) => visit(43 + i, { knownBy: 8 + i })))
  assert.ok(s('fave').at)
})
test('ten people finding you helpful is ten people, not ten taps', () => {
  let g = play(fresh('me'), ...Array.from({ length: 9 }, (_, i) => good('r' + i, 'u' + (i % 3), i)))
  assert.equal(read(g).stamps.find((x) => x.id === 'taste')!.n, 3)
  assert.equal(read(g).impact.people, 3)
  g = play(
    g,
    ...Array.from({ length: 5 }, (_, i) => ({
      kind: 'thanked' as const,
      ref: 'c1',
      at: at(i),
      by: 'w' + i,
      self: false,
      accountDays: 9,
      traded: 0,
    })),
  )
  assert.ok(read(g).stamps.find((x) => x.id === 'company')!.at)
  assert.equal(
    record(g, { kind: 'thanked', ref: 'c1', at: at(9), by: 'me', self: true, accountDays: 9, traded: 0 }).why,
    'self',
  )
})
test('a trail counts once, and only when it is not your own', () => {
  const t = (own: boolean): Action => ({ kind: 'trail', ref: 'l1', at: at(1), places: ['a', 'b', 'c'], own })
  let g = play(fresh('me'), visit(0, { place: 'a' }), visit(0, { place: 'b' }), visit(1, { place: 'c', ref: 'last' }))
  assert.equal(record(g, t(true)).why, 'self')
  g = play(g, t(false))
  assert.ok(read(g).stamps.find((x) => x.id === 'trail')!.at)
  assert.equal(record(g, t(false)).why, 'repeat')
  g = takeBack(g, 'last', at(2))
  assert.equal(read(g).stamps.find((x) => x.id === 'trail')!.at, undefined)
  assert.deepEqual(audit(g.log), [])
})
test('challenges wait as long as it takes, then the next one steps in', () => {
  let g = fresh('u1')
  const first = read(g).challenges
  assert.equal(new Set(first.map((c) => CHALLENGES[c.id].group)).size, 3)
  assert.deepEqual(
    read(play(g, save(0, 'a'))).challenges.map((c) => c.id),
    first.map((c) => c.id),
  )
  const doIt = (d: number): Action[] => [
    visit(d, {
      cats: ['cafes', ['bakery', 'meals', 'street', 'dessert'][d % 4]],
      area: AREAS[d % 6],
      knownBy: 1,
      tip: true,
    }),
    rec(d, { ask: 'q' + d, area: AREAS[(d + 1) % 6], cats: [['pubs', 'breakfast', 'western'][d % 3]] }),
    { ...save(d, 'n' + d), near: true } as Action,
    { kind: 'list', ref: 'l' + d, at: at(d), places: ['x' + d, 'y' + d, 'z' + d] },
    { kind: 'trail', ref: 't' + d, at: at(d), places: ['a', 'b', 'c'], own: false },
  ]
  const seen = new Set<string>()
  for (let u = 0; u < 9; u++) {
    g = fresh('u' + u)
    for (let d = 0; d < 30; d++)
      for (const x of doIt(d)) {
        g = play(g, x)
        read(g).challenges.forEach((c) => {
          seen.add(c.id)
          assert.ok(c.n < c.goal)
        })
      }
  }
  assert.deepEqual(
    Object.keys(CHALLENGES).filter((c) => !seen.has(c)),
    [],
    'every challenge comes round and can be finished',
  )
  assert.ok(read(g).stamps.find((x) => x.id === 'spree')!.at)
})
test('a challenge can be swapped, and what you did still counts', () => {
  let g = play(fresh('u1'), visit(0, { cats: ['cafes'] }))
  const was = read(g).challenges[0].id
  g = swap(g, 0)
  assert.notEqual(read(g).challenges[0].id, was)
  assert.equal(read(g).challenges[1].id, read(play(fresh('u1'))).challenges[1].id)
  for (let i = 0; i < 8 && read(g).challenges[0].id !== 'cafes'; i++) g = swap(g, 0)
  assert.equal(read(g).challenges[0].n, 1)
})
test('deleting takes stamps and levels back; undo returns them; nothing is erased', () => {
  const a = visit(0)
  let g = play(fresh('me'), a)
  const size = g.log.length
  g = takeBack(g, a.ref, at(0, 11))
  assert.equal(xp(g), 0)
  assert.equal(read(g).got, 0)
  assert.ok(g.log.length > size)
  assert.deepEqual(audit(g.log), [])
  g = putBack(g, a.ref, at(0, 12))
  assert.equal(xp(g), 20)
  assert.equal(read(g).got, 1)
  assert.deepEqual(audit(g.log), [])
  for (let i = 0; i < 4; i++) {
    const r = rec(0, { place: 'loop' })
    g = play(g, r)
    g = takeBack(g, r.ref, at(0, 13 + i))
  }
  assert.equal(xp(g), 20, 'post and delete gains nothing')
  assert.equal(read(g).finds.length, 1)
})
