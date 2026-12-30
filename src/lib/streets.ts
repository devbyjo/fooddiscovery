import M from './map.json'
import S from './streets.json'
import { resolve, text } from './color'

/* Bengaluru's real streets, lakes and parks, © OpenStreetMap contributors (ODbL).
   Everything is cut into square tiles, so drawing only touches what is on screen. */

type Shape = { p: Int32Array; x0: number; y0: number; x1: number; y1: number }
type Tile = Shape & { all: Shape[]; path?: Path2D }
type Layer = { tiles: Tile[]; closed: boolean }

function unpack(b64: string): Shape[] {
  const s = atob(b64),
    n = s.length
  let i = 0,
    x = 0,
    y = 0
  const v = () => {
    let r = 0,
      sh = 0,
      b
    do {
      b = s.charCodeAt(i++)
      r |= (b & 127) << sh
      sh += 7
    } while (b & 128 && i < n)
    return (r >>> 1) ^ -(r & 1)
  }
  const out: Shape[] = []
  for (let c = v(); c > 0; c--) {
    const p = new Int32Array(v() * 2),
      q: Shape = { p, x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }
    for (let j = 0; j < p.length; j += 2) {
      x += v()
      y += v()
      p[j] = x
      p[j + 1] = y
      q.x0 = Math.min(q.x0, x)
      q.x1 = Math.max(q.x1, x)
      q.y0 = Math.min(q.y0, y)
      q.y1 = Math.max(q.y1, y)
    }
    out.push(q)
  }
  return out
}
function layer(b64: string, size: number, closed = false): Layer {
  const m = new Map<string, Tile>(),
    z = size * S.step
  for (const q of unpack(b64)) {
    const k = Math.floor((q.x0 + q.x1) / 2 / z) + ',' + Math.floor((q.y0 + q.y1) / 2 / z),
      t = m.get(k)
    if (t) {
      t.all.push(q)
      t.x0 = Math.min(t.x0, q.x0)
      t.y0 = Math.min(t.y0, q.y0)
      t.x1 = Math.max(t.x1, q.x1)
      t.y1 = Math.max(t.y1, q.y1)
    } else m.set(k, { ...q, all: [q] })
  }
  return { tiles: [...m.values()], closed }
}
const pathOf = (t: Tile, closed: boolean) => {
  if (t.path) return t.path
  const d = new Path2D()
  for (const { p } of t.all) {
    d.moveTo(p[0] / S.step, p[1] / S.step)
    for (let j = 2; j < p.length; j += 2) d.lineTo(p[j] / S.step, p[j + 1] / S.step)
    if (closed) d.closePath()
  }
  return (t.path = d)
}

type World = { roads: Layer[]; water: Layer; parks: Layer; rail: Layer; metro: Path2D[] }
let world: World | undefined
const load = (): World =>
  (world ??= {
    roads: S.roads.map((r, i) => layer(r, i === 4 ? 90 : 220)),
    water: layer(S.water, 260, true),
    parks: layer(S.parks, 260, true),
    rail: layer(S.rail, 400),
    metro: Object.values(M.metro).map((d) => new Path2D(d)),
  })

type Inks = Record<
  'land' | 'park' | 'water' | 'rail' | 'metro' | 'edge' | 'text' | 'waterText' | 'parkText' | 'halo',
  string
> & { road: string[] }
/** The map's colours, from styles/themes.css. A canvas can't follow CSS variables by itself, so they are read each time it is painted. */
export function inks(el: HTMLElement): Inks {
  const v = (n: string) => text(resolve(el, `var(--map-${n})`))
  return {
    land: v('land'),
    park: v('park'),
    water: v('water'),
    rail: v('rail'),
    metro: v('metro'),
    edge: v('edge'),
    text: v('text'),
    waterText: v('water-text'),
    parkText: v('park-text'),
    halo: v('halo'),
    road: [1, 2, 3, 4, 5].map((n) => v('road-' + n)),
  }
}
const FONT = "600 12px 'Anek Latin', 'Segoe UI', sans-serif"

/** Draw one screenful. x,y is the middle of the canvas in map units, k is pixels per unit. */
export function drawStreets(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  v: { x: number; y: number; k: number },
  dpr: number,
  ink: Inks,
) {
  const { roads, water, parks, rail, metro } = load(),
    { k } = v,
    z = S.step
  const x0 = (v.x - w / 2 / k) * z,
    x1 = (v.x + w / 2 / k) * z,
    y0 = (v.y - h / 2 / k) * z,
    y1 = (v.y + h / 2 / k) * z
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.globalAlpha = 1
  c.setLineDash([])
  c.fillStyle = ink.land
  c.fillRect(0, 0, c.canvas.width, c.canvas.height)
  c.setTransform(dpr * k, 0, 0, dpr * k, dpr * (w / 2 - v.x * k), dpr * (h / 2 - v.y * k))
  c.lineJoin = c.lineCap = 'round'
  const each = (l: Layer, f: (p: Path2D) => void) => {
    for (const t of l.tiles) if (t.x1 > x0 && t.x0 < x1 && t.y1 > y0 && t.y0 < y1) f(pathOf(t, l.closed))
  }
  const line = (l: Layer, px: number, color: string, alpha = 1) => {
    c.globalAlpha = alpha
    c.strokeStyle = color
    c.lineWidth = px / k
    each(l, (p) => c.stroke(p))
  }
  c.fillStyle = ink.park
  each(parks, (p) => c.fill(p))
  c.fillStyle = ink.water
  each(water, (p) => c.fill(p))
  const f = k ** 0.62,
    small = Math.min(1, Math.max(0, (k - 0.5) / 0.35))
  if (small) line(roads[4], 2.7 * f, ink.road[4], small)
  if (k > 0.5) line(rail, 1.6, ink.rail)
  if (k > 0.75 && ink.edge !== ink.land)
    for (const i of [3, 2, 1, 0]) line(roads[i], [8.6, 7.2, 5.8, 4.2][i] * f + 1.6, ink.edge, i === 3 ? 0.55 : 0.9)
  for (const i of [3, 2, 1, 0]) line(roads[i], Math.max(1.5, [8.6, 7.2, 5.8, 4.2][i] * f), ink.road[i])
  c.globalAlpha = 0.75
  c.strokeStyle = ink.metro
  c.lineWidth = 2 / k
  c.setLineDash([7 / k, 6 / k])
  metro.forEach((p) => c.stroke(p))
  c.setLineDash([])
  c.globalAlpha = 1

  // names, written along the road or over the water, never on top of each other
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.font = FONT
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineWidth = 3.5
  c.strokeStyle = ink.halo
  const put: [number, number, number][] = []
  const say = (t: string, mx: number, my: number, deg: number, color: string, halo: boolean) => {
    const x = (mx - v.x) * k + w / 2,
      y = (my - v.y) * k + h / 2,
      half = t.length * 3.1
    if (
      x < -60 ||
      y < -20 ||
      x > w + 60 ||
      y > h + 20 ||
      put.some(([a, b, r]) => Math.hypot(a - x, b - y) < r + half + 14)
    )
      return
    put.push([x, y, half])
    c.save()
    c.translate(x, y)
    c.rotate((deg * Math.PI) / 180)
    if (halo) c.strokeText(t, 0, 0)
    c.fillStyle = color
    c.fillText(t, 0, 0)
    c.restore()
  }
  for (const [n, x, y, r] of S.waterNames as [string, number, number, number][])
    if (r * k > 34) say(n, x, y, 0, ink.waterText, false)
  for (const [n, x, y, r] of S.parkNames as [string, number, number, number][])
    if (r * k > 38) say(n, x, y, 0, ink.parkText, false)
  if (k > 1)
    for (const [n, x, y, a, cls] of S.names as [string, number, number, number, number][])
      if (k > [1, 1, 1.35, 1.9][cls]) say(n, x, y, a, ink.text, true)
}
