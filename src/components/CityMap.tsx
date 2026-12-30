import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from 'react'
import { motion, useSpring, useTransform } from 'motion/react'
import { cn } from '../lib/cn'
import { buzz } from '../lib/feel'
import { KIND, kindOf, type Person, type Place } from '../lib/data'
import { AREA_AT, BOUNDS, pin, type XY } from '../lib/geo'
import type { Look } from '../lib/look'
import map from '../lib/map.json'
import { drawStreets, inks } from '../lib/streets'
import { Art } from './Art'
import { Character, Face, lookOf } from './Character'

/* A quiet street map with loud things on it. Streets are painted on a canvas; everything else is an ordinary button above it.
   Two layers share the same spots: food (a sticker per place) and people (whoever has eaten there, with what they said). */

const TREES: XY[] = [
  { x: -138, y: -101 },
  { x: -197, y: 179 },
  { x: -227, y: -292 },
]

/** A dish cut out like a sticker. The white edge is part of the picture. */
export const Sticker = ({ p, className }: { p: Pick<Place, 'dish'>; className?: string }) => (
  <Art name={`s-${p.dish}`} className={className} />
)

type View = { x: number; y: number; k: number }
export type MapHandle = {
  go: (at: XY, k?: number) => void
  fit: (pts: XY[], bottom?: number) => void
  zoom: (by: number) => void
}

/** The street layer. It is painted a little larger than the window and slid along, then repainted when you pause or reach its edge. */
function Streets({ v, w, h }: { v: View; w: number; h: number }) {
  const ref = useRef<HTMLCanvasElement>(null),
    was = useRef<View | null>(null),
    t = useRef(0),
    M = 110,
    now = useRef(v)
  now.current = v
  const paint = useCallback(() => {
    const el = ref.current,
      c = el?.getContext('2d')
    if (!el || !c || !w) return
    const d = Math.min(2, window.devicePixelRatio || 1),
      W = Math.round((w + M * 2) * d),
      H = Math.round((h + M * 2) * d)
    if (el.width !== W || el.height !== H) {
      el.width = W
      el.height = H
    }
    drawStreets(c, w + M * 2, h + M * 2, now.current, d, inks(el))
    was.current = now.current
    el.style.transform = 'none'
  }, [w, h])
  useLayoutEffect(() => {
    was.current = null
  }, [w, h])
  useLayoutEffect(() => {
    const a = was.current,
      el = ref.current
    clearTimeout(t.current)
    if (!a || !el) return paint()
    const s = v.k / a.k,
      dx = (a.x - v.x) * v.k,
      dy = (a.y - v.y) * v.k
    if (Math.max(Math.abs(dx), Math.abs(dy)) > M * 0.95 || s > 1.7 || s < 0.75) return paint()
    if (s === 1 && !dx && !dy) return
    el.style.transform = `translate(${dx}px, ${dy}px) scale(${s})`
    t.current = window.setTimeout(paint, 110)
  }, [v, paint])
  useEffect(() => {
    const o = new MutationObserver(paint)
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-shade'] })
    document.fonts?.load("600 12px 'Anek Latin'").then(paint, () => {})
    return () => {
      o.disconnect()
      clearTimeout(t.current)
    }
  }, [paint])
  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute max-w-none"
      style={{ left: -M, top: -M, width: w + M * 2, height: h + M * 2 }}
    />
  )
}

/** Whoever has eaten at a place: one face in a ring, or a pill of up to three. */
function Faces({ who, big, p }: { who: Person[]; big?: boolean; p: Place }) {
  const s = big ? 60 : who.length > 1 ? 40 : 48
  return (
    <span className="relative flex items-center rounded-full bg-surface p-[3px] shadow-float">
      {who.slice(0, 3).map((w, i) => (
        <span key={w.id} className={cn('block', i && '-ml-2.5')} style={{ width: s, height: s, zIndex: 3 - i }}>
          <Face look={lookOf(w)} />
        </span>
      ))}
      <Sticker p={p} className="absolute -bottom-3 -left-3.5 size-10" />
      {who.length > 3 && (
        <span className="absolute -right-1 -bottom-1.5 rounded-full bg-foreground px-1.5 text-[12px] leading-4.5 font-bold text-background">
          +{who.length - 3}
        </span>
      )}
    </span>
  )
}

const LOUD = [
  'bg-primary text-primary-foreground',
  'field-peach',
  'bg-secondary text-secondary-foreground',
  'bg-foreground text-background',
  'field-blue',
]
export type Said = { who: Person; text: string }
/** Something a member said, slapped on the map like a sticker. */
function Bubble({ said, seed, up, left }: { said: Said; seed: number; up: number; left: boolean }) {
  const first = said.text.split(/(?<=[.!?])\s/)[0]
  return (
    <span
      className="pop pointer-events-none absolute z-25 block w-max max-w-46"
      style={{
        bottom: up,
        [left ? 'right' : 'left']: -22,
        rotate: `${[-4, 3, -2, 4, -3][seed % 5]}deg`,
        transformOrigin: left ? 'calc(100% - 22px) 100%' : '22px 100%',
      }}
    >
      <span
        className={cn(
          'shout block rounded-[18px] px-3 py-2 text-[14px] leading-[1.15] shadow-float',
          LOUD[seed % LOUD.length],
          left ? 'rounded-br-[5px]' : 'rounded-bl-[5px]',
        )}
      >
        <span className="line-clamp-2">{first}</span>
      </span>
    </span>
  )
}

/** Drag up or down along either edge of the screen to zoom with one thumb. The edge bulges towards your finger. */
function Bulge({ at }: { at: { side: 'l' | 'r'; y: number } | null }) {
  const y = useSpring(at?.y ?? 300, { stiffness: 520, damping: 30 }),
    w = useSpring(0, { stiffness: 480, damping: 24 })
  useEffect(() => {
    if (at) {
      if (w.get() < 1) y.jump(at.y)
      else y.set(at.y)
      w.set(30)
    } else w.set(0)
  }, [at, w, y])
  const d = useTransform(
    [y, w],
    ([c, x]: number[]) => `M0 ${c - 92}C0 ${c - 44} ${x} ${c - 40} ${x} ${c}C${x} ${c + 40} 0 ${c + 44} 0 ${c + 92}Z`,
  )
  const side = useRef<'l' | 'r'>('r')
  if (at) side.current = at.side
  return (
    <svg
      aria-hidden
      className={cn(
        'pointer-events-none absolute inset-y-0 z-40 h-full w-12 overflow-visible',
        side.current === 'l' ? 'left-0' : 'right-0 -scale-x-100',
      )}
    >
      <motion.path d={d} fill="var(--foreground)" />
    </svg>
  )
}

/** The place you picked stands up on a lit spot, with its name underneath. */
const Chosen = ({ p, tag }: { p: Place; tag: ReactNode }) => (
  <span className="absolute top-0 left-0 block">
    <span aria-hidden className="spot absolute top-6 left-0 h-9 w-22 -translate-1/2" />
    <motion.span
      initial={{ scale: 0.6, x: '-50%', y: '-50%' }}
      animate={{ scale: 1, x: '-50%', y: '-58%' }}
      transition={{ type: 'spring', stiffness: 380, damping: 15 }}
      style={{ transformOrigin: '50% 90%' }}
      className="absolute block size-24"
    >
      <span aria-hidden className="ground absolute inset-x-[16%] bottom-[1%] h-[18%]" />
      <Sticker p={p} className="relative size-full" />
    </motion.span>
    <span className="pop absolute top-12 left-0 block -translate-x-1/2" style={{ transformOrigin: '50% 0' }}>
      {tag}
    </span>
  </span>
)

type Mark = { p: Place; at: XY; n: number; full: boolean; dx: number; dy: number; side?: 'r' | 'l' | 'b' }
type Box = [number, number, number, number]
const LABEL = "600 13px 'Anek Latin'",
  widths = new Map<string, number>()
let pen: CanvasRenderingContext2D | null | undefined
/** How wide a name really is on the map. Remembered once the font has arrived. */
function wideOf(t: string) {
  const w = widths.get(t)
  if (w) return w
  pen ??= document.createElement('canvas').getContext('2d')
  if (!pen) return t.length * 7.2
  pen.font = LABEL + ", 'Segoe UI', sans-serif"
  const n = pen.measureText(t).width
  if (document.fonts?.check(LABEL)) widths.set(t, n)
  return n
}
/** Who gets a drawing, who waits as a dot, and which side each name fits on, so that no name ever lies over another name, a drawing or a dot.
    Area names go last and step up or down to find room, or stay away. Depends on zoom only, so nothing flickers while you drag. */
function arrange(
  pins: { p: Place; at: XY }[],
  k: number,
  size: number,
  people: boolean,
  active?: string,
  you?: XY,
  facing?: string,
): { marks: Mark[]; areas: { n: string; at: XY; dy: number }[] } {
  const boxes: Box[] = [],
    s = size,
    hit = (b: Box, m = 2) => boxes.some((o) => b[0] < o[2] + m && b[2] > o[0] - m && b[1] < o[3] + m && b[3] > o[1] - m)
  const all: Mark[] = pins.map((q, i) => ({ ...q, n: i + 1, full: false, dx: 0, dy: 0 })),
    order = [...all].sort(
      (a, b) =>
        Number(b.p.id === active) - Number(a.p.id === active) || Number(b.p.id === facing) - Number(a.p.id === facing),
    ),
    on: Mark[] = []
  for (const m of order) {
    m.full = on.every((o) => Math.hypot(o.at.x - m.at.x, o.at.y - m.at.y) * k > s * (o.p.id === active ? 1.15 : 0.72))
    if (m.full) on.push(m)
  }
  // a dot never sits on a drawing: it steps out to the edge
  for (const m of all)
    if (!m.full)
      for (const o of on) {
        const r = (o.p.id === active ? 48 : s / 2) + (people ? 18 : 6),
          x = (m.at.x - o.at.x) * k + m.dx,
          y = (m.at.y - o.at.y) * k + m.dy,
          d = Math.hypot(x, y)
        if (d < r) {
          const a = d < 1 ? m.n : Math.atan2(y, x)
          m.dx += Math.cos(a) * r - x
          m.dy += Math.sin(a) * r - y
        }
      }
  for (const m of all) {
    const x = m.at.x * k + m.dx,
      y = m.at.y * k + m.dy,
      r = m.full ? s * 0.46 : 8
    if (m.p.id === active) {
      const w = Math.min(264, wideOf(m.p.name) * 1.25 + 90) / 2
      boxes.push([x - 44, y - 50, x + 44, y + 30], [x - w, y + 26, x + w, y + 70])
    } else boxes.push([x - r, y - r, x + r, y + r + (m.full ? 4 : 0)])
  }
  if (you) boxes.push([you.x * k - 26, you.y * k - 54, you.x * k + 26, you.y * k + 4])
  for (const m of on) {
    const x = m.at.x * k,
      y = m.at.y * k,
      r = s / 2 + 1,
      w = wideOf(m.p.name) + 4
    if (m.p.id === active) continue
    const under = people ? s / 2 + 5 : s * 0.46 + 7
    for (const [side, b] of [
      ...(people
        ? []
        : ([
            ['r', [x + r, y - 8, x + r + w, y + 8]],
            ['l', [x - r - w, y - 8, x - r, y + 8]],
          ] as const)),
      ['b', [x - w / 2, y + under, x + w / 2, y + under + 16]],
    ] as const)
      if (!hit([...b] as Box)) {
        m.side = side
        boxes.push([...b] as Box)
        break
      }
  }
  const areas: { n: string; at: XY; dy: number }[] = []
  for (const [id, at] of Object.entries(AREA_AT)) {
    const n = id === 'Central Bengaluru' ? 'MG Road' : id,
      w = (wideOf(n.toUpperCase()) + n.length) / 2
    for (const dy of [0, -18, 18, -34, 34, -50, 50]) {
      const b: Box = [at.x * k - w, at.y * k + dy - 8, at.x * k + w, at.y * k + dy + 8]
      if (!hit(b, 4)) {
        boxes.push(b)
        areas.push({ n, at, dy })
        break
      }
    }
  }
  return { marks: all, areas }
}

export function CityMap({
  places,
  active,
  onPick,
  you,
  onTap,
  ref,
  pad = { t: 0, b: 0 },
  className,
  start,
  numbered,
  onMove,
  people,
  words,
  quiet,
  stir = 0,
  hop,
  facing,
  tag,
  me,
}: {
  /** Who has eaten where. When given, faces stand on the map instead of food. */
  people?: Record<string, Person[]>
  words?: (p: Place) => Said | undefined
  quiet?: boolean
  stir?: number
  hop?: string
  /** The place whose card is in front. */ facing?: string
  /** The name plate under the chosen place. */ tag?: ReactNode
  me?: Look
  places: Place[]
  active?: string
  onPick?: (id?: string) => void
  you?: XY
  onTap?: (at: XY) => void
  ref?: Ref<MapHandle>
  pad?: { t: number; b: number; l?: number }
  className?: string
  start?: { at: XY; k: number }
  numbered?: boolean
  onMove?: (middle: XY, k: number) => void
}) {
  const box = useRef<HTMLDivElement>(null),
    [size, setSize] = useState({ w: 0, h: 0 }),
    [v, setV] = useState<View>({ x: 0, y: 0, k: 0 }),
    now = useRef(v),
    raf = useRef(0)
  now.current = v
  const pins = useMemo(
    () => places.map((p) => ({ p, at: pin(p)! })).filter((x) => x.at && (!people || people[x.p.id]?.length)),
    [places, people],
  )
  const clamp = useCallback(
    (n: View): View => ({
      k: Math.min(5, Math.max(Math.max(size.w, size.h) / 2700, n.k)),
      x: Math.min(BOUNDS.x1, Math.max(BOUNDS.x0, n.x)),
      y: Math.min(BOUNDS.y1, Math.max(BOUNDS.y0, n.y)),
    }),
    [size],
  )

  const fly = useCallback(
    (to: View) => {
      const a = now.current,
        b = clamp(to),
        t0 = performance.now()
      cancelAnimationFrame(raf.current)
      if (!a.k || matchMedia('(prefers-reduced-motion: reduce)').matches) return setV(b)
      const step = (t: number) => {
        const u = Math.min(1, (t - t0) / 260),
          e = 1 - (1 - u) ** 3
        setV({ x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, k: a.k * (b.k / a.k) ** e })
        if (u < 1) raf.current = requestAnimationFrame(step)
      }
      raf.current = requestAnimationFrame(step)
    },
    [clamp],
  )
  const fit = useCallback(
    (pts: XY[], bottom = pad.b) => {
      if (!pts.length || !size.w) return
      const xs = pts.map((p) => p.x),
        ys = pts.map((p) => p.y),
        w = Math.max(...xs) - Math.min(...xs),
        h = Math.max(...ys) - Math.min(...ys),
        l = pad.l ?? 0
      const k = Math.min(
        1.6,
        (size.w - l - 110) / Math.max(w, 60),
        Math.max(80, size.h - pad.t - bottom - 60) / Math.max(h, 60),
      )
      fly({
        k,
        x: (Math.max(...xs) + Math.min(...xs)) / 2 - l / 2 / k,
        y: (Math.max(...ys) + Math.min(...ys)) / 2 + (bottom - pad.t) / 2 / k,
      })
    },
    [size, fly, pad.t, pad.b, pad.l],
  )
  const goTo = useCallback(
    (at: XY, k = Math.max(now.current.k, 0.95)) =>
      fly({ k, x: at.x - (pad.l ?? 0) / 2 / k, y: at.y + (pad.b - pad.t) / 2 / k }),
    [fly, pad.t, pad.b, pad.l],
  )
  useImperativeHandle(ref, () => ({ go: goTo, fit, zoom: (by) => fly({ ...now.current, k: now.current.k * by }) }), [
    goTo,
    fit,
    fly,
  ])

  useLayoutEffect(() => {
    const el = box.current!,
      ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => {
      ro.disconnect()
      cancelAnimationFrame(raf.current)
    }
  }, [])
  const ready = useRef(false)
  useEffect(() => {
    if (!size.w || ready.current) return
    ready.current = true
    if (start)
      setV(
        clamp({
          k: start.k,
          x: start.at.x - (pad.l ?? 0) / 2 / start.k,
          y: start.at.y + (pad.b - pad.t) / 2 / start.k,
        }),
      )
    else fit(pins.map((q) => q.at))
  }, [size, start, fit, pins, clamp, pad.t, pad.b, pad.l])
  // tell the screen which part of town is in the middle, once the map comes to rest
  const moved2 = useRef(onMove)
  moved2.current = onMove
  useEffect(() => {
    if (!v.k) return
    const t = setTimeout(
      () => moved2.current?.({ x: v.x + (pad.l ?? 0) / 2 / v.k, y: v.y - (pad.b - pad.t) / 2 / v.k }, v.k),
      140,
    )
    return () => clearTimeout(t)
  }, [v, pad.t, pad.b, pad.l])

  // one finger or mouse drags, two fingers pinch, the wheel zooms towards the pointer
  const ptr = useRef(new Map<number, XY>()),
    moved = useRef(0)
  const local = (e: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const world = (s: XY, w = now.current): XY => ({
    x: w.x + (s.x - size.w / 2) / w.k,
    y: w.y + (s.y - size.h / 2) / w.k,
  })
  const zoomAt = (s: XY, k: number) => {
    const a = now.current,
      at = world(s),
      n = clamp({ ...a, k })
    setV(clamp({ k: n.k, x: at.x - (s.x - size.w / 2) / n.k, y: at.y - (s.y - size.h / 2) / n.k }))
  }
  const zoomRef = useRef(zoomAt)
  zoomRef.current = zoomAt
  useEffect(() => {
    const el = box.current!,
      f = (e: WheelEvent) => {
        e.preventDefault()
        cancelAnimationFrame(raf.current)
        zoomRef.current(
          local(e),
          now.current.k * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * (e.ctrlKey ? 0.012 : 0.004)),
        )
      }
    el.addEventListener('wheel', f, { passive: false })
    return () => el.removeEventListener('wheel', f)
  }, [])

  const born = useRef(0),
    layer = useRef<unknown>(null)
  if (layer.current !== people || !born.current) {
    layer.current = people
    born.current = performance.now()
  }
  const on2 = (p: XY): XY => ({ x: (p.x - v.x) * v.k + size.w / 2, y: (p.y - v.y) * v.k + size.h / 2 })
  const at = (p: XY): CSSProperties => {
    const s = on2(p)
    return { transform: `translate(${s.x}px, ${s.y}px)` }
  }
  const seen = (p: XY, m = 150) => {
    const { x, y } = on2(p)
    return x > -m && y > -m && x < size.w + m && y < size.h + m
  }
  const px = people ? 56 : v.k < 0.55 ? 48 : v.k < 1 ? 58 : 66,
    [font, setFont] = useState(false),
    { marks, areas } = useMemo(
      () => (v.k ? arrange(pins, v.k, px, !!people, active, you, facing) : { marks: [], areas: [] }),
      [pins, v.k, px, people, active, you, facing, font],
    )
  useEffect(() => {
    document.fonts?.load(LABEL).then(
      () => setFont(true),
      () => {},
    )
  }, [])
  /** The place nearest to a tap, so small dots don't need a careful finger. */
  const near = (s: XY) => {
    const d = pins
      .map((q) => {
        const c = on2(q.at)
        return { id: q.p.id, d: Math.hypot(c.x - s.x, c.y - s.y) }
      })
      .sort((a, b) => a.d - b.d)[0]
    return d && d.d < 30 ? d.id : undefined
  }

  // now and then somebody speaks. Never while a sheet is open, a finger is down, or motion is turned off for good reason
  const [talk, setTalk] = useState<Record<string, 'l' | 'r'>>({}),
    beat = useRef(0),
    look2 = useRef({ marks, v, size, pad, words })
  look2.current = { marks, v, size, pad, words }
  useEffect(() => {
    if (quiet || !v.k) return setTalk({})
    const say = () => {
      if (document.hidden || ptr.current.size) return
      const { marks, v, size, pad, words } = look2.current,
        spots = marks
          .filter((m) => m.full && words?.(m.p))
          .map((m) => ({ id: m.p.id, x: (m.at.x - v.x) * v.k + size.w / 2, y: (m.at.y - v.y) * v.k + size.h / 2 }))
          .filter((m) => m.x > (pad.l ?? 0) + 40 && m.x < size.w - 40 && m.y > pad.t + 60 && m.y < size.h - pad.b)
      const all = marks
        .filter((m) => m.full)
        .map((m) => ({ id: m.p.id, x: (m.at.x - v.x) * v.k + size.w / 2, y: (m.at.y - v.y) * v.k + size.h / 2 }))
      // the bubble opens to whichever side has nothing standing in it
      const free = (m: { id: string; x: number; y: number }, a: number, b: number) =>
        m.x + a > (pad.l ?? 0) + 4 &&
        m.x + b < size.w - 4 &&
        all.every((o) => o.id === m.id || o.x < m.x + a - 24 || o.x > m.x + b + 24 || o.y > m.y - 6 || o.y < m.y - 104)
      const pool = spots
        .map((m) => ({
          ...m,
          side: free(m, -22, 165) ? ('r' as const) : free(m, -165, 22) ? ('l' as const) : undefined,
        }))
        .filter((m) => m.side)
      const out: typeof pool = []
      for (let i = 0; i < pool.length && out.length < (people ? 2 : 1); i++) {
        const m = pool[(beat.current + i) % pool.length]
        if (out.every((o) => Math.abs(o.y - m.y) > 84 || Math.abs(o.x - m.x) > 200)) out.push(m)
      }
      beat.current++
      setTalk(Object.fromEntries(out.map((o) => [o.id, o.side!])))
    }
    const a = setTimeout(say, 900),
      b = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : setInterval(say, 4200)
    return () => {
      clearTimeout(a)
      clearInterval(b)
    }
  }, [quiet, people, !!v.k, places])

  const [edge, setEdge] = useState<{ side: 'l' | 'r'; y: number } | null>(null),
    grip = useRef<{ y: number; k: number; tick: number } | null>(null),
    flick = useRef<{ x: number; y: number; t: number }[]>([])
  const letGo = (e: { pointerId: number }) => {
    const last = ptr.current.size === 1
    ptr.current.delete(e.pointerId)
    if (grip.current) {
      grip.current = null
      setEdge(null)
      return
    }
    const h = flick.current,
      a = h[0],
      z = h[h.length - 1]
    flick.current = []
    if (
      !last ||
      !a ||
      z.t - a.t < 8 ||
      performance.now() - z.t > 60 ||
      moved.current < 12 ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    let vx = ((z.x - a.x) / (z.t - a.t)) * 16,
      vy = ((z.y - a.y) / (z.t - a.t)) * 16
    if (Math.hypot(vx, vy) < 3) return
    const step = () => {
      vx *= 0.93
      vy *= 0.93
      const n = now.current
      setV(clamp({ ...n, x: n.x - vx / n.k, y: n.y - vy / n.k }))
      if (Math.hypot(vx, vy) > 0.4) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }

  return (
    <div
      ref={box}
      role="application"
      aria-label="Map of Bengaluru. Arrow keys move it, plus and minus zoom."
      tabIndex={0}
      className={cn(
        'map relative overflow-hidden select-none focus-visible:-outline-offset-4 touch-none cursor-grab active:cursor-grabbing',
        onTap && 'cursor-crosshair',
        className,
      )}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return
        const d = 70 / v.k,
          m: Record<string, View> = {
            ArrowLeft: { ...v, x: v.x - d },
            ArrowRight: { ...v, x: v.x + d },
            ArrowUp: { ...v, y: v.y - d },
            ArrowDown: { ...v, y: v.y + d },
            '+': { ...v, k: v.k * 1.4 },
            '=': { ...v, k: v.k * 1.4 },
            '-': { ...v, k: v.k / 1.4 },
          }
        if (m[e.key]) {
          e.preventDefault()
          fly(m[e.key])
        } else if (e.key === 'Enter' && onTap) onTap({ x: v.x, y: v.y - (pad.b - pad.t) / 2 / v.k })
      }}
      onPointerDown={(e) => {
        cancelAnimationFrame(raf.current)
        if (!ptr.current.size) {
          moved.current = 0
          flick.current = []
        }
        const s = local(e)
        ptr.current.set(e.pointerId, s)
        if (
          e.pointerType === 'touch' &&
          ptr.current.size === 1 &&
          (s.x < 20 || s.x > size.w - 20) &&
          !(e.target as Element).closest('button')
        ) {
          grip.current = { y: s.y, k: now.current.k, tick: 0 }
          setEdge({ side: s.x < 20 ? 'l' : 'r', y: s.y })
          e.currentTarget.setPointerCapture(e.pointerId)
          buzz(6)
        }
      }}
      onDoubleClick={(e) => {
        if ((e.target as Element).closest('button')) return
        const s = local(e),
          at = world(s),
          k = now.current.k * 1.8
        fly({ k, x: at.x - (s.x - size.w / 2) / k, y: at.y - (s.y - size.h / 2) / k })
      }}
      onPointerMove={(e) => {
        const p = ptr.current,
          was = p.get(e.pointerId)
        if (!was) return
        if (grip.current) {
          const s = local(e),
            g = grip.current,
            d = g.y - s.y
          moved.current = 99
          setEdge((x) => x && { ...x, y: s.y })
          setV(clamp({ ...now.current, k: g.k * Math.exp(d / 130) }))
          const n = Math.round(d / 18)
          if (n !== g.tick) {
            g.tick = n
            buzz(4)
          }
          return
        }
        const is = local(e),
          other = [...p].find(([i]) => i !== e.pointerId)?.[1]
        moved.current += Math.hypot(is.x - was.x, is.y - was.y)
        if (moved.current > 5 && !e.currentTarget.hasPointerCapture(e.pointerId))
          e.currentTarget.setPointerCapture(e.pointerId)
        if (other) {
          const d0 = Math.hypot(was.x - other.x, was.y - other.y),
            d1 = Math.hypot(is.x - other.x, is.y - other.y)
          zoomAt({ x: (is.x + other.x) / 2, y: (is.y + other.y) / 2 }, now.current.k * (d1 / Math.max(d0, 1)))
        } else if (moved.current > 5) {
          const a = now.current
          setV(clamp({ ...a, x: a.x - (is.x - was.x) / a.k, y: a.y - (is.y - was.y) / a.k }))
          flick.current = [...flick.current.slice(-4), { ...is, t: performance.now() }]
        }
        p.set(e.pointerId, is)
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onPointerLeave={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) ptr.current.delete(e.pointerId)
      }}
      onClick={(e) => {
        if (moved.current > 5 || (e.target as Element).closest('button')) return
        if (onTap) return onTap(world(local(e)))
        onPick?.(near(local(e)))
      }}
    >
      {v.k > 0 && (
        <>
          <Streets v={v} w={size.w} h={size.h} />
          {you && (
            <span
              aria-hidden
              className="map-ring pointer-events-none absolute top-0 left-0 rounded-full"
              style={{ ...at({ x: you.x - 100, y: you.y - 100 }), width: 200 * v.k, height: 200 * v.k }}
            />
          )}
          {v.k < 2 &&
            areas.map(
              ({ n, at: p, dy }) =>
                seen(p) && (
                  <span key={n} aria-hidden className="map-area absolute top-0 left-0" style={at(p)}>
                    <span
                      className="block -translate-1/2 text-[13px] font-semibold tracking-[0.07em] whitespace-nowrap uppercase"
                      style={{ marginTop: dy }}
                    >
                      {n}
                    </span>
                  </span>
                ),
            )}
          {v.k > 0.7 &&
            TREES.map(
              (p, i) =>
                seen(p) && (
                  <span key={i} aria-hidden className="absolute top-0 left-0" style={at(p)}>
                    <span className="absolute bottom-2.5 left-0 block -translate-x-1/2">
                      <Art name="tree" className="h-11 w-auto max-w-none" />
                    </span>
                  </span>
                ),
            )}
          {v.k > 1.3 &&
            map.stations.map(([n, x, y]) => {
              const p = { x: +x, y: +y }
              return (
                seen(p) && (
                  <span key={n} aria-hidden className="absolute top-0 left-0" style={at(p)}>
                    <span className="absolute grid size-4 -translate-1/2 place-items-center rounded-[5px] bg-secondary text-[10px] leading-none font-bold text-secondary-foreground">
                      M
                    </span>
                  </span>
                )
              )
            })}
          {marks.map(({ p, at: g, n, full, side, dx, dy }, i) => {
            const on = p.id === active,
              who = people?.[p.id],
              q = talk[p.id] && !on && !quiet ? words?.(p) : undefined,
              size = who ? 56 : px,
              big = facing === p.id && !who
            if (!seen(g)) return null
            const badge = numbered && (
              <span className="absolute -top-1.5 -left-1.5 z-10 grid size-6 place-items-center rounded-full bg-foreground text-[13px] leading-none font-bold text-background shadow-float">
                {n}
              </span>
            )
            const face = !full ? (
              <span
                className={cn(
                  'pop grid place-items-center rounded-full border-2 font-bold shadow-float',
                  numbered
                    ? 'size-6 border-background bg-foreground text-[13px] leading-none text-background'
                    : 'size-4 border-paper',
                )}
                style={numbered ? undefined : { background: KIND[kindOf(p)] }}
              >
                {numbered && n}
              </span>
            ) : who ? (
              <>
                <Faces who={who} p={p} />
                {badge}
              </>
            ) : (
              <>
                {facing === p.id && <span aria-hidden className="spot absolute -bottom-[16%] h-[34%] w-[92%]" />}
                <span aria-hidden className="ground absolute -bottom-[7%] h-[26%] w-[78%]" />
                <Sticker p={p} className="absolute inset-0" />
                {badge}
              </>
            )
            return (
              <span
                key={p.id}
                className={cn(
                  'absolute top-0 left-0',
                  onTap && 'pointer-events-none opacity-45',
                  on ? 'z-20' : q || hop === p.id || facing === p.id ? 'z-18' : full ? 'z-10' : 'z-15',
                )}
                style={at({ x: g.x + dx / v.k, y: g.y + dy / v.k })}
              >
                {on && tag ? (
                  <Chosen p={p} tag={tag} />
                ) : (
                  <button
                    type="button"
                    aria-label={
                      (numbered ? `${n}. ` : '') +
                      (who ? `${who.map((w) => w.name.split(' ')[0]).join(', ')} at ` : '') +
                      p.name
                    }
                    aria-pressed={on}
                    onClick={() => {
                      buzz(8)
                      onPick?.(p.id)
                    }}
                    className={cn('absolute grid -translate-1/2 place-items-center', full ? 'press' : '')}
                    style={full ? { width: who ? undefined : size, height: size } : { width: 26, height: 26 }}
                  >
                    <span
                      key={(who ? 'p' : 'f') + full}
                      className="pop relative grid size-full place-items-center"
                      style={{ '--i': performance.now() - born.current < 700 ? Math.min(i, 14) : 0 } as CSSProperties}
                    >
                      <span
                        key={stir}
                        className={cn(
                          'relative grid size-full place-items-center transition-[scale] duration-150',
                          stir > 0 && 'jiggle',
                          (hop === p.id || (facing === p.id && !hop)) && 'scale-140',
                        )}
                      >
                        {face}
                      </span>
                    </span>
                  </button>
                )}
                {!on && side && (
                  <span
                    aria-hidden
                    className={cn(
                      'map-name pointer-events-none absolute text-[13px] leading-4 font-semibold whitespace-nowrap',
                      side === 'r'
                        ? '-translate-y-1/2'
                        : side === 'l'
                          ? '-translate-x-full -translate-y-1/2'
                          : '-translate-x-1/2',
                    )}
                    style={
                      side === 'r'
                        ? { left: size / 2 + (big ? 16 : 3) }
                        : side === 'l'
                          ? { left: -size / 2 - (big ? 16 : 3) }
                          : { top: who ? size / 2 + 6 : size * (big ? 0.8 : 0.46) + 7 }
                    }
                  >
                    {p.name}
                  </span>
                )}
                {q && full && <Bubble key={'q' + p.id} said={q} seed={i} up={size / 2 + 8} left={talk[p.id] === 'l'} />}
              </span>
            )
          })}
          {you && seen(you) && (
            <span className="pointer-events-none absolute top-0 left-0 z-15" style={at(you)}>
              <span className="absolute bottom-0 left-0 block w-19 -translate-x-1/2 translate-y-1">
                <Character stand look={lookOf({ id: 'you', look: me })} className="cutout" />
              </span>
              <span className="sr-only">You are here</span>
            </span>
          )}
        </>
      )}
      <Bulge at={edge} />
    </div>
  )
}
