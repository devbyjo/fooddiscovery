/* Sample content. Places are real Bengaluru names; every person, opinion and count is invented. */

import type { Look } from './look'

export type DishKind =
  | 'dosa'
  | 'idli'
  | 'filter'
  | 'latte'
  | 'biryani'
  | 'meals'
  | 'croissant'
  | 'cake'
  | 'sundae'
  | 'burger'
  | 'pizza'
  | 'beer'
  | 'chowchow'
  | 'chaat'
  | 'pourover'
  | 'iced'
  | 'flight'
export type Intent = 'work' | 'date' | 'solo' | 'budget' | 'family' | 'group'
export type Cat =
  'cafes' | 'breakfast' | 'south' | 'meals' | 'street' | 'dessert' | 'coffee' | 'bakery' | 'pubs' | 'western'

export const AREAS = [
  'Indiranagar',
  'Koramangala',
  'HSR Layout',
  'Jayanagar',
  'Basavanagudi',
  'Malleshwaram',
  'Central Bengaluru',
] as const
export type Area = (typeof AREAS)[number] | string

export const CATS: Record<Cat, string> = {
  breakfast: 'Breakfast',
  cafes: 'Cafes',
  coffee: 'Specialty coffee',
  south: 'South Indian',
  meals: 'Biryani and meals',
  street: 'Street food',
  bakery: 'Bakeries',
  dessert: 'Dessert',
  western: 'Burgers and pizza',
  pubs: 'Pubs',
}
/** What stands in for a place someone just added, until there is a photo. */
export const CAT_DISH: Record<Cat, DishKind> = {
  breakfast: 'dosa',
  cafes: 'latte',
  coffee: 'pourover',
  south: 'idli',
  meals: 'biryani',
  street: 'chaat',
  bakery: 'croissant',
  dessert: 'sundae',
  western: 'burger',
  pubs: 'beer',
}
/** One flat colour per kind of place. On the map, on its card and in its panel it is always the same one. */
export const KIND = Object.fromEntries(
  (['breakfast', 'cafes', 'meals', 'western', 'bakery', 'dessert', 'street', 'pubs', 'south', 'coffee'] as const).map(
    (k) => [k, `var(--kind-${k})`],
  ),
) as Record<Cat, string>
/** The kinds that get a chip on the map. The other two are finer cuts of breakfast and cafes. */
export const MAP_KINDS: Cat[] = ['breakfast', 'cafes', 'meals', 'dessert', 'western', 'bakery', 'street', 'pubs']
export const kindOf = (p: { cats: Cat[] }): Cat => p.cats[0] ?? 'cafes'
export const INTENTS: Record<Intent, { label: string; dish: DishKind; tint: string }> = {
  work: { label: 'Work from cafe', dish: 'latte', tint: 'blue' },
  date: { label: 'Date night', dish: 'pizza', tint: 'orange' },
  family: { label: 'With parents', dish: 'meals', tint: 'peach' },
  solo: { label: 'Eating alone', dish: 'idli', tint: 'sky' },
  budget: { label: 'Under ₹300', dish: 'dosa', tint: 'sand' },
  group: { label: 'Big table', dish: 'beer', tint: 'orange' },
}
export const DIETS = {
  all: 'I eat everything',
  egg: 'Vegetarian and eggs',
  veg: 'Vegetarian',
  vegan: 'Vegan',
  jain: 'Jain',
} as const
export const PRICE = ['', '₹', '₹₹', '₹₹₹']

/** One photo from Google, with everything that has to be shown beside it. */
export type Shot = {
  total: number
  url: string
  w: number
  h: number
  by: { name: string; url?: string; face?: string }[]
  page?: string
  flag?: string
}
export type Place = {
  id: string
  name: string
  spot: string
  area: Area
  cats: Cat[]
  cuisine: string
  price?: 1 | 2 | 3
  dish: DishKind
  good: Intent[]
  aka?: string[]
  added?: boolean
}
export type Person = {
  id: string
  name: string
  area: Area
  taste: string
  tags: string[]
  followers: number
  look?: Look
  /** From the server: their level, and whether you like the same food. */ level?: number
  near?: boolean
}
type Base = { id: string; by: string; at: number; photo?: string }
export type Ask = Base & { kind: 'ask'; title: string; body?: string; area?: Area; cat?: Cat; budget?: string }
export type Rec = Base & {
  kind: 'rec'
  place: string
  been: boolean
  text: string
  tags: string[]
  askId?: string
  link?: string
  up: number
  upBeen: number
}
export type List = Base & {
  kind: 'list'
  title: string
  desc: string
  items: { place: string; note: string }[]
  saves: number
}
export type Verdict = 'loved' | 'fine' | 'no'
export type Visit = Base & { kind: 'visit'; place: string; verdict: Verdict; text: string; via?: string }
export type Post = Ask | Rec | List | Visit
export type Comment = {
  id: string
  on: string
  by: string
  text: string
  at: number
  parent?: string
  /** People who found it helpful. */ thanks?: number
}
/** `needs` ties a sample notice to something you saved, so nobody is told about saves they never made. */
export type Notice = {
  needs?: ['place' | 'list' | 'ask', string]
  id: string
  type: 'answer' | 'follow' | 'agree' | 'visit' | 'comment'
  by: string
  to: string
  line: string
  quote?: string
  at: number
}

export const VERDICT: Record<Verdict, string> = { loved: 'Loved it', fine: 'It was fine', no: 'Not for me' }

const p = (
  id: string,
  name: string,
  spot: string,
  area: Area,
  cats: Cat[],
  cuisine: string,
  price: 1 | 2 | 3,
  dish: DishKind,
  good: Intent[],
  aka: string[] = [],
): Place => ({ id, name, spot, area, cats, cuisine, price, dish, good, aka })

export const PLACES: Place[] = [
  p(
    'mtr',
    'MTR',
    'Lalbagh Road',
    'Basavanagudi',
    ['breakfast', 'south'],
    'Karnataka',
    2,
    'dosa',
    ['family'],
    ['mavalli tiffin rooms', 'mtr 1924'],
  ),
  p(
    'vb',
    'Vidyarthi Bhavan',
    'Gandhi Bazaar',
    'Basavanagudi',
    ['breakfast', 'south'],
    'Karnataka',
    1,
    'dosa',
    ['family', 'budget'],
    ['vb', 'vidyarthi bhavana'],
  ),
  p(
    'ctr',
    'CTR Shri Sagar',
    '7th Cross, Margosa Road',
    'Malleshwaram',
    ['breakfast', 'south'],
    'Karnataka',
    1,
    'dosa',
    ['budget', 'family'],
    ['ctr', 'central tiffin room', 'shri sagar'],
  ),
  p(
    'brahmins',
    "Brahmin's Coffee Bar",
    'Shankarapuram',
    'Basavanagudi',
    ['breakfast', 'south'],
    'Karnataka',
    1,
    'idli',
    ['budget', 'solo'],
    ['brahmins', 'bcb', 'brahmin coffee bar'],
  ),
  p(
    'veena',
    'Veena Stores',
    '15th Cross',
    'Malleshwaram',
    ['breakfast', 'south'],
    'Karnataka',
    1,
    'chowchow',
    ['budget', 'solo'],
    ['veena stores', "veena's"],
  ),
  p(
    'taaza',
    'Taaza Thindi',
    '4th Block',
    'Jayanagar',
    ['breakfast', 'south'],
    'Karnataka',
    1,
    'chowchow',
    ['budget', 'solo'],
    ['taaza tindi', 'taza thindi'],
  ),
  p(
    'rameshwaram',
    'The Rameshwaram Cafe',
    '100 Feet Road',
    'Indiranagar',
    ['breakfast', 'south'],
    'South Indian',
    1,
    'idli',
    ['budget', 'solo'],
    ['rameshwaram'],
  ),
  p(
    'airlines',
    'Airlines Hotel',
    'Lavelle Road',
    'Central Bengaluru',
    ['breakfast', 'south'],
    'South Indian',
    1,
    'filter',
    ['family', 'budget', 'group'],
    ['airlines'],
  ),
  p(
    'koshys',
    "Koshy's",
    'St Marks Road',
    'Central Bengaluru',
    ['cafes', 'breakfast'],
    'Kerala and Continental',
    2,
    'filter',
    ['solo', 'date'],
    ['koshy', 'koshys'],
  ),
  p(
    'nagarjuna',
    'Nagarjuna',
    'Residency Road',
    'Central Bengaluru',
    ['meals'],
    'Andhra',
    2,
    'meals',
    ['group', 'family'],
    ['nagarjuna residency'],
  ),
  p(
    'shivaji',
    'Shivaji Military Hotel',
    '8th Block',
    'Jayanagar',
    ['meals'],
    'Karnataka military',
    1,
    'biryani',
    ['budget', 'group'],
    ['shivaji', 'shivaji military'],
  ),
  p(
    'meghana',
    'Meghana Foods',
    '5th Block',
    'Koramangala',
    ['meals'],
    'Andhra',
    2,
    'biryani',
    ['group', 'family'],
    ['meghana', 'meghana biryani'],
  ),
  p(
    'truffles',
    'Truffles',
    '5th Block',
    'Koramangala',
    ['western'],
    'Burgers',
    2,
    'burger',
    ['group', 'budget'],
    ['truffles koramangala'],
  ),
  p(
    'toit',
    'Toit',
    '100 Feet Road',
    'Indiranagar',
    ['pubs', 'western'],
    'Brewpub',
    3,
    'beer',
    ['group', 'date'],
    ['toit brewpub'],
  ),
  p(
    'dyu',
    'Dyu Art Cafe',
    '8th Block',
    'Koramangala',
    ['cafes', 'coffee'],
    'Cafe',
    2,
    'iced',
    ['date', 'work', 'solo'],
    ['dyu'],
  ),
  p(
    'thirdwave',
    'Third Wave Coffee',
    '27th Main',
    'HSR Layout',
    ['cafes', 'coffee'],
    'Coffee',
    2,
    'pourover',
    ['work', 'solo'],
    ['third wave', 'twc'],
  ),
  p(
    'bluetokai',
    'Blue Tokai',
    '12th Main',
    'Indiranagar',
    ['cafes', 'coffee'],
    'Coffee',
    2,
    'pourover',
    ['work', 'solo'],
    ['blue tokai coffee'],
  ),
  p(
    'araku',
    'Araku Coffee',
    '12th Main',
    'Indiranagar',
    ['cafes', 'coffee'],
    'Coffee and modern Indian',
    3,
    'flight',
    ['date'],
    ['araku'],
  ),
  p(
    'kind',
    'The Kind Roastery',
    'Brew Room',
    'Indiranagar',
    ['cafes', 'coffee'],
    'Coffee',
    2,
    'latte',
    ['work', 'solo'],
    ['kind roastery', 'the kind', 'kind roastery and brew room'],
  ),
  p(
    'paper',
    'Paper & Pie',
    'Indiranagar',
    'Indiranagar',
    ['cafes', 'western'],
    'Pizza and coffee',
    2,
    'pizza',
    ['work', 'group'],
    ['paper and pie'],
  ),
  p(
    'matteo',
    'Matteo Coffea',
    'Church Street',
    'Central Bengaluru',
    ['cafes', 'coffee'],
    'Coffee',
    2,
    'iced',
    ['work', 'solo'],
    ['matteo'],
  ),
  p(
    'champaca',
    'Champaca Cafe',
    'Vasanth Nagar',
    'Central Bengaluru',
    ['cafes'],
    'Bookshop cafe',
    2,
    'cake',
    ['date', 'solo'],
    ['champaca', 'champaca bookstore'],
  ),
  p(
    'lavonne',
    'Lavonne Cafe',
    '100 Feet Road',
    'Indiranagar',
    ['bakery', 'dessert', 'cafes'],
    'Patisserie',
    2,
    'croissant',
    ['date', 'solo'],
    ['lavonne'],
  ),
  p(
    'glens',
    "Glen's Bakehouse",
    'Indiranagar',
    'Indiranagar',
    ['bakery', 'dessert', 'cafes'],
    'Bakery',
    2,
    'cake',
    ['family', 'group'],
    ['glens', 'glen'],
  ),
  p(
    'corner',
    'Corner House',
    'Residency Road',
    'Central Bengaluru',
    ['dessert'],
    'Ice cream',
    1,
    'sundae',
    ['family', 'budget', 'group'],
    ['corner house ice cream', 'dbc'],
  ),
  p(
    'vvpuram',
    'VV Puram Food Street',
    'Sajjan Rao Circle',
    'Basavanagudi',
    ['street', 'dessert'],
    'Street food',
    1,
    'chaat',
    ['group', 'budget'],
    ['vv puram', 'food street', 'thindi beedi'],
  ),
  p(
    'brik',
    'Brik Oven',
    'Church Street',
    'Central Bengaluru',
    ['western'],
    'Pizza',
    2,
    'pizza',
    ['date', 'group'],
    ['brick oven', 'brik oven'],
  ),
]

export const PEOPLE: Person[] = [
  {
    id: 'ananya',
    name: 'Ananya Rao',
    area: 'HSR Layout',
    taste: 'Weekend breakfasts, long ones',
    tags: ['Breakfast', 'Bakeries'],
    followers: 84,
  },
  {
    id: 'karthik',
    name: 'Karthik Shenoy',
    area: 'Basavanagudi',
    taste: 'Grew up on benne dosa. Will argue about chutney',
    tags: ['Dosa', 'Darshinis', 'Filter coffee'],
    followers: 312,
  },
  {
    id: 'farah',
    name: 'Farah Siddiqui',
    area: 'Indiranagar',
    taste: 'Quiet rooms, good lighting, no loud playlists',
    tags: ['Cafes', 'Date night'],
    followers: 196,
  },
  {
    id: 'nikhil',
    name: 'Nikhil Varghese',
    area: 'Koramangala',
    taste: 'Andhra meals at noon, biryani by night',
    tags: ['Biryani', 'Andhra', 'Kerala'],
    followers: 141,
  },
  {
    id: 'sneha',
    name: 'Sneha Kulkarni',
    area: 'Malleshwaram',
    taste: 'Up at six for idli',
    tags: ['Breakfast', 'South Indian'],
    followers: 228,
  },
  {
    id: 'arjun',
    name: 'Arjun Menon',
    area: 'HSR Layout',
    taste: 'I know where the plug points are',
    tags: ['Work from cafe', 'Coffee'],
    followers: 175,
  },
  {
    id: 'rohan',
    name: "Rohan D'Souza",
    area: 'Central Bengaluru',
    taste: 'Butter, sugar, repeat',
    tags: ['Bakeries', 'Dessert'],
    followers: 97,
  },
  {
    id: 'divya',
    name: 'Divya Nair',
    area: 'Jayanagar',
    taste: 'New here, eating my way south',
    tags: ['Budget', 'Street food'],
    followers: 23,
  },
]

const now = Date.now(),
  H = 3600e3,
  D = 24 * H
const ago = (ms: number) => now - ms

export const ASKS: Ask[] = [
  {
    kind: 'ask',
    id: 'a1',
    by: 'arjun',
    at: ago(3 * H),
    title: 'Quiet cafe in Indiranagar where I can work four hours without feeling guilty?',
    body: 'Two calls in the afternoon, so not too loud. Happy to keep ordering.',
    area: 'Indiranagar',
    cat: 'cafes',
  },
  {
    kind: 'ask',
    id: 'a2',
    by: 'divya',
    at: ago(9 * H),
    title: "Parents are visiting. Where do we go for dosa on a Sunday that isn't an hour's wait?",
    body: 'They walk slowly, so seating matters more than fame.',
    area: 'Basavanagudi',
    cat: 'breakfast',
  },
  {
    kind: 'ask',
    id: 'a3',
    by: 'farah',
    at: ago(1 * D + 2 * H),
    title: 'Dinner for two in Koramangala where we can actually hear each other?',
    area: 'Koramangala',
    budget: '₹₹',
    cat: 'cafes',
  },
  {
    kind: 'ask',
    id: 'a4',
    by: 'ananya',
    at: ago(50 * 60e3),
    title: "HSR people, where's your Saturday breakfast that isn't a chain?",
    area: 'HSR Layout',
    cat: 'breakfast',
  },
  {
    kind: 'ask',
    id: 'a5',
    by: 'rohan',
    at: ago(2 * D),
    title: 'Taking twelve people out for lunch. Who does a proper Andhra meal with a big table?',
    area: 'Central Bengaluru',
    cat: 'meals',
    budget: '₹₹',
  },
  {
    kind: 'ask',
    id: 'a6',
    by: 'nikhil',
    at: ago(5 * H),
    title: 'Solo dinner near Church Street. Where do you go with just a book?',
    area: 'Central Bengaluru',
  },
  {
    kind: 'ask',
    id: 'a7',
    by: 'divya',
    at: ago(3 * D),
    title: 'What should I try first at VV Puram Food Street?',
    body: 'Going hungry, going early.',
    area: 'Basavanagudi',
    cat: 'street',
    budget: '₹',
  },
]

const r = (
  id: string,
  by: string,
  place: string,
  at: number,
  been: boolean,
  text: string,
  up: number,
  upBeen: number,
  askId?: string,
  tags: string[] = [],
): Rec => ({ kind: 'rec', id, by, place, at: ago(at), been, text, up, upBeen, askId, tags })

export const RECS: Rec[] = [
  r(
    'r1',
    'farah',
    'kind',
    2.5 * H,
    true,
    'Take the back room. The front fills with people chatting, the back stays calm till evening.',
    14,
    9,
    'a1',
    ['Work-friendly', 'Quiet'],
  ),
  r(
    'r2',
    'rohan',
    'bluetokai',
    2 * H,
    true,
    'Good for the first two hours. I move before the lunch crowd.',
    6,
    4,
    'a1',
    ['Good coffee'],
  ),
  r(
    'r3',
    'ananya',
    'paper',
    1.6 * H,
    false,
    'A colleague swears by it for calls. On my list, not tried yet.',
    3,
    1,
    'a1',
    ['Calls'],
  ),
  r('r4', 'karthik', 'kind', 1.2 * H, true, 'Agree with Farah. Sit near the wall for a plug.', 5, 3, 'a1', [
    'Plug points',
  ]),
  r(
    'r5',
    'karthik',
    'airlines',
    8 * H,
    true,
    'Outdoor tables under the big tree, plenty of room. The dosa is good, the morning is better.',
    21,
    15,
    'a2',
    ['Seating', 'Outdoors'],
  ),
  r(
    'r6',
    'sneha',
    'mtr',
    7 * H,
    true,
    'Go early and go for the rava idli, not only the dosa. Proper seats, and they will not rush your parents.',
    17,
    12,
    'a2',
    ['Seating', 'Classic'],
  ),
  r(
    'r7',
    'nikhil',
    'dyu',
    1 * D,
    true,
    'Ask for the courtyard. It feels like someone\u2019s house, and nobody plays music at you.',
    19,
    11,
    'a3',
    ['Quiet', 'Courtyard'],
  ),
  r(
    'r8',
    'nikhil',
    'nagarjuna',
    1.8 * D,
    true,
    'This is the one. Meals on a leaf, refills keep coming, and they are used to office groups.',
    12,
    8,
    'a5',
    ['Big table', 'Spicy'],
  ),
  r(
    'r9',
    'karthik',
    'vvpuram',
    2.7 * D,
    true,
    'Start with something hot, share everything, and finish with gulkand and ice cream.',
    9,
    7,
    'a7',
    ['Share plates'],
  ),
  r(
    'r10',
    'sneha',
    'veena',
    (25 / 60) * H,
    true,
    'Two idlis, extra chutney, eat standing on the pavement. That is the whole plan and it is perfect.',
    33,
    24,
    undefined,
    ['Early morning', 'Idli'],
  ),
  r(
    'r11',
    'rohan',
    'lavonne',
    20 * H,
    true,
    'The plain croissant, before anything filled. You can hear it from the next table.',
    26,
    15,
    undefined,
    ['Croissant'],
  ),
  r(
    'r12',
    'nikhil',
    'shivaji',
    1.4 * D,
    true,
    'Mutton donne biryani. Go for an early lunch and take whichever table opens up.',
    41,
    30,
    undefined,
    ['Donne biryani', 'Go early'],
  ),
  r(
    'r13',
    'farah',
    'araku',
    2.3 * D,
    true,
    'Go for the coffee flight if you like comparing notes. Good first-date energy, lots to talk about.',
    15,
    6,
    undefined,
    ['Coffee flight'],
  ),
  r(
    'r14',
    'karthik',
    'brahmins',
    3.2 * D,
    true,
    'Idli, vada, a flood of chutney. Do not ask for sambar.',
    52,
    41,
    undefined,
    ['Chutney', 'No sambar'],
  ),
  r('r15', 'arjun', 'thirdwave', 2.2 * D, true, 'My default Tuesday desk. Upstairs, by the window.', 8, 5, undefined, [
    'Work-friendly',
  ]),
  r(
    'r16',
    'ananya',
    'corner',
    2.6 * D,
    true,
    'Death by Chocolate, two spoons. One each is a mistake you make only once.',
    37,
    29,
    undefined,
    ['To share'],
  ),
  r(
    'r17',
    'rohan',
    'truffles',
    4 * D,
    true,
    'Still the burger I send visitors to. Expect a wait on weekends.',
    18,
    14,
    undefined,
    ['Burgers'],
  ),
]

export const LISTS: List[] = [
  {
    kind: 'list',
    id: 'l1',
    by: 'arjun',
    at: ago(2 * H),
    title: "Cafes that don't mind your laptop",
    desc: 'Where I have worked a full afternoon and nobody gave me the look. Buy lunch, tip well.',
    saves: 128,
    items: [
      { place: 'kind', note: 'Back room for quiet, wall seats for plugs.' },
      { place: 'matteo', note: 'Good for a morning of email. Church Street gets busy later.' },
      { place: 'thirdwave', note: 'Upstairs by the window. My Tuesday desk.' },
      { place: 'dyu', note: 'Better for reading than calls. Courtyard if it is cool out.' },
      { place: 'bluetokai', note: 'Two focused hours, then move on.' },
    ],
  },
  {
    kind: 'list',
    id: 'l2',
    by: 'sneha',
    at: ago(1.2 * D),
    title: 'Malleshwaram before ten',
    desc: 'A morning walk with three stops. Come hungry, wear comfortable shoes.',
    saves: 94,
    items: [
      { place: 'veena', note: 'First stop. Idli and khara bath, standing.' },
      { place: 'ctr', note: 'Second stop. One benne masala dosa between two, or you will not make it to the end.' },
      { place: 'airlines', note: 'A short auto ride away for a slow coffee under the tree.' },
    ],
  },
  {
    kind: 'list',
    id: 'l3',
    by: 'karthik',
    at: ago(6 * H),
    title: 'Take a first-timer here',
    desc: 'Friends keep visiting. This is the list I send them now, in this order.',
    saves: 211,
    items: [
      { place: 'vb', note: 'The dosa everyone will ask you about.' },
      { place: 'brahmins', note: 'Five minutes away. Idli and that chutney.' },
      { place: 'koshys', note: 'Afternoon. Order anything, stay long.' },
      { place: 'nagarjuna', note: 'Lunch on a leaf.' },
      { place: 'corner', note: 'Death by Chocolate to end the day.' },
    ],
  },
  {
    kind: 'list',
    id: 'l4',
    by: 'farah',
    at: ago(5 * D),
    title: 'Dates where you can talk',
    desc: 'Low noise, kind lighting, and something to do with your hands.',
    saves: 76,
    items: [
      { place: 'dyu', note: 'Courtyard table. Go before sunset.' },
      { place: 'champaca', note: 'Books first, cake after. An easy exit if it is going badly.' },
      { place: 'araku', note: 'Coffee flight. Built-in conversation.' },
      { place: 'brik', note: 'Share a pizza, walk down Church Street.' },
    ],
  },
  {
    kind: 'list',
    id: 'l5',
    by: 'rohan',
    at: ago(6 * D),
    title: 'Butter, sugar, repeat',
    desc: 'My personal pastry map, in the order I would eat it.',
    saves: 58,
    items: [
      { place: 'lavonne', note: 'Croissant, plain.' },
      { place: 'glens', note: 'Red velvet cupcake. Yes, really.' },
      { place: 'corner', note: 'For when pastry is not enough.' },
    ],
  },
]

export const VISITS: Visit[] = [
  {
    kind: 'visit',
    id: 'v1',
    by: 'divya',
    place: 'shivaji',
    at: ago(4.4 * H),
    verdict: 'loved',
    text: 'Went at noon like Nikhil said. Shared a table with strangers, left with a new standard for biryani.',
    via: 'r12',
  },
  {
    kind: 'visit',
    id: 'v2',
    by: 'arjun',
    place: 'brahmins',
    at: ago(1.1 * D),
    verdict: 'loved',
    text: 'Alarm at 6.30 on a holiday. Worth it. Did not ask for sambar.',
    via: 'r14',
  },
  {
    kind: 'visit',
    id: 'v3',
    by: 'ananya',
    place: 'araku',
    at: ago(1.9 * D),
    verdict: 'fine',
    text: 'Lovely room. A bit formal for us, but the coffee was great.',
    via: 'r13',
  },
]

export const COMMENTS: Comment[] = [
  {
    id: 'c1',
    on: 'a1',
    by: 'sneha',
    text: 'What time are your calls? That changes the answer.',
    at: ago(2.8 * H),
    thanks: 4,
  },
  { id: 'c2', on: 'a1', by: 'arjun', text: 'Three and four thirty. Both short.', at: ago(2.7 * H), parent: 'c1' },
  { id: 'c3', on: 'a1', by: 'nikhil', text: 'Following. I need this for Koramangala too.', at: ago(1 * H) },
  {
    id: 'c4',
    on: 'a2',
    by: 'ananya',
    text: 'Weekday morning is a different world if they can wait till Monday.',
    at: ago(6 * H),
    thanks: 6,
  },
  { id: 'c5', on: 'a3', by: 'karthik', text: 'Is it an anniversary or just a Tuesday?', at: ago(22 * H) },
  {
    id: 'c6',
    on: 'r10',
    by: 'karthik',
    text: 'And one khara bath to share. Do not skip it.',
    at: ago(10 * 60e3),
    thanks: 3,
  },
  { id: 'c7', on: 'r12', by: 'divya', text: 'Going this weekend. Is it easy to get a seat?', at: ago(1.2 * D) },
  {
    id: 'c8',
    on: 'r12',
    by: 'nikhil',
    text: 'If you are early. After one you are queueing.',
    at: ago(1.1 * D),
    parent: 'c7',
    thanks: 7,
  },
  { id: 'c9', on: 'l3', by: 'divya', text: 'Did this in one day. Skipped dinner. No regrets.', at: ago(2 * D) },
  { id: 'c10', on: 'r14', by: 'ananya', text: 'The chutney really is the point.', at: ago(2.8 * D), thanks: 5 },
]

export const NOTICES: Notice[] = [
  { id: 'n1', type: 'follow', by: 'sneha', to: 'person-sneha', line: 'followed you', at: ago(40 * 60e3) },
  {
    needs: ['list', 'l3'],
    id: 'n2',
    type: 'comment',
    by: 'karthik',
    to: 'list-l3',
    line: 'updated a collection you saved',
    quote: 'Take a first-timer here',
    at: ago(6 * H),
  },
  {
    needs: ['ask', 'a2'],
    id: 'n3',
    type: 'answer',
    by: 'karthik',
    to: 'ask-a2',
    line: 'answered a question you saved',
    quote: "Parents are visiting. Where do we go for dosa on a Sunday that isn't an hour's wait?",
    at: ago(8 * H),
  },
  {
    needs: ['place', 'araku'],
    id: 'n4',
    type: 'visit',
    by: 'ananya',
    to: 'rec-r13',
    line: 'went to a place you saved',
    quote: 'Araku Coffee',
    at: ago(1.9 * D),
  },
  { id: 'n5', type: 'follow', by: 'rohan', to: 'person-rohan', line: 'followed you', at: ago(3 * D) },
]
