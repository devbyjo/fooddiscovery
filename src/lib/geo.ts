import type { Area, Place } from './data'

/* The map works in its own units: 1 unit = 10 metres, 0,0 = the middle of the city, y points south.
   Pins are placed by street address and checked against the same street in OpenStreetMap. Treat them as close, not exact. */
const LAT0 = 12.965,
  LON0 = 77.605,
  KX = 111320 * Math.cos((LAT0 * Math.PI) / 180),
  KY = 110574
export type XY = { x: number; y: number }
export const toMap = (lat: number, lon: number): XY => ({ x: ((lon - LON0) * KX) / 10, y: (-(lat - LAT0) * KY) / 10 })
export const BOUNDS = { x0: -1400, y0: -1400, x1: 1600, y1: 1400 }
export const inCity = (p: XY) => p.x > BOUNDS.x0 && p.x < BOUNDS.x1 && p.y > BOUNDS.y0 && p.y < BOUNDS.y1

const PINS: Record<string, [number, number]> = {
  mtr: [-211.5, 108.4],
  vb: [-363.7, 221.0],
  ctr: [-386.2, -368.2],
  brahmins: [-391.6, 120.5],
  veena: [-373.6, -447.9],
  taaza: [-157.3, 412.4],
  rameshwaram: [388.4, -202.4],
  airlines: [-61.3, -92.6],
  koshys: [-38.0, -118.3],
  nagarjuna: [25.3, -78.4],
  shivaji: [-271.2, 500.9],
  meghana: [122.6, 339.5],
  truffles: [100.9, 349.4],
  toit: [386.2, -158.1],
  dyu: [139.9, 256.5],
  thirdwave: [508.0, 586.2],
  bluetokai: [390.5, -55.3],
  araku: [430.7, -61.9],
  kind: [406.8, -58.6],
  paper: [363.4, -132.7],
  matteo: [17.4, -107.3],
  champaca: [-105.2, -252.1],
  lavonne: [389.5, -127.2],
  glens: [382.9, -154.8],
  corner: [57.0, -93.9],
  vvpuram: [-306.0, 134.7],
  brik: [-16.3, -112.8],
  bengalurucafe: [-228.5, 300],
  beanlore: [404, -146],
  karavalli: [6, -68],
  janot: [150, -84],
  slice: [-125, -251],
  fourps: [416, -62],
  subko: [389, -178],
  kura: [345, -146],
  mala: [391, -92],
  mamacita: [3, -110],
  bahati: [-69, -122],
}
export const pin = (p: Place): XY | undefined => (PINS[p.id] ? { x: PINS[p.id][0], y: PINS[p.id][1] } : undefined)

export const AREA_AT: Record<string, XY> = {
  Indiranagar: toMap(12.9733, 77.6405),
  Koramangala: toMap(12.936, 77.6215),
  'HSR Layout': toMap(12.9125, 77.6405),
  Jayanagar: toMap(12.9275, 77.5845),
  Basavanagudi: toMap(12.9455, 77.5735),
  Malleshwaram: toMap(13.0025, 77.5705),
  'Central Bengaluru': toMap(12.974, 77.605),
}
export const areaAt = (a: Area) => AREA_AT[a]

/** Straight-line distance in km. */
export const km = (a: XY, b: XY) => Math.hypot(a.x - b.x, a.y - b.y) / 100
export const far = (d: number) =>
  d < 0.15
    ? 'Right here'
    : d < 1
      ? `About ${Math.round(d * 10) * 100} m away`
      : `About ${d < 10 ? d.toFixed(1) : Math.round(d)} km away`

export type Fix = { ok: true; at: XY } | { ok: false; why: string }
/** Ask the device where it is. Every way this can fail becomes one plain sentence. */
export function locate(): Promise<Fix> {
  return new Promise((done) => {
    const no = (why: string) => done({ ok: false, why })
    if (!('geolocation' in navigator)) return no("This browser can't share your location.")
    const framed = (() => {
      try {
        return window.self !== window.top
      } catch {
        return true
      }
    })()
    navigator.geolocation.getCurrentPosition(
      (g) => {
        const at = toMap(g.coords.latitude, g.coords.longitude)
        if (inCity(at)) done({ ok: true, at })
        else
          no(`You're about ${Math.round(km(at, { x: 0, y: 0 }))} km from central Bengaluru, which is outside this map.`)
      },
      (e) =>
        no(
          e.code === 1
            ? framed
              ? "The preview you're in doesn't let Tindi read your location."
              : 'Location is turned off for this page. You can allow it in your browser settings.'
            : e.code === 3
              ? 'Finding you took too long.'
              : "Your device couldn't work out where it is.",
        ),
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 },
    )
  })
}
