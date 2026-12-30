/* Photos from Google, through the Places API. The key stays here: the browser only ever gets the address of one picture at a time.
   Google's rules shape this file. Nothing it sends may be kept except a place's ID, so every photo is asked for when someone looks at it. */
import { FOUND } from '../src/lib/buzz.ts'
import { PLACES, type Shot } from '../src/lib/data.ts'
import { km, pin, toMap, type XY } from '../src/lib/geo.ts'
import { norm } from '../src/lib/guess.ts'
import type { Db } from './db.ts'
import { Refused } from './service.ts'

type Spot = { name: string; spot: string; aka: string[]; at?: XY }
/** Where the two things that may be kept live: which Google place is which, and how many photos have been asked for this month. */
export type Keep = {
  id: (place: string) => Promise<string | undefined>
  keep: (place: string, id?: string) => Promise<void>
  count: (month: string, most: number) => Promise<boolean>
  find: (place: string) => Promise<Spot | undefined>
}

const known = (id: string): Spot | undefined => {
  const p = [...PLACES, ...FOUND].find((x) => x.id === id)
  return p && { name: p.name, spot: `${p.spot}, ${p.area}`, aka: p.aka ?? [], at: pin(p) }
}
/** For the copy with no database: kept until this server goes to sleep, and looked up again after that. */
export function inMemory(): Keep {
  const ids = new Map<string, string>(),
    used = new Map<string, number>()
  return {
    find: async (p) => known(p),
    id: async (p) => ids.get(p),
    keep: async (p, id) => {
      if (id) ids.set(p, id)
      else ids.delete(p)
    },
    count: async (m, most) => {
      const n = used.get(m) ?? 0
      if (n >= most) return false
      used.set(m, n + 1)
      return true
    },
  }
}
export function inDb(db: Db): Keep {
  return {
    find: async (p) => {
      const k = known(p)
      if (k) return k
      const [r] = await db.q<{ name: string; area: string }>('select name, area from places where id = $1', [p])
      return r && { name: r.name, spot: r.area, aka: [] }
    },
    id: async (p) =>
      (
        await db.q<{ google: string }>(
          "select google from google_ids where place = $1 and at > now() - interval '11 months'",
          [p],
        )
      )[0]?.google,
    keep: async (p, id) => {
      if (id)
        await db.q(
          'insert into google_ids (place, google) values ($1,$2) on conflict (place) do update set google = excluded.google, at = now()',
          [p, id],
        )
      else await db.q('delete from google_ids where place = $1', [p])
    },
    count: async (m, most) =>
      (
        await db.q(
          'insert into google_use (month, n) select $1, 1 where $2 > 0 on conflict (month) do update set n = google_use.n + 1 where google_use.n < $2 returning n',
          [m, most],
        )
      ).length > 0,
  }
}

type Found = { id: string; displayName?: { text: string }; location?: { latitude: number; longitude: number } }
type Photo = {
  name: string
  widthPx: number
  heightPx: number
  authorAttributions?: { displayName?: string; uri?: string; photoUri?: string }[]
  googleMapsUri?: string
  flagContentUri?: string
}
const https = (u?: string) => (u?.startsWith('//') ? 'https:' + u : u?.startsWith('https://') ? u : undefined)

/** `most` is how many photos a month before it stops asking, so a busy month can't turn into a bill. */
export function google(
  key: string,
  store: Keep,
  { most = 900, get = fetch, now = Date.now }: { most?: number; get?: typeof fetch; now?: () => number } = {},
) {
  const nowhere = new Map<string, number>()
  async function ask<T>(path: string, mask: string, body?: object): Promise<T> {
    let r: Response
    try {
      r = await get('https://places.googleapis.com/v1/' + path, {
        method: body ? 'POST' : 'GET',
        headers: {
          'x-goog-api-key': key,
          ...(mask ? { 'x-goog-fieldmask': mask } : {}),
          'content-type': 'application/json',
        },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(8000),
      })
    } catch {
      throw new Refused(502, 'google_quiet')
    }
    if (r.ok) return (await r.json()) as T
    if (r.status === 429) throw new Refused(429, 'photos_over')
    if (r.status === 404 || (r.status === 400 && !body)) throw new Refused(404, 'google_moved')
    console.error('Google said no:', r.status, (await r.text()).slice(0, 300).replaceAll(key, '…'))
    throw new Refused(502, 'google_quiet')
  }
  /** The first result with the right name in the right part of town. A wrong photo is worse than none. */
  async function match(place: string) {
    if ((nowhere.get(place) ?? 0) > now()) throw new Refused(404, 'no_photos')
    const p = await store.find(place)
    if (!p) throw new Refused(404, 'no_such_place')
    const { places = [] } = await ask<{ places?: Found[] }>(
      'places:searchText',
      'places.id,places.displayName,places.location',
      { textQuery: `${p.name}, ${p.spot}, Bengaluru`, regionCode: 'IN', pageSize: 5 },
    )
    const names = [p.name, ...p.aka].map(norm).filter((n) => n.length > 2),
      fits = (f: Found) => {
        const n = norm(f.displayName?.text ?? '')
        return (
          !!n &&
          names.some(
            (x) =>
              ` ${n} `.includes(` ${x} `) ||
              x.startsWith(n + ' ') ||
              n.replaceAll(' ', '').startsWith(x.replaceAll(' ', '')),
          )
        )
      }
    const near = (f: Found) => {
      if (!f.location) return false
      const at = toMap(f.location.latitude, f.location.longitude)
      return p.at ? km(at, p.at) < 2 : km(at, { x: 0, y: 0 }) < 30
    }
    const hit = places.find((f) => fits(f) && near(f))
    if (!hit) {
      nowhere.set(place, now() + 864e5)
      throw new Refused(404, 'no_photos')
    }
    await store.keep(place, hit.id)
    return hit.id
  }
  return async function shot(place: string, n: number): Promise<Shot> {
    let id = await store.id(place),
      fresh = !id
    id ??= await match(place)
    let photos: Photo[] | undefined
    try {
      ;({ photos } = await ask<{ photos?: Photo[] }>('places/' + encodeURIComponent(id), 'photos'))
    } catch (e) {
      if (fresh || (e as Error).message !== 'google_moved') throw e
      await store.keep(place)
      photos = (await ask<{ photos?: Photo[] }>('places/' + encodeURIComponent(await match(place)), 'photos')).photos
      fresh = true
    }
    const p = photos?.[n]
    if (!p) throw new Refused(404, 'no_photos')
    if (!/^places\/[\w-]+\/photos\/[\w-]+$/.test(p.name)) throw new Refused(502, 'google_quiet')
    if (!(await store.count(new Date(now()).toISOString().slice(0, 7), most))) throw new Refused(429, 'photos_over')
    const { photoUri } = await ask<{ photoUri: string }>(
      p.name + '/media?maxWidthPx=1400&maxHeightPx=1400&skipHttpRedirect=true',
      '',
    )
    return {
      total: photos!.length,
      url: photoUri,
      w: p.widthPx,
      h: p.heightPx,
      by: (p.authorAttributions ?? []).map((a) => ({
        name: a.displayName ?? 'Someone on Google',
        url: https(a.uri),
        face: https(a.photoUri),
      })),
      page: https(p.googleMapsUri),
      flag: https(p.flagContentUri),
    }
  }
}
export type Shots = ReturnType<typeof google>
/** Reads the settings. Without a key there are simply no Google photos. */
export const fromKey = (store: Keep): Shots | undefined =>
  process.env.GOOGLE_MAPS_KEY
    ? google(process.env.GOOGLE_MAPS_KEY.trim(), store, { most: Number(process.env.GOOGLE_PHOTOS_A_MONTH ?? 900) })
    : undefined

const answer = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
  })
/** `google` says whether photos are switched on. `google/:place/:n` is one photo. Anyone may look, a few at a time. */
export function gallery(shots?: Shots, perMinute = 40) {
  const taps = new Map<string, { t: number; n: number }>()
  return async (req: Request, [, place, n]: string[]): Promise<Response> => {
    if (!place) return answer({ on: !!shots })
    if (!shots || req.method !== 'GET' || !/^[a-z0-9-]{1,40}$/.test(place) || !/^\d$/.test(n ?? ''))
      throw new Refused(404, 'not_found')
    const from = (req.headers.get('x-forwarded-for') ?? 'here').split(',')[0].trim(),
      t = Math.floor(Date.now() / 6e4),
      was = taps.get(from),
      k = was?.t === t ? was.n + 1 : 1
    if (taps.size > 5000) taps.clear()
    taps.set(from, { t, n: k })
    if (k > perMinute) throw new Refused(429, 'slow_down')
    return answer(await shots(place, +n))
  }
}
/** All the server there is when Tindi runs without a database: Google's photos and nothing else. */
export function photosOnly(shots = fromKey(inMemory())) {
  const show = gallery(shots)
  return async (req: Request): Promise<Response> => {
    const url = new URL(req.url),
      path = (url.searchParams.get('__p') ?? url.pathname.replace(/^\/api\//, '')).split('/').filter(Boolean)
    try {
      if (path[0] !== 'google') throw new Refused(404, 'not_found')
      return await show(req, path)
    } catch (e) {
      if (e instanceof Refused) return answer({ error: e.message }, e.status)
      console.error(e)
      return answer({ error: 'our_side' }, 500)
    }
  }
}
