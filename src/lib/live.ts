/* The way to the server. Only used by the version built for the web; the prototype keeps everything on the device. */
import type { Ask, Comment, List, Notice, Person, Rec, Visit } from './data'
import type { Game, Moment, Moved } from '../game/engine'
import type { StampId, Why } from '../game/rules'
import type { Look } from './look'
import type { Taste } from './taste'

export const LIVE = import.meta.env.VITE_LIVE === '1'
/** On a website of its own, where /api can fetch photos. Not inside claude.ai, which lets a page call nobody. */
export const SITE = import.meta.env.VITE_SITE === '1'
export type Reported = { kind: string; ref: string; n: number; reasons: string[]; text: string; who: string }
export type You = {
  me: { name: string; taste: string; areas: string[]; look?: Look; eats?: Taste }
  email: string
  followers: number
  admin: boolean
  following: string[]
  up: string[]
  thanked: string[]
  been: string[]
  saved: Record<'place' | 'list' | 'ask', { id: string; at: number; via?: string }[]>
  notices: Notice[]
  game: Game
  reports: Reported[]
}
export type World = {
  people: Person[]
  places: { id: string; name: string; area: string; cats: string[] }[]
  asks: Ask[]
  recs: Rec[]
  lists: List[]
  visits: Visit[]
  comments: Comment[]
  you?: You
}
export type Earned = { counts?: boolean; why?: Why; moments?: Moment[]; moved?: Moved; lost?: number }
export type Shown = { level: number; stamps: { id: StampId; at: number }[] }

export class Failed extends Error {
  status: number
  constructor(status: number, code: string) {
    super(code)
    this.status = status
  }
}
export async function call<T = Earned>(method: string, path: string, body?: unknown): Promise<T> {
  let r: Response
  try {
    r = await fetch('/api/' + path, {
      method,
      credentials: 'same-origin',
      ...(body instanceof Blob
        ? { body, headers: { 'content-type': body.type } }
        : body === undefined
          ? {}
          : { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }),
    })
  } catch {
    throw new Failed(0, 'offline')
  }
  const data = (await r.json().catch(() => ({}))) as { error?: string }
  if (!r.ok) throw new Failed(r.status, data.error ?? 'our_side')
  return data as T
}
/** Plain words for the times a server says no. */
export const reason = (e: unknown) => {
  const c = e instanceof Failed ? e.message : ''
  return (
    (
      {
        offline: "You seem to be offline. Try again when you're back",
        slow_down: "That's a lot at once. Give it a minute",
        sign_in: 'You need to sign in again first',
        too_many_links: "We've sent a few links already. Check your inbox, or try again in 15 minutes",
        bad_email: "That doesn't look like an email address",
        email_failed: "The email didn't go out. Try again in a minute",
        link_over: 'This link has been used or has run out',
        enough_places: "That's ten new places today. More tomorrow",
        enough_photos: "That's all the photos for today",
        no_such_post: 'That post is gone',
        no_photos: "Google has no photos of this place that we're sure about",
        photos_over: "That's all the Google photos we can show this month",
        google_quiet: "Google didn't answer. Try again in a minute",
      } as Record<string, string>
    )[c] ?? "That didn't go through. Try again in a minute"
  )
}
/** A photo goes up once, on its own; posts then point at it. */
export async function upload(photo?: string) {
  if (!photo) return undefined
  const kept = photo.match(/^\/api\/photos\/([\w-]+)$/)
  if (kept) return kept[1]
  return (await call<{ id: string }>('POST', 'photos', await (await fetch(photo)).blob())).id
}
/** Leaves out what isn't filled in, because the server refuses anything it doesn't know. */
export const tidy = <T extends object>(o: T) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== ''))
