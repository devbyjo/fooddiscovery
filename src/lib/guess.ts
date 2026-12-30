import { CATS, INTENTS, type Area, type Ask, type Cat, type Place, type Rec } from './data.ts'

/** Loose text match: lower case, no punctuation, "and" for "&". */
export const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

const AREA_WORDS: [Area, string[]][] = [
  ['Indiranagar', ['indiranagar', 'indira nagar', '100 feet', '12th main']],
  ['Koramangala', ['koramangala', 'kormangala']],
  ['HSR Layout', ['hsr']],
  ['Jayanagar', ['jayanagar', 'jp nagar']],
  ['Basavanagudi', ['basavanagudi', 'gandhi bazaar', 'vv puram', 'lalbagh']],
  ['Malleshwaram', ['malleshwaram', 'malleswaram']],
  [
    'Central Bengaluru',
    ['church street', 'mg road', 'brigade', 'residency road', 'st marks', 'lavelle', 'vasanth nagar', 'central'],
  ],
]
const CAT_WORDS: [Cat, string[]][] = [
  ['breakfast', ['breakfast', 'dosa', 'idli', 'vada', 'morning', 'brunch', 'tindi', 'thindi']],
  ['meals', ['biryani', 'meals', 'thali', 'andhra', 'lunch']],
  ['dessert', ['dessert', 'ice cream', 'cake', 'sweet']],
  ['bakery', ['bakery', 'croissant', 'bread', 'pastry']],
  ['street', ['street food', 'chaat', 'pani puri']],
  ['pubs', ['beer', 'pub', 'brewery', 'drinks']],
  ['western', ['burger', 'pizza']],
  ['cafes', ['cafe', 'work from', 'laptop', 'wifi', 'coffee']],
]
const hit = (t: string, words: string[]) =>
  words.some((w) => (' ' + t + ' ').includes(' ' + w + ' ') || (w.length > 5 && t.includes(w)))

export function guess(text: string): { area?: Area; cat?: Cat } {
  const t = norm(text).replace(/\bcafes\b/g, 'cafe')
  return { area: AREA_WORDS.find(([, w]) => hit(t, w))?.[0], cat: CAT_WORDS.find(([, w]) => hit(t, w))?.[0] }
}

const STOP = new Set(
  'a an the in on at for of to is it i me my we our where can what who that this without with and or not near best good place places somewhere anyone go do does take any there feeling isnt'.split(
    ' ',
  ),
)
const words = (s: string) =>
  norm(s)
    .split(' ')
    .filter((w) => w.length > 2 && !STOP.has(w))

export function similarAsks(text: string, asks: Ask[]) {
  const mine = words(text),
    g = guess(text)
  if (mine.length < 2) return []
  return asks
    .map((a) => {
      const theirs = new Set(words(a.title))
      const same = mine.filter((w) => theirs.has(w)).length
      return { a, score: same + (g.area && a.area === g.area ? 1 : 0) + (g.cat && a.cat === g.cat ? 1 : 0), same }
    })
    .filter((x) => x.same >= 1 && x.score >= 3)
    .sort((x, y) => y.score - x.score)
    .slice(0, 2)
    .map((x) => x.a)
}

/** Small edit distance, so "Vidyarti Bhavan" still finds Vidyarthi Bhavan. */
function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]
}

export function findPlaces(q: string, places: Place[], limit = 6) {
  const t = norm(q)
  if (!t) return []
  return places
    .map((p) => {
      const names = [p.name, ...(p.aka ?? [])].map(norm)
      let s = 0
      for (const n of names) {
        if (n === t) s = Math.max(s, 100)
        else if (n.startsWith(t)) s = Math.max(s, 80)
        else if ((' ' + n).includes(' ' + t)) s = Math.max(s, 60)
        else if (t.length > 4 && distance(n, t) <= Math.ceil(t.length / 5)) s = Math.max(s, 50)
        else if (t.length > 4 && distance(n.slice(0, t.length), t) <= 1) s = Math.max(s, 40)
      }
      if (!s && t.length > 2 && norm([p.area, p.spot, p.cuisine].join(' ')).includes(t)) s = 20
      return { p, s }
    })
    .filter((x) => x.s)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.p)
}

/** Does a comment name a place we know? Then it is probably a recommendation. */
export function placeInText(text: string, places: Place[]) {
  const t = ' ' + norm(text) + ' '
  return places.find(
    (p) =>
      [p.name, ...(p.aka ?? [])].map(norm).some((n) => n.length > 3 && t.includes(' ' + n + ' ')) ||
      (p.id === 'ctr' && t.includes(' ctr ')) ||
      (p.id === 'mtr' && t.includes(' mtr ')),
  )
}

/** Every place that fits a search, by name or by what it serves, is good for, or what people wrote. The list and the map both use this, so they always agree. */
export function matching(q: string, places: Place[], recs: Rec[]) {
  const t = norm(q)
  if (!t) return places
  const named = new Set(findPlaces(q, places, 20).map((p) => p.id))
  return places.filter((p) => {
    if (named.has(p.id)) return true
    const all = norm(
      [
        p.name,
        p.area,
        p.cuisine,
        p.dish,
        ...p.cats.map((c) => CATS[c]),
        ...p.good.map((g) => INTENTS[g].label),
        ...recs.filter((r) => r.place === p.id).flatMap((r) => [r.text, ...r.tags]),
      ].join(' '),
    )
    return t.split(' ').every((w) => all.includes(w))
  })
}
