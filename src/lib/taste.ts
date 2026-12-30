import { DIETS, INTENTS, PRICE, type Area, type Cat, type DishKind, type Intent, type Person, type Place } from './data'
import { mentions } from './buzz'

/* What someone told us they like, and how well a place fits it. Every match can say why in plain words. */
export { DIETS }
export const HEAT = ['No chilli, please', 'A little warmth', 'Properly hot', 'Andhra hot'] as const
export type Taste = { likes: DishKind[]; diet?: keyof typeof DIETS; heat?: number; with: Intent[]; budget?: 1 | 2 | 3 }
export const NO_TASTE: Taste = { likes: [], with: [] }

export const DISH: Partial<Record<DishKind, string>> = {
  dosa: 'Dosa',
  idli: 'Idli and vada',
  filter: 'Filter coffee',
  biryani: 'Biryani',
  meals: 'Full meals',
  chaat: 'Chaat',
  latte: 'Cafe coffee',
  croissant: 'Pastries',
  sundae: 'Ice cream',
  cake: 'Cake',
  burger: 'Burgers',
  pizza: 'Pizza',
  beer: 'Pubs',
}
const CAT: Partial<Record<DishKind, Cat[]>> = {
  dosa: ['south', 'breakfast'],
  idli: ['south', 'breakfast'],
  filter: ['south'],
  biryani: [],
  meals: ['meals'],
  chaat: ['street'],
  latte: ['coffee', 'cafes'],
  croissant: ['bakery'],
  sundae: ['dessert'],
  cake: ['bakery', 'dessert'],
  burger: ['western'],
  pizza: [],
  beer: ['pubs'],
}
const HOT = ['nagarjuna', 'shivaji', 'meghana', 'mala', 'vvpuram'],
  MEATY = ['shivaji', 'meghana']

export const answered = (t?: Taste) =>
  !!t && (t.likes.length > 0 || t.with.length > 0 || !!t.budget || t.heat !== undefined || !!t.diet)
export function match(p: Place, t: Taste, areas: Area[]): { score: number; why: string[] } {
  let score = 0
  const why: string[] = [],
    near = areas.includes(p.area),
    dish = t.likes.includes(p.dish),
    cat = t.likes.some((d) => CAT[d]?.some((c) => p.cats.includes(c))),
    fits = t.with.find((w) => p.good.includes(w))
  if (dish) {
    score += 3
    why.push(`you like ${DISH[p.dish]!.toLowerCase()}`)
  } else if (cat) {
    score += 1.6
    const d = t.likes.find((d) => CAT[d]?.some((c) => p.cats.includes(c)))!
    why.push(`you like ${DISH[d]!.toLowerCase()}`)
  }
  if (near) {
    score += 2
    why.push(`it's in ${p.area}`)
  }
  if (fits) {
    score += 1.4
    why.push(`it suits ${INTENTS[fits].label.toLowerCase()}`)
  }
  if (t.heat !== undefined && HOT.includes(p.id)) {
    if (t.heat >= 2) {
      score += 1.2
      why.push('it brings the heat')
    } else if (t.heat === 0) score -= 2
  }
  if (t.budget && p.price) score += p.price <= t.budget ? 0.5 : -1.6
  if (t.diet && !['all'].includes(t.diet) && MEATY.includes(p.id)) score -= 8
  if (mentions(p.id).length) score += 0.3
  return { score, why }
}
export function picks(places: Place[], t: Taste, areas: Area[], n = 3) {
  const pool = places.map((p) => ({ p, ...match(p, t, areas) })).filter((x) => x.why.length && x.score > 1.5),
    out: typeof pool = []
  // a second dosa place has to be clearly better to beat the first coffee place
  while (out.length < n && pool.length) {
    const worth = (x: (typeof pool)[0]) => x.score - out.filter((o) => o.p.dish === x.p.dish).length * 2.2
    pool.sort((a, b) => worth(b) - worth(a) || a.p.name.localeCompare(b.p.name))
    out.push(pool.shift()!)
  }
  return out
}
export const because = (why: string[]) => {
  const w = why.slice(0, 2).join(' and ')
  return w ? w[0].toUpperCase() + w.slice(1) : ''
}

const TAG: Partial<Record<DishKind, string[]>> = {
  dosa: ['Dosa', 'Darshinis', 'South Indian', 'Breakfast'],
  idli: ['South Indian', 'Breakfast', 'Darshinis'],
  filter: ['Filter coffee', 'Darshinis'],
  biryani: ['Biryani'],
  meals: ['Andhra', 'Kerala'],
  chaat: ['Street food', 'Budget'],
  latte: ['Coffee', 'Cafes', 'Work from cafe'],
  croissant: ['Bakeries'],
  sundae: ['Dessert'],
  cake: ['Dessert', 'Bakeries'],
}
/** Members who like the same things, closest first. */
export const alike = (people: Person[], t: Taste, areas: Area[]) =>
  people
    .filter((p) => p.id !== 'you')
    .map((p) => {
      const both = [...new Set(t.likes.flatMap((d) => TAG[d] ?? []))].filter((x) => p.tags.includes(x))
      return {
        p,
        both,
        n:
          both.length * 2 +
          (areas.includes(p.area) ? 1 : 0) +
          (t.with.includes('work') && p.tags.includes('Work from cafe') ? 2 : 0) +
          (t.with.includes('date') && p.tags.includes('Date night') ? 2 : 0),
      }
    })
    .sort((a, b) => b.n - a.n)

/** A profile line made from the answers, for people who'd rather not write one. */
export function lineFor(t: Taste) {
  const d = t.likes.slice(0, 3).map((x, i) => (i ? DISH[x]!.toLowerCase() : DISH[x]!)),
    food = d.length > 1 ? d.slice(0, -1).join(', ') + ' and ' + d[d.length - 1] : d[0]
  return [food, t.heat !== undefined && t.heat !== 1 && HEAT[t.heat], !food && t.budget && `Usually ${PRICE[t.budget]}`]
    .filter(Boolean)
    .join('. ')
}
