import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Toast } from '@base-ui/react/toast'
import { FOUND } from './buzz'
import type { XY } from './geo'
import {
  fresh,
  read,
  swap,
  takeBack,
  putBack,
  live as standing,
  type Action,
  type Game,
  type Result,
} from '../game/engine'
import { facts, fromPosts, step, trial, winsOf, type Trial, type World } from '../game/play'
import { call, Failed, LIVE, reason, tidy, upload, type Reported, type World as Remote } from './live'
import { readLook, type Look } from './look'
import { alike, type Taste } from './taste'
import * as sampleData from './data'
import {
  CAT_DISH,
  PLACES,
  type Area,
  type Ask,
  type Cat,
  type Comment,
  type List,
  type Notice,
  type Person,
  type Place,
  type Post,
  type Rec,
  type Verdict,
  type Visit,
} from './data'

// The live version has no invented people or posts, and keeps its own small notes in the browser
const { ASKS, COMMENTS, LISTS, NOTICES, PEOPLE, RECS, VISITS } = LIVE
  ? ({
      ASKS: [],
      COMMENTS: [],
      LISTS: [],
      NOTICES: [],
      PEOPLE: [],
      RECS: [],
      VISITS: [],
    } as unknown as typeof sampleData)
  : sampleData
const KEY = LIVE ? 'tindi-live' : 'tindi-v1'
export type SaveKind = 'place' | 'list' | 'ask'
type Saved = { id: string; at: number; via?: string }
type Account = { email: string; admin: boolean; followers: number; notices: Notice[]; reports: Reported[] }
export type Me = { name: string; taste: string; areas: Area[]; look?: Look; eats?: Taste }
type Persisted = {
  me: Me
  joined: boolean
  onboarded?: boolean
  toured?: boolean
  following: string[]
  up: string[]
  thanked: string[]
  saved: Record<SaveKind, Saved[]>
  been: string[]
  seen: string[]
  skipped: string[]
  places: Place[]
  asks: Ask[]
  recs: Rec[]
  lists: List[]
  visits: Visit[]
  comments: Comment[]
  drafts: Record<string, unknown>
  /** Everything that ever counted, and everything taken back. Stamps and levels are worked out from this, never stored. */
  game?: Game
  /** From the server, live version only */
  others?: Person[]
  account?: Account
}
/** A brand-new visitor: nothing saved, nobody followed, everything readable. */
const START: Persisted = {
  me: { name: 'You', taste: '', areas: [] },
  joined: false,
  following: [],
  up: [],
  thanked: [],
  been: [],
  seen: [],
  skipped: [],
  saved: { place: [], list: [], ask: [] },
  places: [],
  asks: [],
  recs: [],
  lists: [],
  visits: [],
  comments: [],
  drafts: {},
}
/** Made-up history for showing the app in use. Loaded from "About this prototype", never by default. */
const sample = () => ({
  following: ['farah', 'karthik', 'nikhil', 'sneha'],
  up: ['r10'],
  been: ['ctr', 'corner', 'truffles', 'vb'],
  saved: {
    place: [
      { id: 'araku', at: Date.now() - 2.2 * 864e5, via: 'r13' },
      { id: 'brahmins', at: Date.now() - 3 * 864e5, via: 'r14' },
    ],
    list: [{ id: 'l3', at: Date.now() - 2 * 864e5 }],
    ask: [{ id: 'a2', at: Date.now() - 3e7 }],
  } as Record<SaveKind, Saved[]>,
})

const worldOf = (p: Persisted): World => ({
  places: [...PLACES, ...FOUND, ...p.places],
  asks: [...p.asks, ...ASKS],
  recs: [...p.recs, ...RECS],
  lists: [...p.lists, ...LISTS],
  visits: [...p.visits, ...VISITS],
  comments: [...COMMENTS, ...p.comments],
})

function load(): Persisted {
  if (LIVE)
    try {
      const { seen, skipped, toured, drafts } = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Persisted>
      return { ...START, game: fresh('you'), seen: seen ?? [], skipped: skipped ?? [], drafts: drafts ?? {}, toured }
    } catch {
      return START
    }
  try {
    const s = localStorage.getItem(KEY)
    if (!s) return START
    const p: Persisted = { ...START, ...JSON.parse(s) }
    if (p.me.taste.startsWith('Add a line about')) p.me.taste = '' // an old placeholder
    p.me = { ...p.me, look: readLook(p.me.look) } // saved before the characters were redrawn
    if (p.game?.v !== 2)
      p.game = p.joined
        ? fromPosts(
            worldOf(p),
            'you',
            p.saved.place.filter((x) => !sample().saved.place.some((y) => y.id === x.id && y.via === x.via)),
          )
        : fresh('you') // here before the passport was
    return p
  } catch {
    return START
  }
}

export type Win = Pick<Result, 'moments' | 'moved'>
export const toasts = Toast.createToastManager<{ win?: Win }>()
/** A new stamp or level gets a moment of its own instead of a line in a message. */
export type News = Win & { title: string; action?: { label: string; run: () => void } }
const listeners = new Set<(n: News) => void>()
export const onReveal = (f: (n: News) => void) => {
  listeners.add(f)
  return () => {
    listeners.delete(f)
  }
}
/** One message at a time. If the thing just done moved something along, the same message says so. */
export const say = (title: string, action?: News['action'], win?: Win) => {
  if (win?.moments.some((m) => m.kind !== 'challenge') && listeners.size) {
    toasts.close()
    listeners.forEach((f) => f({ ...win, title, action }))
    return
  }
  toasts.add({
    title,
    timeout: action || win?.moments.length ? 7000 : win?.moved ? 5000 : 4000,
    data: { win },
    actionProps: action
      ? {
          children: action.label,
          onClick: () => {
            toasts.close()
            action.run()
          },
        }
      : undefined,
  })
}

export type Composer = {
  kind: 'ask' | 'rec' | 'list' | 'visit' | 'pick'
  askId?: string
  placeId?: string
  text?: string
  listId?: string
  via?: string
  heard?: boolean
} | null
export type Filters = {
  q?: string
  area?: Area
  cat?: string
  good?: string
  saved?: boolean
  tab?: 'places' | 'asks' | 'lists' | 'people'
}

const placeFrom = (p: { id: string; name: string; area: string; cats: string[] }): Place => ({
  ...p,
  cats: p.cats as Cat[],
  spot: p.area,
  cuisine: 'Not added yet',
  dish: CAT_DISH[p.cats[0] as Cat] ?? 'filter',
  good: [],
  added: true,
})
const NEW = fresh('you')
const counted = (g: Game) => standing(g.log).filter((e) => e.counts).length
const newId = (k: string) => k + Date.now().toString(36) + Math.floor(Math.random() * 99)
const cut = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x])

function useStoreValue() {
  const [s, set] = useState<Persisted>(load)
  const [composer, putComposer] = useState<Composer>(null)
  const [sheet, putSheet] = useState<{
    kind: 'share' | 'collect' | 'join' | 'edit' | 'proto' | 'settings' | 'progress' | 'stamp' | 'report'
    id?: string
    then?: () => void
  } | null>(null)
  // A message never sits on top of a form
  const openComposer = (c: Composer) => {
    if (c) toasts.close()
    putComposer(c)
  }
  const setSheet = (x: typeof sheet) => {
    if (x) toasts.close()
    putSheet(x)
  }
  const [filters, setFilters] = useState<Filters>({})
  // Kept in memory only, never written to storage
  const [you, setYou] = useState<XY>()
  const [failNext, setFailNext] = useState(false)
  const [preview, setPreview] = useState<'loading' | 'error' | 'empty' | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify(LIVE ? { seen: s.seen, skipped: s.skipped, toured: s.toured, drafts: s.drafts } : s),
      )
    } catch {
      say("This browser is out of space, so your last change won't be kept after you leave")
    }
  }, [s])
  const patch = useCallback((f: (p: Persisted) => Partial<Persisted>) => set((p) => ({ ...p, ...f(p) })), [])

  const places = useMemo(() => [...PLACES, ...FOUND, ...s.places], [s.places])
  const people = useMemo<Person[]>(
    () => [
      {
        id: 'you',
        name: !s.joined && s.me.name === 'You' ? 'A Tindi member' : s.me.name,
        area: s.me.areas[0] ?? 'Bengaluru',
        taste: s.me.taste,
        tags: [],
        followers: s.account?.followers ?? (s.onboarded ? 0 : 2),
        look: s.me.look,
      },
      ...(s.others ?? PEOPLE),
    ],
    [s.me, s.joined, s.onboarded, s.others, s.account],
  )
  const asks = useMemo(() => [...s.asks, ...ASKS], [s.asks])
  const recs = useMemo(() => [...s.recs, ...RECS], [s.recs])
  const lists = useMemo(() => [...s.lists, ...LISTS], [s.lists])
  const visits = useMemo(() => [...s.visits, ...VISITS], [s.visits])
  const comments = useMemo(() => [...COMMENTS, ...s.comments], [s.comments])

  // ---- progress. Actions go through the rules one at a time; the latest history is kept in a ref so two in a row both count.
  /** People who like what you like. Only once you've said what that is. */
  const near = useMemo(
    () =>
      LIVE
        ? (s.others ?? []).filter((p) => p.near).map((p) => p.id)
        : s.me.eats?.likes.length
          ? alike(people, s.me.eats, s.me.areas)
              .filter((x) => x.both.length > 0)
              .map((x) => x.p.id)
          : [],
    [people, s.me],
  )
  const world: World = { places, asks, recs, lists, visits, comments, near },
    about = facts(world)
  const mine = s.game ?? NEW,
    game = useRef(mine)
  game.current = mine
  const keep = (g: Game) => {
    game.current = g
    patch(() => ({ game: g }))
  }
  const play = (a: Action): Win => {
    const r = step(game.current, a, lists)
    keep(r.game)
    return { moments: r.moments, moved: r.moved }
  }
  const [show, putShow] = useState<Trial | null>(null),
    [skips, setSkips] = useState<number[]>(),
    setShow = (x: Trial | null) => {
      setSkips(undefined)
      putShow(x)
    }
  const sampled = useMemo(() => (show ? trial(show, world, Date.now()) : null), [show]),
    shown = useMemo(() => (sampled ? { ...sampled, skips } : mine), [sampled, skips, mine])
  const progress = useMemo(() => read(shown), [shown]),
    wins = useMemo(() => winsOf(shown).map((w) => (show ? { ...w, id: show + w.id } : w)), [shown])
  /** Everyone's level, by the same rules as yours. */
  const levels = useMemo<Record<string, number>>(
    () =>
      Object.fromEntries(
        people.map((p) => [
          p.id,
          p.id === 'you' ? (s.joined ? progress.level : 1) : LIVE ? (p.level ?? 1) : read(fromPosts(world, p.id)).level,
        ]),
      ),
    [people, recs, lists, visits, comments, progress.level],
  )
  /** What a post would count towards if it went up now, or what's missing. */
  const worth = (f: (a: typeof about) => Action) => {
    if (!s.joined) return
    const r = step(mine, f(about), lists)
    return { counts: r.counts, why: r.why, moments: r.moments, moved: r.moved }
  }

  const place = (id: string) => places.find((p) => p.id === id) ?? places[0]
  const person = (id: string) => people.find((p) => p.id === id) ?? people[0]
  /** Everyone known to have eaten at a place. */
  const beenTo = (placeId: string) => [
    ...new Set([
      ...recs.filter((r) => r.place === placeId && r.been).map((r) => r.by),
      ...visits.filter((v) => v.place === placeId).map((v) => v.by),
      ...(s.been.includes(placeId) ? ['you'] : []),
    ]),
  ]
  const isSaved = (k: SaveKind, id: string) => s.joined && s.saved[k].some((x) => x.id === id)

  /** Signed-out visitors can read everything. Doing something asks them to join, then carries on. */
  const gate = (run: () => void) => (s.joined ? run() : setSheet({ kind: 'join', then: run }))

  const save = (k: SaveKind, id: string, via?: string) =>
    gate(() => {
      const had = isSaved(k, id)
      patch((p) => ({
        saved: {
          ...p.saved,
          [k]: had
            ? p.saved[k].filter((x) => x.id !== id)
            : [{ id, at: Date.now(), via }, ...p.saved[k].filter((x) => x.id !== id)],
        },
      }))
      if (had) say('Removed from Saved')
      else if (k === 'place')
        say(
          `${place(id).name} saved`,
          { label: 'Collect it', run: () => setSheet({ kind: 'collect', id }) },
          play(about.save(id, Date.now())),
        )
      else say(k === 'ask' ? 'Saved. New answers will show in Activity' : 'Collection saved')
    })

  /** Stands in for the server. Fails on request so the error state can be seen. */
  const send = async (work: () => unknown) => {
    if (LIVE) return void (await work())
    await new Promise((r) => setTimeout(r, 450))
    if (failNext) {
      setFailNext(false)
      throw new Error('offline')
    }
    await work()
  }

  /** Leave the welcome without joining. Reading stays open. */
  const tour = () => patch(() => ({ toured: true, joined: false }))
  /** End of onboarding, or of an edit. Anyone who first met Tindi with sample history gets a clean start. */
  const finish = async (me: Me, follow: string[], mode: string) => {
    const again = s.onboarded,
      x = sample()
    putSheet(null)
    patch((p) => {
      const drafts = { ...p.drafts }
      delete drafts.onboard
      const strip = (k: SaveKind) =>
        again ? p.saved[k] : p.saved[k].filter((q) => !x.saved[k].some((y) => y.id === q.id && y.via === q.via))
      return {
        me,
        joined: true,
        onboarded: true,
        drafts,
        following: [
          ...new Set([...(again ? p.following : p.following.filter((q) => !x.following.includes(q))), ...follow]),
        ],
        been: again ? p.been : p.been.filter((q) => !x.been.includes(q) || p.visits.some((v) => v.place === q)),
        up: again ? p.up : p.up.filter((q) => !x.up.includes(q)),
        saved: { place: strip('place'), list: strip('list'), ask: strip('ask') },
      }
    })
    if (again || mode === 'look' || mode === 'taste') say(mode === 'taste' ? 'Your picks are updated' : 'Profile saved')
  }

  // ---- the live version: read everything, and after each change read it again
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(LIVE ? 'loading' : 'ready'),
    turn = useRef(0)
  const refresh = useCallback(async () => {
    const mine = ++turn.current
    try {
      const w = await call<Remote>('GET', 'world')
      if (mine !== turn.current) return w
      const y = w.you
      setStatus('ready')
      patch(() => ({
        places: w.places.map(placeFrom),
        others: w.people,
        asks: w.asks,
        recs: w.recs,
        lists: w.lists,
        visits: w.visits,
        comments: w.comments,
        ...(y
          ? {
              me: y.me,
              joined: !!y.me.name,
              onboarded: !!y.me.name,
              following: y.following,
              up: y.up,
              thanked: y.thanked,
              been: y.been,
              saved: y.saved,
              game: y.game,
              account: {
                email: y.email,
                admin: y.admin,
                followers: y.followers,
                notices: y.notices,
                reports: y.reports,
              },
            }
          : {
              me: START.me,
              joined: false,
              onboarded: false,
              following: [],
              up: [],
              thanked: [],
              been: [],
              saved: START.saved,
              game: fresh('you'),
              account: undefined,
            }),
      }))
      if (y?.me.name)
        patch((p) => {
          const drafts = { ...p.drafts }
          delete drafts.onboard
          return { drafts }
        })
      return w
    } catch (e) {
      if (mine === turn.current) setStatus((x) => (x === 'ready' ? x : 'error'))
      throw e
    }
  }, [])
  const act = async (method: string, path: string, body?: unknown): Promise<Win & { lost?: number }> => {
    try {
      const r = await call(method, path, body)
      await refresh().catch(() => undefined)
      return { moments: r.moments ?? [], moved: r.moved, lost: r.lost }
    } catch (e) {
      if (e instanceof Failed && e.status === 401) {
        refresh().catch(() => {})
        setSheet({ kind: 'join' })
      }
      throw e
    }
  }
  useEffect(() => {
    if (!LIVE) return
    const look = () => {
      if (!document.hidden) refresh().catch(() => {})
    }
    look()
    const t = setInterval(look, 60e3)
    addEventListener('focus', look)
    document.addEventListener('visibilitychange', look)
    return () => {
      clearInterval(t)
      removeEventListener('focus', look)
      document.removeEventListener('visibilitychange', look)
    }
  }, [])
  // signed in from the email in another tab: pick up whatever was waiting here
  const was = useRef(s.joined)
  useEffect(() => {
    if (LIVE && s.joined && !was.current && sheet?.kind === 'join') {
      const run = sheet.then
      putSheet(null)
      if (run) setTimeout(run, 60)
    }
    was.current = s.joined
  }, [s.joined])

  const base = () => ({ by: 'you', at: Date.now() })
  const KIND_OF = { ask: 'asks', rec: 'recs', list: 'lists', visit: 'visits' } as const
  const local = {
    ...s,
    notices: s.account?.notices ?? NOTICES,
    progress,
    wins,
    history: shown.log,
    worth,
    show,
    setShow,
    near,
    levels,
    known: about.known,
    swap: (group: 0 | 1 | 2) =>
      show ? setSkips(swap({ ...sampled!, skips }, group).skips) : keep(swap(game.current, group)),
    world,
    places,
    people,
    asks,
    recs,
    lists,
    visits,
    comments,
    place,
    person,
    beenTo,
    isSaved,
    gate,
    save,
    send,
    patch,
    tour,
    finish,
    fill: () => {
      patch(() => ({ ...sample(), joined: true, onboarded: true }))
      setSheet(null)
      say('Sample activity added')
    },
    restart: () => {
      setSheet(null)
      go('home')
      patch(() => ({ onboarded: false, toured: false }))
    },
    composer,
    openComposer: (c: Composer) => (c ? gate(() => openComposer(c)) : openComposer(null)),
    sheet,
    setSheet,
    filters,
    setFilters,
    you,
    setYou,
    failNext,
    setFailNext,
    preview,
    setPreview,
    follow: (id: string) => gate(() => patch((p) => ({ following: cut(p.following, id) }))),
    vote: (id: string) => gate(() => patch((p) => ({ up: cut(p.up, id) }))),
    thank: (id: string) => gate(() => patch((p) => ({ thanked: cut(p.thanked, id) }))),
    addAsk: async (a: Omit<Ask, 'id' | 'by' | 'at' | 'kind'>) => {
      const x: Ask = { ...a, ...base(), kind: 'ask', id: newId('a') }
      patch((p) => ({ asks: [x, ...p.asks] }))
      return { id: x.id }
    },
    addRec: async (r: Omit<Rec, 'id' | 'by' | 'at' | 'kind' | 'up' | 'upBeen'>) => {
      const x: Rec = { ...r, ...base(), kind: 'rec', id: newId('r'), up: 0, upBeen: 0 }
      patch((p) => ({ recs: [x, ...p.recs], been: r.been ? [...new Set([...p.been, r.place])] : p.been }))
      return { id: x.id, win: play(about.rec(x)) }
    },
    putList: async (l: Omit<List, 'by' | 'at' | 'kind' | 'saves' | 'id'>, id?: string) => {
      const x: List = { ...l, ...base(), kind: 'list', saves: 0, id: id ?? newId('l') }
      patch((p) => ({ lists: id ? p.lists.map((y) => (y.id === id ? x : y)) : [x, ...p.lists] }))
      return { id: x.id, win: play(about.list(x)) }
    },
    addVisit: async (v: { place: string; verdict: Verdict; text: string; via?: string; photo?: string }) => {
      const x: Visit = { ...v, ...base(), kind: 'visit', id: newId('v') }
      patch((p) => ({
        visits: [x, ...p.visits],
        been: [...new Set([...p.been, v.place])],
        skipped: [...p.skipped, v.place],
      }))
      return play(about.visit(x))
    },
    addPlace: async (name: string, area: Area, cat?: Cat) => {
      const x: Place = {
        id: newId('p'),
        name,
        spot: area,
        area,
        cats: cat ? [cat] : [],
        cuisine: 'Not added yet',
        price: 2,
        dish: cat ? CAT_DISH[cat] : 'filter',
        good: [],
        added: true,
      }
      patch((p) => ({ places: [...p.places, x] }))
      return x
    },
    addComment: async (on: string, text: string, parent?: string) => {
      const x: Comment = { id: newId('c'), on, text, parent, ...base() }
      patch((p) => ({ comments: [...p.comments, x] }))
      return play(about.comment(x))
    },
    /** What a post counted towards goes with it, and comes back if you undo. */
    removePost: (post: Post) => {
      const k = KIND_OF[post.kind],
        was = counted(game.current)
      patch((p) => ({ [k]: (p[k] as Post[]).filter((x) => x.id !== post.id) }))
      keep(takeBack(game.current, post.id, Date.now()))
      const lost = was - counted(game.current)
      say(lost > 0 ? 'Post deleted. It no longer counts in your passport' : 'Post deleted', {
        label: 'Undo',
        run: () => {
          patch((p) => ({ [k]: [post, ...p[k]] }))
          keep(putBack(game.current, post.id, Date.now()))
        },
      })
    },
    draft: (k: string, v?: unknown) =>
      patch((p) => {
        const d = { ...p.drafts }
        if (v === undefined) delete d[k]
        else d[k] = v
        return { drafts: d }
      }),
    reset: () => {
      set(START)
      setShow(null)
      setSheet(null)
      setPreview(null)
      say('Prototype reset')
    },
    setAreas: (areas: Area[]) => patch((p) => ({ me: { ...p.me, areas } })),
    // ---- only in the live version
    status,
    refresh,
    signIn: async (_email: string, _profile?: unknown) => {},
    enter: async (_token: string) => {},
    signOut: async () => {},
    erase: async () => {},
    report: async (_kind: string, _ref: string, _why: string) => {},
    settle: async (_r: Reported, _remove: boolean) => {},
  }
  if (!LIVE) return local

  /** Shows the change at once, then checks with the server. If it says no, the change goes back. */
  const soon = async (change: () => void, method: string, path: string, body?: unknown) => {
    change()
    try {
      const w = await act(method, path, body)
      return w
    } catch (e) {
      say(reason(e))
      refresh().catch(() => {})
    }
  }
  const id = () => crypto.randomUUID()
  const live: Partial<typeof local> = {
    preview: preview ?? (status === 'ready' ? null : status),
    setPreview: (x) => {
      setPreview(x)
      if (!x && status === 'error') {
        setStatus('loading')
        refresh().catch(() => {})
      }
    },
    save: (k, ref, via) =>
      gate(async () => {
        const had = isSaved(k, ref),
          next = (xs: Saved[]) => (had ? xs.filter((x) => x.id !== ref) : [{ id: ref, at: Date.now(), via }, ...xs])
        const win = await soon(
          () => patch((p) => ({ saved: { ...p.saved, [k]: next(p.saved[k]) } })),
          had ? 'DELETE' : 'POST',
          had ? `saves/${k}/${ref}` : 'saves',
          had ? undefined : tidy({ kind: k, ref, via }),
        )
        if (!win) return
        if (had) say('Removed from Saved')
        else if (k === 'place')
          say(
            `${place(ref).name} saved`,
            { label: 'Collect it', run: () => setSheet({ kind: 'collect', id: ref }) },
            win,
          )
        else say(k === 'ask' ? 'Saved. New answers will show in Activity' : 'Collection saved')
      }),
    follow: (who) =>
      gate(() => {
        void soon(
          () => patch((p) => ({ following: cut(p.following, who) })),
          s.following.includes(who) ? 'DELETE' : 'PUT',
          `people/${who}/follow`,
        )
      }),
    vote: (rec) =>
      gate(() => {
        void soon(
          () => patch((p) => ({ up: cut(p.up, rec) })),
          s.up.includes(rec) ? 'DELETE' : 'PUT',
          `recs/${rec}/good-call`,
        )
      }),
    thank: (c) =>
      gate(() => {
        void soon(
          () => patch((p) => ({ thanked: cut(p.thanked, c) })),
          s.thanked.includes(c) ? 'DELETE' : 'PUT',
          `comments/${c}/thanks`,
        )
      }),
    swap: (group) => {
      void soon(() => keep(swap(game.current, group)), 'PUT', 'swap', { group })
    },
    setAreas: (areas) => {
      void soon(() => patch((p) => ({ me: { ...p.me, areas } })), 'PUT', 'me', { ...s.me, areas })
    },
    addAsk: async (a) => {
      const x = { ...a, id: id(), photo: await upload(a.photo) }
      await act('POST', 'asks', tidy(x))
      return { id: x.id }
    },
    addRec: async ({ askId, ...r }) => {
      const x = { ...r, ask: askId, id: id(), photo: await upload(r.photo) }
      return { id: x.id, win: await act('POST', 'recs', tidy(x)) }
    },
    putList: async (l, old) => {
      const x = { ...l, id: old ?? id(), photo: await upload(l.photo) }
      return { id: x.id, win: await act('POST', 'lists', tidy(x)) }
    },
    addVisit: async ({ via, ...v }) => {
      const win = await act('POST', 'visits', tidy({ ...v, id: id(), tip: via, photo: await upload(v.photo) }))
      patch((p) => ({ skipped: [...p.skipped, v.place] }))
      return win
    },
    addPlace: async (name, area, cat) => {
      const x = { id: 'p-' + id(), name, area: String(area), cats: cat ? [cat] : [] }
      await act('POST', 'places', tidy({ id: x.id, name, area, cat }))
      return placeFrom(x)
    },
    addComment: (about, text, parent) => act('POST', 'comments', tidy({ id: id(), about, text, parent })),
    removePost: async (post) => {
      const path = `${KIND_OF[post.kind]}/${post.id}`
      try {
        const { lost } = await act('DELETE', path)
        say(lost ? 'Post deleted. It no longer counts in your passport' : 'Post deleted', {
          label: 'Undo',
          run: () => {
            act('POST', path + '/restore').catch((e) => say(reason(e)))
          },
        })
      } catch (e) {
        say(reason(e))
      }
    },
    finish: async (me, follow, mode) => {
      try {
        await act('PUT', 'me', { ...me, ...(follow.length ? { follow } : {}) })
        putSheet(null)
        say(mode === 'taste' ? 'Your picks are updated' : 'Profile saved')
      } catch (e) {
        say(reason(e))
      }
    },
    signIn: async (email, profile) => {
      await call('POST', 'sign-in', tidy({ email, profile }))
    },
    enter: async (token) => {
      await call('POST', 'enter', { token })
      await refresh()
    },
    signOut: async () => {
      try {
        await call('POST', 'sign-out', {})
        putSheet(null)
        go('home')
        await refresh()
      } catch (e) {
        say(reason(e))
      }
    },
    erase: async () => {
      try {
        await call('DELETE', 'me')
        localStorage.removeItem(KEY)
        putSheet(null)
        go('home')
        await refresh()
        say('Your account and everything you posted is gone')
      } catch (e) {
        say(reason(e))
      }
    },
    report: async (kind, ref, why) => {
      try {
        await call('POST', 'reports', { kind, ref, reason: why })
        say("Thanks. We'll take a look")
      } catch (e) {
        say(reason(e))
      }
    },
    settle: async (r, remove) => {
      try {
        await act(remove ? 'DELETE' : 'POST', remove ? `${r.kind}/${r.ref}` : `reports/${r.ref}/keep`)
        say(remove ? 'Post removed' : 'Post kept')
      } catch (e) {
        say(reason(e))
      }
    },
  }
  return { ...local, ...live }
}

const Ctx = createContext<ReturnType<typeof useStoreValue> | null>(null)
export const StoreProvider = ({ children }: { children: ReactNode }) => (
  <Ctx.Provider value={useStoreValue()}>{children}</Ctx.Provider>
)
export const useStore = () => useContext(Ctx)!

/** Views live in the hash (#ask-a1), so every page has a link and Back works. */
export const go = (to: string) => {
  if (location.hash.slice(1) === to) window.dispatchEvent(new Event('hashchange'))
  else location.hash = to
}
export function useRoute() {
  const read = () => {
    const h = (decodeURIComponent(location.hash.slice(1)) || 'home')
      .replace(/^map-list-/, 'list-')
      .replace(/^map-/, 'place-')
      .replace(/^map$/, 'home')
      .replace(/^results$/, 'explore')
    const i = h.indexOf('-')
    return i < 0 ? { page: h, id: '' } : { page: h.slice(0, i), id: h.slice(i + 1) }
  }
  const [r, set] = useState(read)
  useEffect(() => {
    const f = () => {
      set(read())
      document.getElementById('scroller')?.scrollTo(0, 0)
    }
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  return r
}
export function when(at: number) {
  const m = Math.max(0, (Date.now() - at) / 60e3)
  return m < 1
    ? 'just now'
    : m < 60
      ? `${Math.floor(m)} min ago`
      : m < 1440
        ? `${Math.floor(m / 60)} h ago`
        : m < 2880
          ? 'yesterday'
          : `${Math.floor(m / 1440)} days ago`
}
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`
