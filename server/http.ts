import { DIETS, AREAS, CATS, INTENTS } from '../src/lib/data.ts'
import { AVATARS, MOODS } from '../src/lib/look.ts'
import type { Db } from './db.ts'
import { gallery, type Shots } from './google.ts'
import { Refused, type Kind, type Service } from './service.ts'
import { SESSION_SECONDS, type Profile, type SignIn } from './signin.ts'
import { world } from './world.ts'

// ---- what a request may contain. Anything else is refused, so nobody can send "xp".
type Check = (v: unknown) => boolean
const text =
    (max: number, min = 1): Check =>
    (v) =>
      typeof v === 'string' && v.trim().length >= min && v.length <= max,
  like =
    (r: RegExp, max = 100): Check =>
    (v) =>
      typeof v === 'string' && v.length <= max && r.test(v)
const of =
    (xs: readonly unknown[]): Check =>
    (v) =>
      xs.includes(v),
  some =
    (c: Check, max: number): Check =>
    (v) =>
      Array.isArray(v) && v.length <= max && v.every(c),
  key = (o: object) => of(Object.keys(o)),
  flag: Check = (v) => typeof v === 'boolean'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
  id = like(UUID),
  placeId = like(/^[a-z0-9-]{1,40}$/),
  personId = like(/^[a-z0-9]{1,40}$/),
  KINDS = ['asks', 'recs', 'lists', 'visits', 'comments']
type Shape = Record<string, Check | { maybe: Check }>
const maybe = (c: Check) => ({ maybe: c }),
  shape =
    (s: Shape): Check =>
    (v) => {
      try {
        shaped(s, v)
        return true
      } catch {
        return false
      }
    }
function shaped(s: Shape, b: unknown) {
  if (typeof b !== 'object' || !b || Array.isArray(b)) throw new Refused(400, 'not_an_object')
  const o = b as Record<string, unknown>
  for (const k of Object.keys(o)) if (!Object.hasOwn(s, k)) throw new Refused(400, 'unexpected_' + k.slice(0, 30))
  for (const [k, c] of Object.entries(s)) {
    if (o[k] === undefined) {
      if (typeof c === 'function') throw new Refused(400, 'missing_' + k)
      continue
    }
    if (!(typeof c === 'function' ? c : c.maybe)(o[k])) throw new Refused(400, 'bad_' + k)
  }
  return o as never
}
const PROFILE: Shape = {
  name: text(40),
  taste: text(80, 0),
  areas: some(of(AREAS), 7),
  follow: maybe(some(personId, 20)),
  look: maybe(shape({ id: key(AVATARS), mood: maybe(key(MOODS)) })),
  eats: maybe(
    shape({
      likes: some(like(/^[a-z]{2,12}$/), 20),
      diet: maybe(key(DIETS)),
      heat: maybe(of([0, 1, 2, 3])),
      with: some(key(INTENTS), 6),
      budget: maybe(of([1, 2, 3])),
    }),
  ),
}
const SHAPES_IN: Record<string, Shape> = {
  'sign-in': { email: text(200), profile: maybe(shape(PROFILE)) },
  enter: { token: like(/^[\w-]{40,50}$/) },
  me: PROFILE,
  asks: {
    id,
    title: text(140, 8),
    body: maybe(text(400, 0)),
    area: maybe(of(AREAS)),
    cat: maybe(key(CATS)),
    budget: maybe(of(['₹', '₹₹', '₹₹₹'])),
    photo: maybe(id),
  },
  recs: {
    id,
    place: placeId,
    text: text(400, 6),
    been: flag,
    link: maybe(like(/^https?:\/\/[^\s<>"]+$/, 500)),
    ask: maybe(id),
    tags: maybe(some(text(20), 9)),
    photo: maybe(id),
  },
  lists: {
    id,
    title: text(60),
    desc: maybe(text(180, 0)),
    items: (v) => some(shape({ place: placeId, note: text(200, 0) }), 40)(v) && (v as unknown[]).length >= 2,
    photo: maybe(id),
  },
  visits: {
    id,
    place: placeId,
    verdict: of(['loved', 'fine', 'no']),
    text: maybe(text(400, 0)),
    photo: maybe(id),
    tip: maybe(id),
  },
  places: { id: like(/^p-[0-9a-f-]{36}$/), name: text(60, 2), area: of(AREAS), cat: maybe(key(CATS)) },
  saves: { kind: of(['place', 'list', 'ask']), ref: placeId, via: maybe(placeId) },
  comments: { id, about: id, text: text(400), parent: maybe(id) },
  reports: { kind: of(KINDS), ref: id, reason: of(['spam', 'unkind', 'untrue', 'other']) },
  swap: { group: of([0, 1, 2]) },
}
async function json(req: Request, kind: string) {
  const t = await req.text()
  if (t.length > 40_000) throw new Refused(413, 'too_big')
  let b: unknown
  try {
    b = JSON.parse(t || '{}')
  } catch {
    throw new Refused(400, 'not_json')
  }
  return shaped(SHAPES_IN[kind], b)
}

export type Options = { site: string; admins?: string[]; perMinute?: number; shots?: Shots }
/** One request in, one answer out. Runs the same on Vercel, in tests and on your own machine. */
export function api(db: Db, s: Service, auth: SignIn, { site, admins = [], perMinute = 40, shots }: Options) {
  const show = gallery(shots)
  const secure = site.startsWith('https:'),
    name = secure ? '__Host-tindi' : 'tindi',
    cookie = (v: string, age: number) =>
      `${name}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure ? '; Secure' : ''}`
  const send = (data: unknown, status = 200, more: Record<string, string> = {}) =>
    new Response(JSON.stringify(data), {
      status,
      headers: {
        'content-type': 'application/json',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
        ...more,
      },
    })
  return async (req: Request): Promise<Response> => {
    try {
      const url = new URL(req.url),
        path = (url.searchParams.get('__p') ?? url.pathname.replace(/^\/api\//, ''))
          .split('/')
          .filter(Boolean)
          .map(decodeURIComponent),
        [kind, ref, extra] = path,
        at = `${req.method} ${kind}${ref ? '/:id' : ''}${extra ? '/' + extra : ''}`
      if (at === 'GET photos/:id') {
        if (!UUID.test(ref)) throw new Refused(404, 'no_such_photo')
        return new Response(new Uint8Array(await s.seePhoto(ref)), {
          headers: {
            'content-type': 'image/jpeg',
            'cache-control': 'public, max-age=31536000, immutable',
            'x-content-type-options': 'nosniff',
          },
        })
      }
      if (kind === 'google' && req.method === 'GET') return await show(req, path)
      if (at === 'GET people/:id/progress') return send(await s.profile(ref))
      const session = (req.headers.get('cookie') ?? '')
          .split(/; */)
          .find((c) => c.startsWith(name + '='))
          ?.slice(name.length + 1),
        me = await auth.who(session)
      const admin =
        !!me &&
        admins.length > 0 &&
        admins.includes((await db.q<{ email: string }>('select email from accounts where person = $1', [me]))[0]?.email)
      if (at === 'GET world') return send(await world(db, s, me, admin))
      // changes only from our own pages, so another site can't act as you
      if (req.method !== 'GET' && req.headers.get('origin') !== site) throw new Refused(403, 'wrong_site')
      if (at === 'POST sign-in') {
        const b = (await json(req, 'sign-in')) as { email: string; profile?: Profile }
        return send(
          await auth.ask(b.email, (req.headers.get('x-forwarded-for') ?? 'here').split(',')[0].trim(), b.profile),
        )
      }
      if (at === 'POST enter') {
        const { session: fresh } = await auth.enter(((await json(req, 'enter')) as { token: string }).token)
        return send({ ok: true }, 200, { 'set-cookie': cookie(fresh, SESSION_SECONDS) })
      }
      if (at === 'POST sign-out') return send(await auth.leave(session), 200, { 'set-cookie': cookie('', 0) })
      if (!me) throw new Refused(401, 'sign_in')
      if (req.method === 'GET') throw new Refused(404, 'not_found')
      await s.tap(me, perMinute)
      if (ref && !['saves', 'people'].includes(kind) && !UUID.test(ref)) throw new Refused(400, 'bad_id')
      const b = <T>(k: string) => json(req, k) as Promise<T>
      switch (at) {
        case 'PUT me':
          return send(await s.update(me, await b('me')))
        case 'DELETE me':
          return send(await s.erase(me), 200, { 'set-cookie': cookie('', 0) })
        case 'POST photos':
          return send(await s.photo(me, new Uint8Array(await req.arrayBuffer())), 201)
        case 'POST places':
          return send(await s.addPlace(me, await b('places')), 201)
        case 'POST asks':
          return send(await s.ask(me, await b('asks')), 201)
        case 'POST recs':
          return send(await s.recommend(me, await b('recs')), 201)
        case 'POST lists':
          return send(await s.collect(me, await b('lists')), 201)
        case 'POST visits':
          return send(await s.visit(me, await b('visits')), 201)
        case 'POST saves':
          return send(await s.save(me, await b('saves')), 201)
        case 'POST comments':
          return send(await s.comment(me, await b('comments')), 201)
        case 'POST reports':
          return send(await s.report(me, await b('reports')), 201)
        case 'PUT swap':
          return send(await s.swap(me, (await b<{ group: 0 | 1 | 2 }>('swap')).group))
        case 'PUT comments/:id/thanks':
          return send(await s.thank(me, ref))
        case 'DELETE comments/:id/thanks':
          return send(await s.unthank(me, ref))
        case 'PUT people/:id/follow':
        case 'DELETE people/:id/follow':
          return send(await s.follow(me, ref, req.method === 'PUT'))
        case 'PUT recs/:id/good-call':
          return send(await s.endorse(me, ref))
        case 'DELETE recs/:id/good-call':
          return send(await s.unendorse(me, ref))
      }
      if (req.method === 'DELETE' && kind === 'saves' && extra) return send(await s.unsave(me, ref, extra))
      if (at === 'POST reports/:id/keep') {
        if (!admin) throw new Refused(404, 'not_found')
        return send(await s.keepPost(ref))
      }
      if (KINDS.includes(kind) && (at.startsWith('DELETE ') ? !extra : at.startsWith('POST ') && extra === 'restore'))
        return send(await s.remove(me, kind as Kind, ref, extra === 'restore', admin))
      throw new Refused(404, 'not_found')
    } catch (e) {
      const code = (e as { code?: string }).code
      if (e instanceof Refused) return send({ error: e.message }, e.status)
      if (code?.startsWith('23') || code === '22P02') return send({ error: 'not_allowed' }, 409)
      console.error(e)
      return send({ error: 'our_side' }, 500)
    }
  }
}
