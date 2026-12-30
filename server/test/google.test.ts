/* Google itself is pretended here: the same addresses, headers and answers as its Places API documents. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { google, inMemory, photosOnly } from '../google.ts'

const KEY = 'secret-key',
  spot = { latitude: 12.9552, longitude: 77.5855 } // Lalbagh Road, by MTR's pin
const photo = (id: string, n: number) => ({
  name: `places/${id}/photos/ph${n}`,
  widthPx: 4000,
  heightPx: 3000,
  authorAttributions: [
    { displayName: 'A Diner', uri: '//maps.google.com/maps/contrib/1', photoUri: '//lh3.googleusercontent.com/a' },
  ],
  googleMapsUri: 'https://maps.google.com/photo' + n,
  flagContentUri: 'https://maps.google.com/flag' + n,
})
function pretend(o: { found?: object[]; gone?: string[]; status?: number; photos?: number } = {}) {
  const calls: { url: string; mask?: string; body?: any }[] = []
  const get = (async (u: string, i: RequestInit) => {
    const h = i.headers as Record<string, string>
    assert.equal(h['x-goog-api-key'], KEY)
    assert.ok(!u.includes(KEY), 'the key never goes in an address')
    calls.push({ url: u, mask: h['x-goog-fieldmask'], body: i.body && JSON.parse(i.body as string) })
    if (o.status) return new Response('{"error":{}}', { status: o.status })
    if (u.endsWith(':searchText'))
      return Response.json({
        places: o.found ?? [
          { id: 'far', displayName: { text: 'MTR 1924' }, location: { latitude: 13.2, longitude: 77.7 } },
          { id: 'other', displayName: { text: 'Lalbagh Snacks' }, location: spot },
          { id: 'right', displayName: { text: 'Mavalli Tiffin Rooms (MTR)' }, location: spot },
        ],
      })
    if (u.includes('/media?'))
      return Response.json({
        name: 'x',
        photoUri: 'https://lh3.googleusercontent.com/' + u.split('/photos/')[1].split('/')[0],
      })
    const id = u.split('/places/')[1]
    if (o.gone?.includes(id)) return new Response('{}', { status: 404 })
    return Response.json({ photos: Array.from({ length: o.photos ?? 3 }, (_, n) => photo(id, n)) })
  }) as unknown as typeof fetch
  return { get, calls }
}
const no = (p: Promise<unknown>, m: string) => assert.rejects(p, (e: Error) => e.message === m)

test('finds the right place, asks for one photo at a time, and passes on the credit', async () => {
  const g = pretend(),
    shot = google(KEY, inMemory(), { get: g.get }),
    a = await shot('mtr', 1)
  assert.deepEqual(a, {
    total: 3,
    url: 'https://lh3.googleusercontent.com/ph1',
    w: 4000,
    h: 3000,
    by: [
      { name: 'A Diner', url: 'https://maps.google.com/maps/contrib/1', face: 'https://lh3.googleusercontent.com/a' },
    ],
    page: 'https://maps.google.com/photo1',
    flag: 'https://maps.google.com/flag1',
  })
  assert.match(g.calls[0].body.textQuery, /^MTR, Lalbagh Road, Basavanagudi, Bengaluru$/)
  assert.ok(g.calls[1].url.endsWith('/places/right'))
  assert.equal(g.calls[1].mask, 'photos', 'only the free field')
  await shot('mtr', 2)
  assert.equal(g.calls.filter((c) => c.url.endsWith(':searchText')).length, 1, 'the search happens once')
  await no(shot('mtr', 7), 'no_photos')
  assert.equal(
    g.calls.filter((c) => c.url.includes('/media?')).length,
    2,
    'nothing is paid for a photo that is not there',
  )
})
test('would rather show nothing than the wrong place', async () => {
  const g = pretend({
      found: [
        { id: 'x', displayName: { text: 'Lalbagh Snacks' }, location: spot },
        { id: 'y', displayName: { text: 'MTR' }, location: { latitude: 13.2, longitude: 77.7 } },
      ],
    }),
    shot = google(KEY, inMemory(), { get: g.get })
  await no(shot('mtr', 0), 'no_photos')
  await no(shot('mtr', 0), 'no_photos')
  assert.equal(g.calls.length, 1, 'and does not keep asking')
  await no(shot('nowhere', 0), 'no_such_place')
})
test('stops for the month at the limit', async () => {
  const g = pretend()
  let t = Date.UTC(2026, 11, 30)
  const shot = google(KEY, inMemory(), { get: g.get, most: 2, now: () => t })
  await shot('mtr', 0)
  await shot('mtr', 1)
  await no(shot('mtr', 2), 'photos_over')
  assert.equal(g.calls.filter((c) => c.url.includes('/media?')).length, 2)
  t = Date.UTC(2027, 0, 1)
  await shot('mtr', 2)
})
test('looks a place up again when Google has moved it', async () => {
  const store = inMemory()
  await store.keep('mtr', 'old')
  const g = pretend({ gone: ['old'] })
  assert.equal((await google(KEY, store, { get: g.get })('mtr', 0)).total, 3)
  assert.equal(await store.id('mtr'), 'right')
})
test('says so plainly when Google is busy or refuses', async () => {
  await no(google(KEY, inMemory(), { get: pretend({ status: 429 }).get })('mtr', 0), 'photos_over')
  const was = console.error
  console.error = () => {}
  await no(google(KEY, inMemory(), { get: pretend({ status: 403 }).get })('mtr', 0), 'google_quiet')
  console.error = was
})
test('the small server: says if it is on, and does nothing else', async () => {
  const at = async (h: (r: Request) => Promise<Response>, p: string, method = 'GET') => {
    const r = await h(new Request('https://t.test/api/' + p, { method }))
    return [r.status, await r.json()] as const
  }
  assert.deepEqual(await at(photosOnly(undefined), 'google'), [200, { on: false }])
  assert.equal((await at(photosOnly(undefined), 'google/mtr/0'))[0], 404)
  const on = photosOnly(google(KEY, inMemory(), { get: pretend().get }))
  assert.deepEqual(await at(on, 'google'), [200, { on: true }])
  const [s, b] = await at(on, 'google/mtr/0')
  assert.equal(s, 200)
  assert.ok(!JSON.stringify(b).includes(KEY))
  assert.equal((await at(on, 'world'))[0], 404)
  assert.equal((await at(on, 'google/mtr/0', 'POST'))[0], 404)
  assert.equal((await at(on, 'google/..%2f/0'))[0], 404)
  const seen: number[] = []
  for (let i = 0; i < 45; i++) seen.push((await at(on, 'google/mtr/0'))[0])
  assert.equal(seen.at(-1), 429)
})
