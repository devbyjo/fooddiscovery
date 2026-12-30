import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  BellIcon,
  CaretDownIcon,
  MagnifyingGlassIcon,
  MinusIcon,
  NavigationArrowIcon,
  PlusIcon,
  XIcon,
} from '@phosphor-icons/react'
import { cn } from '../lib/cn'
import {
  AREAS,
  INTENTS,
  MAP_KINDS,
  type Area,
  type Ask,
  type Cat,
  type DishKind,
  type Intent,
  type Person,
  type Place,
} from '../lib/data'
import { buzz, calm, grab, onShake } from '../lib/feel'
import { OPENED, TALKED } from '../lib/buzz'
import { AREA_AT, areaAt, far, km, locate, pin, type XY } from '../lib/geo'
import { matching } from '../lib/guess'
import { LIVE } from '../lib/live'
import { LOOKS } from '../lib/look'
import { answered, match } from '../lib/taste'
import { go, plural, useStore } from '../lib/store'
import { CityMap, type MapHandle, type Said } from '../components/CityMap'
import { Art, Dish, Plate } from '../components/Art'
import { Face } from '../components/Character'
import { DeckAsk, DeckPlace } from '../components/cards'
import { searchNow } from './Explore'
import { Machine } from '../components/Machine'
import { halfOf, PANEL, RAIL, type Snap } from '../components/RouteSheet'
import { strength } from '../components/posts'
import { Button, Chip, Sheet } from '../components/ui'
import { useDidYouGo, useNotices } from './You'

type Route = { page: string; id: string }
const DOCK: Record<Cat, [string, DishKind]> = {
  breakfast: ['Breakfast', 'dosa'],
  cafes: ['Cafes', 'latte'],
  meals: ['Meals', 'biryani'],
  dessert: ['Dessert', 'sundae'],
  western: ['Burgers', 'burger'],
  bakery: ['Bakery', 'croissant'],
  street: ['Street food', 'chaat'],
  pubs: ['Pubs', 'beer'],
  south: ['South Indian', 'idli'],
  coffee: ['Coffee', 'pourover'],
}
const float = 'press pointer-events-auto grid shrink-0 place-items-center rounded-full glass-float text-foreground'
const Round = ({
  label,
  onClick,
  children,
  on,
  className,
}: {
  label: string
  onClick?: () => void
  children: ReactNode
  on?: boolean
  className?: string
}) => (
  <button
    type="button"
    aria-label={label}
    onClick={onClick}
    className={cn(float, 'size-13', on && 'solid solid-primary', className)}
  >
    {children}
  </button>
)
const Dot = ({ n }: { n: number }) => (
  <span className="solid solid-primary pop absolute -top-0.5 -right-0.5 grid h-5.5 min-w-5.5 place-items-center rounded-full px-1 text-[13px] leading-none font-bold tabular-nums">
    {n}
    <span className="sr-only"> new</span>
  </span>
)

/** What it says when the reels stop. */
const Burst = ({ name }: { name: string }) => (
  <span className="pointer-events-none grid -rotate-4 justify-items-center">
    <span className="pop strip relative z-10 text-[42px]">Go here!</span>
    <span
      className="pop shout -mt-1.5 max-w-72 truncate rounded-[12px] bg-surface px-4 pt-3 pb-2 text-[20px] text-foreground shadow-float"
      style={{ '--i': 5 } as CSSProperties}
    >
      {name}
    </span>
  </span>
)

type Slip = { kind: 'place'; p: Place } | { kind: 'ask'; a: Ask } | { kind: 'spin' }
/** The strip of cards over the map. Swiping it moves the map; the first card is always the best thing close to where you're looking. */
function Deck({
  slips,
  at,
  onAt,
  from,
  wide,
  onSpin,
}: {
  slips: Slip[]
  at: number
  onAt: (i: number) => void
  from?: XY
  wide: boolean
  onSpin: () => void
}) {
  const ref = useRef<HTMLUListElement>(null),
    t = useRef(0),
    was = useRef(at),
    key = slips.map((x) => (x.kind === 'place' ? x.p.id : x.kind)).join()
  const step = () => {
    const li = ref.current?.children
    return li && li.length > 1 ? (li[1] as HTMLElement).offsetLeft - (li[0] as HTMLElement).offsetLeft : 1
  }
  // new cards: back to the first, without the map chasing them
  useEffect(() => {
    ref.current?.scrollTo({ left: at * step(), behavior: 'instant' })
    was.current = at
  }, [key])
  useEffect(() => {
    if (at !== was.current) {
      was.current = at
      ref.current?.scrollTo({ left: at * step(), behavior: 'instant' })
    }
  }, [at])
  const settle = () => {
    clearTimeout(t.current)
    t.current = window.setTimeout(() => {
      const el = ref.current
      if (!el) return
      const i = Math.max(0, Math.min(slips.length - 1, Math.round(el.scrollLeft / step())))
      if (i !== was.current) {
        was.current = i
        buzz(5)
        onAt(i)
      }
    }, 90)
  }
  return (
    <ul
      ref={ref}
      aria-label="Places close by"
      onScroll={settle}
      onPointerDown={grab}
      onDragStart={(e) => e.preventDefault()}
      className="no-bar pointer-events-auto flex snap-x snap-mandatory gap-2.5 overflow-x-auto overscroll-x-contain px-4 pt-1 pb-5"
      style={{ scrollPaddingInline: 16 }}
    >
      {slips.map((x) => (
        <li
          key={x.kind === 'place' ? x.p.id : x.kind === 'ask' ? x.a.id : 'spin'}
          className={cn('h-31 shrink-0 snap-start', wide ? 'w-80' : 'w-[min(80vw,316px)]')}
        >
          {x.kind === 'place' ? (
            <DeckPlace p={x.p} from={from} />
          ) : x.kind === 'ask' ? (
            <DeckAsk a={x.a} />
          ) : (
            <button
              type="button"
              onClick={onSpin}
              className="press flex h-full w-full items-center gap-2 overflow-hidden rounded-[26px] field-orange pr-4 text-left shadow-float"
            >
              <span className="h-full w-30 shrink-0 p-2">
                <Art name="pick" />
              </span>
              <span>
                <span className="title block text-[21px]">Can't decide?</span>
                <span className="mt-1 block text-[15px] leading-snug">Spin the machine and go where it says.</span>
              </span>
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}
const Pick = ({
  on,
  onClick,
  art,
  children,
}: {
  on?: boolean
  onClick: () => void
  art: ReactNode
  children: string
}) => (
  <button
    type="button"
    aria-pressed={on}
    onClick={onClick}
    className={cn(
      'press pointer-events-auto flex h-11 shrink-0 items-center gap-1.5 rounded-ctl pr-4 pl-1.5 text-[15px] font-semibold whitespace-nowrap',
      on ? 'bg-foreground text-background shadow-float' : 'glass-frost text-foreground',
    )}
  >
    <span aria-hidden className="grid size-9 place-items-center">
      {art}
    </span>
    {children}
  </button>
)

export function MapHome({
  route,
  sheet,
  snap,
  wide,
  vh,
  onBusy,
}: {
  route: Route
  sheet: boolean
  snap: Snap
  wide: boolean
  vh: number
  onBusy: (away: boolean) => void
}) {
  const s = useStore(),
    map = useRef<MapHandle>(null),
    f = s.filters,
    you = s.you
  const [people, setPeople] = useState(false),
    [turn, setTurn] = useState<'' | 'out' | 'in'>(''),
    [asking, setAsking] = useState<{ why?: string } | null>(null),
    [goto, setGoto] = useState(false),
    [tapping, setTapping] = useState(false),
    [busy, setBusy] = useState(false),
    [mid, setMid] = useState<XY & { k: number }>()
  const cat = f.cat as Cat | undefined,
    good = f.good as Intent | undefined,
    news = useNotices().fresh + useDidYouGo().length

  // ---- what stands on the map: whatever the open sheet is about, or everything that passes the filters
  const base = useMemo(
    () =>
      s.places.filter(
        (p) =>
          pin(p) &&
          (!f.area || p.area === f.area) &&
          (!f.saved || s.isSaved('place', p.id)) &&
          (!good || p.good.includes(good)),
      ),
    [s.places, s.saved, s.joined, f.area, f.saved, good],
  )
  // places that suit you get the big stickers, and the machine leans their way
  const eats = s.me.eats,
    tuned = s.joined && (answered(eats) || s.me.areas.length > 0),
    fit = useCallback(
      (p: Place) => (tuned ? Math.max(0, match(p, eats ?? { likes: [], with: [] }, s.me.areas).score) : 0),
      [tuned, eats, s.me.areas],
    )
  const heat = useCallback(
    (p: Place) => s.recs.filter((r) => r.place === p.id).reduce((n, r) => n + 1 + r.upBeen / 20, 0) + fit(p) * 1.5,
    [s.recs, fit],
  )
  const { shown, active, numbered } = useMemo(() => {
    const q = f.q?.trim()
    const all = matching(q ?? '', base, s.recs)
      .filter((p) => !cat || p.cats.includes(cat))
      .sort((a, b) => heat(b) - heat(a))
    const some = (ids: string[], numbered = false) => ({
      shown: [...new Set(ids)].map((x) => s.place(x)).filter((p) => pin(p)),
      active: undefined as string | undefined,
      numbered,
    })
    const { page, id } = route
    if (page === 'list') {
      const l = s.lists.find((x) => x.id === id)
      if (l)
        return some(
          l.items.map((i) => i.place),
          true,
        )
    }
    if (page === 'buzz') return some([...TALKED, ...OPENED].map((x) => x.id))
    if (page === 'ask') {
      const r = some(s.recs.filter((x) => x.askId === id).map((x) => x.place))
      if (r.shown.length) return r
    }
    if (page === 'person') {
      const r = some(s.places.filter((p) => s.beenTo(p.id).includes(id)).map((p) => p.id))
      if (r.shown.length) return r
    }
    const at = page === 'place' ? id : page === 'rec' ? s.recs.find((r) => r.id === id)?.place : undefined,
      one = at && s.places.find((p) => p.id === at)
    return { shown: one && !all.includes(one) ? [one, ...all] : all, active: at, numbered: false }
  }, [route, base, cat, f.q, s.recs, s.lists, s.places, s.visits, s.been, heat])
  const eaten = useMemo(
    () =>
      Object.fromEntries(
        s.places.map((p) => [
          p.id,
          s
            .beenTo(p.id)
            .map((x) => s.person(x))
            .sort((a, b) => Number(s.following.includes(b.id)) - Number(s.following.includes(a.id))),
        ]),
      ) as Record<string, Person[]>,
    [s.places, s.recs, s.visits, s.been, s.following],
  )
  const words = useCallback(
    (p: Place): Said | undefined => {
      const r = s.recs.filter((x) => x.place === p.id && x.by !== 'you').sort((a, b) => strength(b) - strength(a))[0]
      return r && { who: s.person(r.by), text: r.text }
    },
    [s.recs],
  )

  // ---- the camera follows the sheet
  const half = sheet && !wide && snap === 'half',
    pad = useMemo(
      () => ({
        t: sheet ? (wide ? 120 : 112) : 140,
        b: wide ? (sheet ? 40 : 230) : sheet ? vh - halfOf(vh) : vh < 700 ? 330 : 296,
        l: wide ? (sheet ? RAIL + PANEL : RAIL) : 0,
      }),
      [sheet, wide, vh],
    )
  const subject = `${route.page}-${route.id}|${cat ?? ''}|${good ?? ''}|${f.area ?? ''}|${f.saved ?? ''}|${f.q ?? ''}`,
    last = useRef(''),
    settled = useRef(false)
  useEffect(() => {
    if (last.current === subject) return
    const first = !last.current,
      was = last.current
    if (first && !sheet) {
      last.current = subject
      return
    }
    const t = setTimeout(
      () => {
        last.current = subject // only once it has run, so a filter and a page change in the same tap still count
        const at = active && pin(s.place(active))
        if (at) return map.current?.go(at, 1.25)
        if (['list', 'ask', 'person', 'buzz'].includes(route.page))
          return map.current?.fit(shown.map((p) => pin(p)).filter((x): x is XY => !!x))
        if (was.split('|').slice(1).join() !== subject.split('|').slice(1).join() && shown.length)
          map.current?.fit(shown.map((p) => pin(p)).filter((x): x is XY => !!x))
      },
      first ? 140 : 0,
    )
    return () => clearTimeout(t)
  }, [subject, pad])
  useEffect(() => {
    settled.current = true
  }, [])
  const start = useMemo(
    () => ({ at: you ?? AREA_AT[s.me.areas[0] ?? 'Indiranagar'] ?? AREA_AT.Indiranagar, k: wide ? 1.15 : 0.95 }),
    [],
  )
  const spot = useMemo(() => {
    if (!mid || mid.k < 0.55) return 'Bengaluru'
    if (you && km(mid, you) < 2) return 'Near you'
    const [n, at] = Object.entries(AREA_AT).sort((a, b) => km(mid, a[1]) - km(mid, b[1]))[0]
    return km(mid, at) < 2.4 ? (n === 'Central Bengaluru' ? 'MG Road' : n) : 'Bengaluru'
  }, [mid, you])
  const filter = [good && INTENTS[good].label, f.area, f.saved && 'Saved', f.q?.trim() && `“${f.q.trim()}”`]
    .filter(Boolean)
    .join(', ')

  // ---- the strip of cards. It follows where you leave the map, and the map follows it when you swipe
  const [anchor, setAnchor] = useState<XY>(),
    led = useRef(0),
    [at, setAt] = useState(0)
  const lead = (run: () => void) => {
    led.current = performance.now()
    run()
  }
  const moved = (m: XY, k: number) => {
    setMid({ ...m, k })
    if (!sheet && performance.now() - led.current > 900)
      setAnchor((a) => {
        if (a && km(a, m) < 0.7) return a
        setAt(0)
        return m
      })
  }
  const slips = useMemo<Slip[]>(() => {
    const c = anchor ?? start.at,
      best = shown
        .filter((p) => pin(p))
        .map((p) => ({ p, n: heat(p) - km(c, pin(p)!) * 1.7 + (words(p) ? 1.5 : 0) }))
        .sort((a, b) => b.n - a.n)
        .slice(0, 10),
      out: Slip[] = best.map(({ p }) => ({ kind: 'place', p }))
    if (!out.length) return out
    if (!cat && !good && !f.saved && !f.q) {
      const a = [...s.asks]
        .filter((a) => a.by !== 'you')
        .map((a) => ({
          a,
          n: (a.area && AREA_AT[a.area] ? km(c, AREA_AT[a.area]) : 6) + (s.recs.some((r) => r.askId === a.id) ? 2 : 0),
        }))
        .sort((a, b) => a.n - b.n)[0]
      if (a) out.splice(3, 0, { kind: 'ask', a: a.a })
    }
    return [...out, { kind: 'spin' }]
  }, [shown, anchor, heat, words, cat, good, f.saved, f.q, s.asks])
  const slip = slips[Math.min(at, slips.length - 1)],
    facing = !sheet && slip?.kind === 'place' ? slip.p.id : undefined
  const swipe = (i: number) => {
    setAt(i)
    const x = slips[i],
      to = x?.kind === 'place' && pin(x.p)
    if (to) lead(() => map.current?.go(to))
  }
  // coming back from a place leaves its card in front
  const last2 = useRef<string>(undefined)
  if (active) last2.current = active
  useEffect(() => {
    if (sheet || !last2.current) return
    const i = slips.findIndex((x) => x.kind === 'place' && x.p.id === last2.current)
    last2.current = undefined
    if (i >= 0) setAt(i)
  }, [sheet])

  const flip = () => {
    if (turn) return
    buzz([8, 60, 12])
    if (calm()) return setPeople(!people)
    setTurn('out')
    setTimeout(() => {
      setPeople((p) => !p)
      setTurn('in')
      setTimeout(() => setTurn(''), 430)
    }, 210)
  }

  const here = (at: XY) => {
    s.setYou(at)
    setTapping(false)
    setAsking(null)
    setGoto(false)
    map.current?.fit([
      at,
      ...s.places
        .map((p) => pin(p))
        .filter((x): x is XY => !!x)
        .sort((a, b) => km(at, a) - km(at, b))
        .slice(0, 4),
    ])
  }
  const find = async () => {
    if (busy) return
    setBusy(true)
    const r = await locate()
    setBusy(false)
    setGoto(false)
    if (r.ok) here(r.at)
    else setAsking({ why: r.why })
  }

  // ---- can't decide? tap the machine or shake the phone, and it picks somewhere close
  const [pickup, setPickup] = useState<{ stir: number; hop?: string; wave?: boolean; burst?: boolean; win?: Place }>({
      stir: 0,
    }),
    rolling = useRef(false),
    lastPick = useRef(''),
    listening = useRef(false),
    rollRef = useRef(() => {})
  const roll = () => {
    if (rolling.current || sheet) return
    const c = you ?? mid ?? start.at,
      pool = shown
        .filter((p) => p.id !== lastPick.current)
        .sort((a, b) => km(c, pin(a)!) - km(c, pin(b)!))
        .slice(0, tuned ? 16 : 9)
        .sort((a, b) => fit(b) - fit(a))
        .slice(0, tuned ? 6 : 9)
    if (!pool.length) return
    rolling.current = true
    const win = pool[Math.floor(Math.random() * pool.length)]
    lastPick.current = win.id
    if (!s.seen.includes('plate')) s.patch((p) => ({ seen: [...p.seen, 'plate'] }))
    if (calm()) {
      rolling.current = false
      return go('place-' + win.id)
    }
    lead(() =>
      map.current?.fit(
        pool.map((p) => pin(p)!),
        wide ? 330 : 390,
      ),
    )
    buzz([20, 40, 20, 40, 20])
    setPickup((x) => ({ stir: x.stir + 1, wave: true, win }))
    let t = 700
    const steps = 9
    for (let i = 0; i < steps; i++) {
      const to = i === steps - 1 ? win.id : pool[(i * 4 + 1) % pool.length].id
      setTimeout(() => {
        buzz(6)
        setPickup((x) => ({ ...x, hop: to, wave: false }))
      }, t)
      t += 70 + i * 22
    }
    setTimeout(() => {
      buzz([30, 30, 60])
      setPickup((x) => ({ ...x, burst: true }))
    }, t + 60)
    setTimeout(() => {
      rolling.current = false
      setPickup((x) => ({ stir: x.stir }))
      go('place-' + win.id)
    }, t + 1150)
  }
  rollRef.current = roll
  // introduce the machine once, then get out of the way
  const [hint, setHint] = useState(!s.seen.includes('plate') && s.joined)
  // a fresh profile: go to their side of town and point out the machine
  const was = useRef(s.onboarded)
  useEffect(() => {
    if (s.onboarded && !was.current) {
      const a = s.me.areas[0]
      if (a && AREA_AT[a] && !you) map.current?.go(AREA_AT[a], 0.95)
      if (!s.seen.includes('plate')) {
        setHint(true)
        setTimeout(() => setHint(false), 9000)
      }
    }
    was.current = s.onboarded
  }, [s.onboarded])
  useEffect(() => {
    if (hint) {
      const t = setTimeout(() => setHint(false), 9000)
      return () => clearTimeout(t)
    }
  }, [])
  const plate = () => {
    setHint(false)
    if (!listening.current) {
      listening.current = true
      void onShake(() => rollRef.current())
    }
    roll()
  }

  const p = active ? s.places.find((x) => x.id === active) : undefined,
    dist = p && you && pin(p) ? far(km(you, pin(p)!)).replace('About ', '') : p?.area
  const chrome = !sheet && !tapping,
    top = chrome || (wide && !tapping),
    foot = !pickup.win && chrome,
    left: CSSProperties = { left: wide ? (sheet ? RAIL + PANEL : RAIL) : 0 }
  useEffect(() => onBusy(!!pickup.win || tapping), [!!pickup.win, tapping])

  return (
    <div className="relative h-full overflow-hidden bg-(--map-land)">
      <h1 className="sr-only">Tindi, a food map of Bengaluru</h1>
      <p role="status" className="sr-only">
        {plural(shown.length, 'place')} on the {people ? 'people' : 'food'} map
      </p>

      <span aria-hidden className="map-sky pointer-events-none absolute inset-x-0 top-0 z-20 h-34" />
      {tapping && (
        <div
          role="status"
          className="solid solid-primary absolute inset-x-3 top-[max(12px,env(safe-area-inset-top))] z-30 mx-auto flex max-w-110 items-center gap-3 rounded-ctl py-1.5 pr-1.5 pl-5"
        >
          <span className="flex-1 font-semibold">Tap where you are</span>
          <Button look="inverse" small onClick={() => setTapping(false)}>
            Cancel
          </Button>
        </div>
      )}

      <div
        inert={!top}
        data-off={!top || undefined}
        className="chrome pointer-events-none absolute inset-x-0 top-0 z-30 pt-[max(12px,env(safe-area-inset-top))]"
        style={{ ...left, '--off': '-14px' } as CSSProperties}
      >
        <div className="flex items-center gap-2 px-4">
          <button
            type="button"
            onClick={() => {
              searchNow.on = true
              go('explore')
            }}
            className="press pointer-events-auto flex h-13 flex-1 items-center gap-2.5 rounded-ctl glass-frost px-4.5 text-left text-[17px] font-medium lg:max-w-100"
          >
            <MagnifyingGlassIcon size={22} weight="bold" aria-hidden className="shrink-0" />
            <span className="truncate text-muted-foreground">Dosa, date night, Karthik…</span>
          </button>
          {s.joined ? (
            <Round
              label={news ? `Activity, ${news} new` : 'Activity'}
              onClick={() => go('activity')}
              className="relative"
            >
              <BellIcon size={25} weight="fill" aria-hidden className={news ? 'swing text-primary' : ''} />
              {news > 0 && <Dot n={news} />}
            </Round>
          ) : (
            <Button className="pointer-events-auto h-13 px-5.5" onClick={() => s.setSheet({ kind: 'join' })}>
              Join
            </Button>
          )}
        </div>
        <div
          role="group"
          aria-label="What to show on the map"
          onPointerDown={grab}
          className="no-bar pointer-events-auto mt-2 flex gap-2 overflow-x-auto px-4 pt-0.5 pb-4"
        >
          <Pick
            on={people}
            onClick={flip}
            art={
              <span className="size-7.5">
                <Face look={LOOKS.farah} />
              </span>
            }
          >
            Who ate where
          </Pick>
          {MAP_KINDS.map((k) => (
            <Pick
              key={k}
              on={cat === k}
              onClick={() => {
                buzz(8)
                s.setFilters({ ...f, cat: cat === k ? undefined : k })
              }}
              art={<Dish kind={DOCK[k][1]} />}
            >
              {DOCK[k][0]}
            </Pick>
          ))}
          <Pick onClick={() => go('buzz')} art={<Art name="buzz" />}>
            Buzzing
          </Pick>
        </div>
      </div>

      <div className="map-blur absolute inset-0" data-on={turn === 'out' || undefined}>
        <CityMap
          ref={map}
          className="size-full"
          places={shown}
          active={active}
          onPick={(id) => {
            if (rolling.current) return
            if (id) go('place-' + id)
            else if (sheet && !wide) go('home')
          }}
          onMove={moved}
          you={you}
          onTap={tapping ? here : undefined}
          numbered={numbered}
          start={start}
          pad={pad}
          people={people && !numbered && !active ? eaten : undefined}
          words={words}
          quiet={sheet || tapping || !!turn || rolling.current}
          stir={pickup.stir}
          hop={pickup.hop}
          facing={facing}
          me={s.me.look}
          tag={
            p && (
              <span className="flex w-max max-w-66 items-baseline gap-2 rounded-ctl bg-foreground px-4 py-2 text-background shadow-float">
                <span className="title truncate text-[17px]">{p.name}</span>
                <span className="shrink-0 text-[14px] opacity-80">{dist}</span>
              </span>
            )
          }
        />
      </div>

      {pickup.win && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 z-40 grid justify-items-center gap-1 pb-[max(18px,env(safe-area-inset-bottom))]"
          style={left}
        >
          {pickup.burst ? <Burst name={pickup.win.name} /> : <span className="h-25" />}
          <span className={cn('block', pickup.wave && 'jiggle')}>
            <Machine dish={pickup.win.dish} turn={pickup.stir} />
          </span>
        </div>
      )}

      {chrome && !shown.length && (
        <div className="absolute inset-x-4 top-1/3 z-30 mx-auto max-w-90 rounded-tile glass-pane p-5 text-center">
          <p className="title text-xl">Nothing here matches</p>
          <p className="meta mt-1 mb-4">Clear the filter, or ask. Someone might know.</p>
          <div className="flex justify-center gap-2">
            <Button onClick={() => s.openComposer({ kind: 'ask' })}>Ask</Button>
            <Button look="outline" onClick={() => s.setFilters({})}>
              Clear
            </Button>
          </div>
        </div>
      )}

      <div
        inert={!foot}
        data-off={!foot || undefined}
        className={cn(
          'chrome map-fade pointer-events-none absolute inset-x-0 bottom-0 z-30',
          wide ? 'pb-1' : 'pb-[calc(max(10px,env(safe-area-inset-bottom))+66px)]',
        )}
        style={{ ...left, '--off': '18px' } as CSSProperties}
      >
        <p className="pointer-events-auto mb-2 px-4 text-[12px] leading-4 font-medium text-muted-foreground">
          <span className="map-name">
            {s.joined ? (
              <button type="button" onClick={() => s.setSheet({ kind: 'proto' })} className="underline">
                {LIVE ? 'About Tindi' : 'Sample people and opinions'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  s.onboarded && !LIVE ? s.patch(() => ({ joined: true })) : s.setSheet({ kind: 'join' })
                }
                className="underline"
              >
                {s.onboarded ? 'Signed out. Back to my account' : 'Just looking. Make a profile'}
              </button>
            )}{' '}
            ·{' '}
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">
              © OpenStreetMap
            </a>
          </span>
        </p>
        <div className="mb-2 flex items-center gap-2 px-4">
          {filter ? (
            <button
              type="button"
              onClick={() => s.setFilters({})}
              className="press solid solid-primary pointer-events-auto inline-flex h-12 items-center gap-2 rounded-ctl pr-3.5 pl-5 font-semibold"
            >
              <span className="truncate">{filter}</span>
              <XIcon size={18} aria-hidden />
              <span className="sr-only">Clear filters</span>
            </button>
          ) : (
            <button
              type="button"
              aria-label={`${spot}. Go somewhere else`}
              onClick={() => setGoto(true)}
              className="press title pointer-events-auto inline-flex h-12 items-center gap-1.5 rounded-ctl glass-frost pr-4 pl-4.5 text-[20px]"
            >
              <span className="truncate">{spot}</span>
              <CaretDownIcon size={15} weight="bold" aria-hidden className="shrink-0" />
            </button>
          )}
          <span className="flex-1" />
          <span className="relative flex">
            {hint && (
              <button
                type="button"
                onClick={plate}
                className="press pop pointer-events-auto solid solid-secondary absolute right-3 bottom-full mb-1.5 h-10 rounded-ctl rounded-br-[6px] whitespace-nowrap px-3.5 text-[14px] font-semibold"
                style={{ transformOrigin: '100% 100%' }}
              >
                Can't decide?
              </button>
            )}
            <button
              type="button"
              onClick={plate}
              aria-label="Can't decide? Let the machine pick somewhere for you"
              className={cn(float, 'size-13')}
            >
              <span className={cn('block size-14 -translate-y-0.5', pickup.wave && 'jiggle')}>
                <Art name="pick" />
              </span>
            </button>
          </span>
          <Round label="Use my current location" on={!!you} onClick={find}>
            <NavigationArrowIcon size={24} weight="fill" aria-hidden className={busy ? 'skeleton' : ''} />
          </Round>
          {wide && (
            <>
              <Round label="Zoom out" onClick={() => map.current?.zoom(1 / 1.6)}>
                <MinusIcon size={21} aria-hidden />
              </Round>
              <Round label="Zoom in" onClick={() => map.current?.zoom(1.6)}>
                <PlusIcon size={21} aria-hidden />
              </Round>
            </>
          )}
        </div>
        {slips.length > 0 && (
          <Deck slips={slips} at={Math.min(at, slips.length - 1)} onAt={swipe} from={you} wide={wide} onSpin={plate} />
        )}
      </div>
      {half && <span className="sr-only">Drag the sheet up to read more, or down to go back to the map</span>}

      {goto && (
        <Sheet open onClose={() => setGoto(false)} title="Go to">
          <Button className="w-full" onClick={find}>
            <NavigationArrowIcon size={19} weight="fill" aria-hidden />
            {busy ? 'Finding you…' : 'Where I am'}
          </Button>
          <ul className="mt-4 grid gap-2">
            {AREAS.map((a: Area) => (
              <li key={a}>
                <button
                  type="button"
                  onClick={() => {
                    setGoto(false)
                    map.current?.go(areaAt(a), 1)
                  }}
                  className="press flex h-13 w-full items-center justify-between gap-3 rounded-[20px] card px-4 text-left hover:bg-accent"
                >
                  <span className="title text-xl">{a}</span>
                  <span className="meta">{plural(s.places.filter((p) => p.area === a).length, 'place')}</span>
                </button>
              </li>
            ))}
          </ul>
        </Sheet>
      )}
      {asking && (
        <Sheet open onClose={() => setAsking(null)} title="Where are you?">
          {asking.why && (
            <div className="mb-5 flex items-center gap-4">
              <Plate mood="lost" className="w-26 shrink-0" />
              <p className="text-lg">{asking.why} Show Tindi yourself instead.</p>
            </div>
          )}
          <div className="grid gap-5">
            <Button
              onClick={() => {
                setAsking(null)
                setTapping(true)
              }}
            >
              Point to it on the map
            </Button>
            <fieldset className="m-0 min-w-0 border-0 p-0">
              <legend className="mb-2 p-0 font-semibold">Or start from an area</legend>
              <div className="flex flex-wrap gap-2">
                {AREAS.map((a) => (
                  <Chip key={a} onClick={() => here(areaAt(a))}>
                    {a}
                  </Chip>
                ))}
              </div>
            </fieldset>
            <p className="meta">Your location is only used on this page. Tindi doesn't save it or send it anywhere.</p>
          </div>
        </Sheet>
      )}
    </div>
  )
}
