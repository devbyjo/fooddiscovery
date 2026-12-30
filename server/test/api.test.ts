/* Runs against a real, throwaway Postgres, signing in through real emails. */
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID as uuid } from 'node:crypto'
import { build } from '../setup.ts'
import { inDb } from '../google.ts'
import { Refused, service } from '../service.ts'
import { start } from './world.ts'

const SITE = 'http://tindi.test'
let clock = Date.UTC(2026, 11, 7, 6),
  w: Awaited<ReturnType<typeof start>>
const TEXTS = [
  'Order the crisp masala dosa and sit upstairs',
  'Filter coffee here tastes strong and never sweet',
  'Quiet corner tables with plug points near windows',
  'Their mutton biryani finishes before two on Sundays',
  'Ghee podi idli arrives soft, steaming and generous',
  'Share the thin crust pizza, skip dessert entirely',
]
const P = [
    'mtr',
    'vb',
    'ctr',
    'brahmins',
    'veena',
    'taaza',
    'truffles',
    'toit',
    'dyu',
    'araku',
    'matteo',
    'corner',
    'brik',
    'koshys',
  ],
  cookies = new Map<string, string>()
const raw = (who: string | undefined, method: string, path: string, body?: BodyInit, h: Record<string, string> = {}) =>
  w.handle(
    new Request(SITE + '/api' + path, {
      method,
      body,
      headers: {
        origin: SITE,
        'x-forwarded-for': who ?? 'nobody',
        ...(who ? { cookie: cookies.get(who) ?? '' } : {}),
        ...h,
      },
    }),
  )
const call = async (
  who: string | undefined,
  method: string,
  path: string,
  body?: unknown,
  h?: Record<string, string>,
) => {
  const r = await raw(who, method, path, body === undefined ? undefined : JSON.stringify(body), h)
  return { ...((await r.json()) as Record<string, any>), status: r.status } as Record<string, any>
}
const enter = async (who: string, token: string) => {
  const r = await raw(who, 'POST', '/enter', JSON.stringify({ token }))
  const c = r.headers.get('set-cookie')
  if (c) cookies.set(who, c.split(';')[0])
  return r
}
const profile = (name: string, x = {}) => ({
  name,
  taste: 'Dosa, crisp',
  areas: ['Jayanagar'],
  look: { id: 'bao', mood: 'sleepy' },
  eats: { likes: ['dosa'], with: [], heat: 2 },
  ...x,
})
const join = async (who: string, age = 90) => {
  const was = clock
  clock -= age * 864e5
  const mail = who + '@x.test'
  assert.equal((await call(who, 'POST', '/sign-in', { email: mail, profile: profile(who) })).status, 200)
  assert.equal((await enter(who, w.link(mail)!)).status, 200)
  clock = was
  await w.db.q("update sessions set expires_at = now() + interval '5 years'")
}
const you = async (who: string) => (await call(who, 'GET', '/world')).you,
  xp = async (who: string) => {
    const g = (await you(who)).game
    return g.log.reduce((n: number, e: { xp: number }) => n + e.xp, 0) as number
  }
const id = async (who: string) =>
  (await w.db.q<{ person: string }>('select person from accounts where email = $1', [who + '@x.test']))[0].person
const rec = (place: string, i = 0, x = {}) => ({ id: uuid(), place, text: TEXTS[i], been: true, ...x })
const jpeg = (n: number) =>
  new Uint8Array([0xff, 0xd8, 0xff, 0xe0, ...Array.from({ length: 200 }, (_, i) => (i * n) % 251)])
const photo = async (who: string, n: number) =>
  ((await (await raw(who, 'POST', '/photos', jpeg(n))).json()) as { id: string }).id

before(async () => {
  w = await start(SITE, { pg: 54329, mail: 54330 }, () => clock)
  for (const p of ['asha', 'bala', 'chitra', 'dev', 'eli', 'race', 'ring1', 'ring2', 'admin', 'fay', 'gita'])
    await join(p)
  await join('newbie', 0)
})
after(() => w.stop())

test('a link signs you in once, and only while it is fresh', async () => {
  await call('zed', 'POST', '/sign-in', { email: '  Zed@X.test ', profile: profile('Zed') })
  const t = w.link('zed@x.test')!
  assert.ok(t.length > 40)
  assert.equal(
    (await w.db.q('select 1 from sign_in_links where token_sha256 = $1', [t])).length,
    0,
    'the link itself is never stored',
  )
  const r = await enter('zed', t)
  assert.equal(r.status, 200)
  assert.match(r.headers.get('set-cookie')!, /HttpOnly; SameSite=Lax/)
  assert.equal((await enter('thief', t)).status, 410)
  assert.equal((await you('zed')).me.name, 'Zed')
  await call('zed', 'POST', '/sign-in', { email: 'zed@x.test', profile: profile('Someone else') })
  clock += 21 * 60e3
  assert.equal((await enter('zed2', w.link('zed@x.test')!)).status, 410, 'too late')
  await call('zed', 'POST', '/sign-in', { email: 'zed@x.test', profile: profile('Someone else') })
  await enter('zed2', w.link('zed@x.test')!)
  assert.equal((await you('zed2')).me.name, 'Zed', 'signing in again never overwrites a profile')
  await call('zed', 'POST', '/sign-out')
  assert.equal(await you('zed'), undefined)
  assert.ok(await you('zed2'), 'other devices stay signed in')
})
test('links cannot be used to flood an inbox, and secure sites get a locked cookie', async () => {
  const codes = []
  for (let i = 0; i < 5; i++)
    codes.push((await call('flood' + i, 'POST', '/sign-in', { email: 'target@x.test' })).status)
  assert.deepEqual(codes, [200, 200, 200, 429, 429])
  assert.equal((await call('a', 'POST', '/sign-in', { email: 'nope' })).status, 400)
  assert.equal((await call('a', 'POST', '/sign-in', { email: 'a@x.test\nBcc: b@x.test' })).status, 400)
  const tls = build(w.db, async () => {}, 'https://tindi.test')
  const r = await tls(
    new Request('https://tindi.test/api/sign-out', { method: 'POST', headers: { origin: 'https://tindi.test' } }),
  )
  assert.match(r.headers.get('set-cookie')!, /^__Host-tindi=.*Secure/)
  const broken = build(
    w.db,
    async () => {
      throw new Error('down')
    },
    SITE,
  )
  const b = await broken(
    new Request(SITE + '/api/sign-in', { method: 'POST', headers: { origin: SITE }, body: '{"email":"q@x.test"}' }),
  )
  assert.equal(b.status, 502)
})
test('nobody acts without signing in, from another site, or with their own numbers', async () => {
  assert.equal((await call(undefined, 'POST', '/recs', rec('mtr'))).status, 401)
  assert.equal((await call('asha', 'POST', '/recs', rec('mtr'), { origin: 'https://evil.test' })).error, 'wrong_site')
  assert.equal((await call('asha', 'POST', '/recs', { ...rec('mtr'), xp: 5000 })).error, 'unexpected_xp')
  assert.equal((await call('asha', 'POST', '/recs', rec('nowhere'))).status, 404)
  assert.equal(
    (await call('asha', 'PUT', '/me', profile('A', { look: { shape: 'dragon', color: 'lime', mood: 'happy' } })))
      .status,
    400,
  )
  assert.equal(await xp('asha'), 0)
})
test('a recommendation counts once, however often it is sent', async () => {
  const r = rec('mtr')
  assert.equal((await call('asha', 'POST', '/recs', r)).counts, true)
  assert.equal((await call('asha', 'POST', '/recs', r)).counts, false)
  assert.equal((await call('asha', 'POST', '/recs', rec('mtr', 1))).why, 'repeat')
  assert.equal(await xp('asha'), 20)
})
test('twenty taps at the same moment still count once', async () => {
  const same = rec('taaza'),
    out = await Promise.all([
      ...Array.from({ length: 10 }, () => call('race', 'POST', '/recs', same)),
      ...Array.from({ length: 10 }, (_, i) => call('race', 'POST', '/recs', rec('taaza', i % 6))),
    ])
  assert.ok(out.every((x) => x.status === 201))
  assert.equal(out.filter((x) => x.counts).length, 1)
  assert.equal(await xp('race'), 20)
})
test('helpful votes count for the writer once, never yourself, and come back off', async () => {
  const r = rec('vb', 1)
  await call('bala', 'POST', '/recs', r)
  const was = await xp('bala')
  assert.equal((await call('bala', 'PUT', `/recs/${r.id}/good-call`)).error, 'own_tip')
  await assert.rejects(
    w.db.q('insert into endorsements (rec, person) values ($1,$2)', [r.id, await id('bala')]),
    /own_tip/,
  )
  await Promise.all(Array.from({ length: 8 }, () => call('chitra', 'PUT', `/recs/${r.id}/good-call`)))
  assert.equal(await xp('bala'), was + 5)
  await call('newbie', 'PUT', `/recs/${r.id}/good-call`)
  assert.equal(await xp('bala'), was + 5, 'an account from today adds nothing')
  await call('chitra', 'DELETE', `/recs/${r.id}/good-call`)
  assert.equal(await xp('bala'), was)
  await call('chitra', 'PUT', `/recs/${r.id}/good-call`)
  assert.equal(await xp('bala'), was + 5)
  const seen = await call('chitra', 'GET', '/world')
  assert.equal(seen.recs.find((x: any) => x.id === r.id).up, 1, 'counts leave you out; the app adds you')
  assert.ok(seen.you.up.includes(r.id))
  assert.ok((await you('bala')).notices.some((n: any) => n.type === 'agree' && n.quote === 'Vidyarthi Bhavan'))
})
test('two people trading votes stop counting', async () => {
  const mine: string[] = [],
    theirs: string[] = []
  for (let i = 0; i < 4; i++) {
    const a = rec(P[2 + i], i),
      b = rec(P[6 + i], i)
    mine.push(a.id)
    theirs.push(b.id)
    await call('ring1', 'POST', '/recs', a)
    await call('ring2', 'POST', '/recs', b)
  }
  for (const x of theirs) await call('ring1', 'PUT', `/recs/${x}/good-call`)
  const [one, two] = [await xp('ring1'), await xp('ring2')]
  assert.equal(two, 80 + 15)
  for (const x of mine) await call('ring2', 'PUT', `/recs/${x}/good-call`)
  assert.equal(await xp('ring1'), one)
})
test('photos are checked, belong to whoever took them, and count once in the whole city', async () => {
  assert.equal((await raw('dev', 'POST', '/photos', '<svg onload=alert(1)>')).status, 415)
  const mine = await photo('dev', 3),
    again = await photo('eli', 3)
  const r = await raw(undefined, 'GET', '/photos/' + mine)
  assert.equal(r.headers.get('content-type'), 'image/jpeg')
  assert.equal((await r.arrayBuffer()).byteLength, 204)
  assert.equal(
    (await call('eli', 'POST', '/visits', { id: uuid(), place: 'dyu', verdict: 'loved', photo: mine })).status,
    404,
  )
  assert.equal(
    (await call('dev', 'POST', '/visits', { id: uuid(), place: 'dyu', verdict: 'loved', photo: mine })).counts,
    false,
    'someone else has posted the same picture',
  )
  assert.equal(
    (
      await call('eli', 'POST', '/visits', {
        id: uuid(),
        place: 'araku',
        verdict: 'fine',
        photo: await photo('eli', 7),
      })
    ).counts,
    true,
  )
  assert.ok(again)
})
test('going on a tip reaches its writer, counted once per person, and goes if the visit does', async () => {
  const r = rec('ctr', 2)
  await call('dev', 'POST', '/recs', r)
  const v = { id: uuid(), place: 'ctr', verdict: 'loved', text: 'Went and loved it', tip: r.id },
    out = await call('eli', 'POST', '/visits', v)
  assert.equal(out.counts, true)
  const n = async () => (await you('dev')).game.log.filter((e: any) => e.kind === 'followed').length
  assert.equal(await n(), 1)
  clock += 864e5
  await call('eli', 'POST', '/visits', { ...v, id: uuid() })
  assert.equal(await n(), 1)
  assert.ok((await you('dev')).notices.some((x: any) => x.type === 'visit'))
  await call('eli', 'DELETE', '/visits/' + v.id)
  assert.equal(
    (await w.db.q("select 1 from xp_claims where person = $1 and key like 'followed:%'", [await id('dev')])).length,
    0,
  )
})
test('deleting takes back what it counted for, undo restores it, and only its writer or an admin can', async () => {
  const r = rec('koshys', 3),
    was = await xp('eli')
  await call('eli', 'POST', '/recs', r)
  assert.equal((await call('dev', 'DELETE', '/recs/' + r.id)).status, 404)
  assert.ok((await call('eli', 'DELETE', '/recs/' + r.id)).lost > 0)
  assert.equal(await xp('eli'), was)
  await call('eli', 'POST', `/recs/${r.id}/restore`)
  assert.equal(await xp('eli'), was + 20)
  await call('admin', 'DELETE', '/recs/' + r.id)
  assert.equal(await xp('eli'), was)
  assert.equal(
    (await call('asha', 'GET', '/world')).recs.some((x: any) => x.id === r.id),
    false,
  )
})
test('three reports hide a post until an admin decides', async () => {
  const a = { id: uuid(), title: 'Where should I eat tonight in town?' }
  await call('ring1', 'POST', '/asks', a)
  const there = async () => (await call(undefined, 'GET', '/world')).asks.some((x: any) => x.id === a.id)
  assert.ok(await there())
  for (const p of ['asha', 'asha', 'bala'])
    await call(p, 'POST', '/reports', { kind: 'asks', ref: a.id, reason: 'spam' })
  assert.ok(await there())
  await call('dev', 'POST', '/reports', { kind: 'asks', ref: a.id, reason: 'unkind' })
  assert.equal(await there(), false)
  assert.equal((await you('asha')).reports.length, 0)
  assert.equal((await you('admin')).reports[0].n, 3)
  assert.equal((await call('asha', 'POST', `/reports/${a.id}/keep`)).status, 404)
  await call('admin', 'POST', `/reports/${a.id}/keep`)
  assert.ok(await there())
})
test('saves, collections, conversations, follows, places and swaps', async () => {
  const s = { kind: 'place', ref: 'mtr' }
  assert.equal((await call('chitra', 'POST', '/saves', s)).counts, true)
  assert.equal((await call('chitra', 'POST', '/saves', s)).counts, false)
  await call('chitra', 'DELETE', '/saves/place/mtr')
  assert.equal((await call('chitra', 'POST', '/saves', s)).counts, false)
  assert.equal((await call('chitra', 'POST', '/saves', { kind: 'place', ref: 'brik' })).counts, false)
  const items = (...ps: string[]) => ps.map((place) => ({ place, note: '' })),
    l = { id: uuid(), title: 'Mornings', items: items('mtr', 'vb') }
  assert.equal((await call('chitra', 'POST', '/lists', l)).why, 'short')
  assert.equal((await call('chitra', 'POST', '/lists', { ...l, items: items('mtr', 'vb', 'ctr') })).counts, true)
  assert.equal(
    (await call('chitra', 'POST', '/lists', { ...l, items: items('mtr', 'vb', 'ctr', 'brik') })).counts,
    false,
  )
  assert.equal((await call('dev', 'POST', '/lists', l)).status, 403)
  const c = { id: uuid(), about: l.id, text: 'The second one closes early on Mondays, worth calling ahead' }
  assert.equal((await call('dev', 'POST', '/comments', c)).counts, true)
  await call('chitra', 'POST', '/comments', { id: uuid(), about: l.id, parent: c.id, text: 'Good to know' })
  assert.equal(
    (await call(undefined, 'GET', '/world')).comments.find((x: any) => x.parent === c.id).text,
    'Good to know',
  )
  assert.equal((await call('chitra', 'POST', '/comments', { id: uuid(), about: uuid(), text: 'x' })).status, 404)
  await call('asha', 'PUT', `/people/${await id('chitra')}/follow`)
  assert.equal((await you('chitra')).followers, 1)
  assert.equal((await you('asha')).following.length, 1)
  await call('asha', 'DELETE', `/people/${await id('chitra')}/follow`)
  assert.equal((await you('chitra')).followers, 0)
  const p = { id: 'p-' + uuid(), name: 'Udupi Corner', area: 'Jayanagar', cat: 'breakfast' }
  assert.equal((await call('asha', 'POST', '/places', p)).status, 201)
  assert.equal((await call('asha', 'POST', '/recs', rec(p.id, 4))).counts, true)
  assert.equal((await call('chitra', 'PUT', '/swap', { group: 1 })).status, 200)
  assert.deepEqual((await you('chitra')).game.skips, [0, 1, 0])
  assert.equal((await call('chitra', 'PUT', '/swap', { group: 7 })).status, 400)
})
test('helpful comments count for their writer, once a person, and come back off', async () => {
  const r = rec('brik', 5)
  await call('gita', 'POST', '/recs', r)
  const c = { id: uuid(), about: r.id, text: 'Sit by the oven and order the marinara first' }
  await call('fay', 'POST', '/comments', c)
  const n = async () => (await you('fay')).game.log.filter((e: any) => e.kind === 'thanked').length,
    live = async () =>
      (await w.db.q("select 1 from xp_claims where person = $1 and key like 'thanked:%'", [await id('fay')])).length
  assert.equal((await call('fay', 'PUT', `/comments/${c.id}/thanks`)).error, 'own_comment')
  await assert.rejects(
    w.db.q('insert into comment_thanks (comment, person) values ($1,$2)', [c.id, await id('fay')]),
    /own_comment/,
  )
  await Promise.all(Array.from({ length: 6 }, () => call('gita', 'PUT', `/comments/${c.id}/thanks`)))
  assert.equal(await n(), 1)
  assert.equal(await live(), 1)
  const seen = await call('gita', 'GET', '/world')
  assert.ok(seen.you.thanked.includes(c.id))
  assert.equal(seen.comments.find((x: any) => x.id === c.id).thanks, 0, 'counts leave you out; the app adds you')
  assert.equal((await call('bala', 'GET', '/world')).comments.find((x: any) => x.id === c.id).thanks, 1)
  assert.ok(
    (await you('fay')).notices.some((x: any) => x.line === 'found your comment helpful' && x.to === 'rec-' + r.id),
  )
  await call('gita', 'DELETE', `/comments/${c.id}/thanks`)
  assert.equal(await live(), 0)
})
test('eating through a collection finishes its trail, moves your level and fills your passport', async () => {
  const items = ['dyu', 'matteo', 'corner'].map((place) => ({ place, note: '' })),
    l = { id: uuid(), title: 'Slow Sunday', items }
  await call('gita', 'POST', '/lists', l)
  const go = (place: string, text: string) =>
    call('fay', 'POST', '/visits', { id: uuid(), place, verdict: 'loved', text })
  const first = await go('dyu', 'Cold brew under the mango tree')
  assert.ok(first.moments.some((m: any) => m.id === 'first'))
  assert.ok(first.moved)
  await call('fay', 'POST', '/recs', rec('matteo', 2))
  const v = { id: uuid(), place: 'corner', verdict: 'loved', text: 'Death by chocolate, one spoon each' },
    last = await call('fay', 'POST', '/visits', v)
  assert.ok(last.moments.some((m: any) => m.id === 'trail'))
  assert.ok(last.moments.some((m: any) => m.kind === 'level' && m.level === 2))
  const seen = async () => (await call('gita', 'GET', '/world')).people.find((p: any) => p.name === 'fay')
  assert.equal((await seen()).level, 2)
  const open = await call(undefined, 'GET', `/people/${await id('fay')}/progress`)
  assert.equal(open.level, 2)
  assert.ok(open.stamps.some((x: any) => x.id === 'trail'))
  await call('fay', 'DELETE', '/visits/' + v.id)
  assert.equal((await seen()).level, 1)
  assert.equal(
    (await call(undefined, 'GET', `/people/${await id('fay')}/progress`)).stamps.some((x: any) => x.id === 'trail'),
    false,
  )
  await call('fay', 'POST', `/visits/${v.id}/restore`)
  assert.equal((await seen()).level, 2)
})
test('similar taste is worked out here, and never says what anyone likes', async () => {
  const likes = (...l: string[]) => ({ eats: { likes: l, with: [] } })
  await call('fay', 'PUT', '/me', profile('fay', likes('dosa', 'latte', 'beer')))
  await call('gita', 'PUT', '/me', profile('gita', likes('latte', 'beer')))
  await call('dev', 'PUT', '/me', profile('dev', likes('dosa', 'chaat')))
  const seen = await call('fay', 'GET', '/world'),
    near = (n: string) => seen.people.find((p: any) => p.name === n)
  assert.equal(near('gita').near, true)
  assert.equal(near('dev').near, false)
  assert.equal('eats' in near('gita'), false)
  assert.equal(
    (await call(undefined, 'GET', '/world')).people.some((p: any) => p.near),
    false,
  )
  await call('fay', 'POST', '/saves', { kind: 'place', ref: 'brik' })
  assert.equal((await you('fay')).game.log.findLast((x: any) => x.kind === 'save').near, true)
})
test('nothing private leaves the server', async () => {
  for (const t of [
    await (await raw(undefined, 'GET', '/world')).text(),
    await (await raw('bala', 'GET', '/world')).text(),
  ])
    assert.equal(/@x\.test/.test(t.replace('bala@x.test', '')), false)
  const open = await call(undefined, 'GET', `/people/${await id('bala')}/progress`)
  assert.deepEqual(Object.keys(open).sort(), ['level', 'stamps', 'status'])
  const seen = await call(undefined, 'GET', '/world')
  assert.equal(seen.you, undefined)
  assert.equal(seen.people[0].eats, undefined)
})
test('the database refuses to rewrite history or pay a key twice, and every total adds up', async () => {
  await assert.rejects(w.db.q('update xp_events set xp = 30'), /only grows/)
  await assert.rejects(
    w.db.q("insert into xp_claims (person, key, n) values ($1, 'rec:mtr', 0)", [await id('asha')]),
    /duplicate key/,
  )
  for (const p of ['asha', 'bala', 'chitra', 'dev', 'eli', 'ring1', 'ring2', 'race', 'fay', 'gita'])
    assert.deepEqual(await service(w.db, () => clock).audit(await id(p)), [])
})
test('leaving takes everything of yours with you', async () => {
  const me = await id('ring2')
  await call('ring2', 'DELETE', '/me')
  assert.equal(await you('ring2'), undefined)
  for (const t of ['recs:author', 'accounts:person', 'xp_events:person', 'sessions:person', 'endorsements:person']) {
    const [a, b] = t.split(':')
    assert.equal((await w.db.q(`select 1 from ${a} where ${b} = $1`, [me])).length, 0)
  }
  assert.ok((await xp('ring1')) >= 80)
})
test('hammering the API gets a polite no', async () => {
  const slow = build(
      w.db,
      async () => {},
      SITE,
      [],
      () => clock,
      5,
    ),
    codes = []
  await w.db.q('delete from taps')
  for (let i = 0; i < 7; i++)
    codes.push(
      (
        await slow(
          new Request(SITE + '/api/saves', {
            method: 'POST',
            headers: { origin: SITE, cookie: cookies.get('asha')! },
            body: '{"kind":"place","ref":"toit"}',
          }),
        )
      ).status,
    )
  assert.deepEqual(codes.slice(-2), [429, 429])
})
test("Google's photos: open to everyone, with the monthly brake kept in the database", async () => {
  const keep = inDb(w.db)
  assert.equal(await keep.id('mtr'), undefined)
  await keep.keep('mtr', 'g1')
  assert.equal(await keep.id('mtr'), 'g1')
  await keep.keep('mtr')
  assert.equal(await keep.id('mtr'), undefined)
  await keep.keep('mtr', 'g1')
  const went = await Promise.all(Array.from({ length: 12 }, () => keep.count('2026-12', 5)))
  assert.equal(went.filter(Boolean).length, 5, 'never one over, even all at once')
  assert.equal(await keep.count('2027-01', 0), false)
  assert.equal(await keep.count('2027-01', 5), true)
  assert.equal((await keep.find('mtr'))?.name, 'MTR')
  assert.equal(await keep.find('nope'), undefined)
  assert.deepEqual(await call(undefined, 'GET', '/google'), { on: false, status: 200 })
  const on = build(
    w.db,
    async () => {},
    SITE,
    [],
    undefined,
    undefined,
    async (p) => {
      if (p !== 'vb') throw new Refused(404, 'no_photos')
      return { total: 1, url: 'https://x.test/a.jpg', w: 1, h: 1, by: [] }
    },
  )
  assert.equal((await on(new Request(SITE + '/api/google/vb/0'))).status, 200)
  assert.equal((await on(new Request(SITE + '/api/google/mtr/0'))).status, 404)
})
