/* Every number behind stamps, levels and challenges, and the words that explain them. The app and the server both read this file. */

export type Earns =
  'rec' | 'answer' | 'list' | 'visit' | 'save' | 'comment' | 'endorsed' | 'thanked' | 'followed' | 'trail'
/** XP is kept in the records so nobody can flood the app in a day. It is never shown, and it doesn't decide levels or stamps. */
export const XP: Record<Earns, number> = {
  rec: 20,
  answer: 15,
  list: 35,
  visit: 20,
  save: 2,
  comment: 5,
  endorsed: 5,
  thanked: 0,
  followed: 0,
  trail: 0,
}
export const PER_DAY: Record<Earns, number> = {
  rec: 5,
  answer: 5,
  list: 2,
  visit: 3,
  save: 5,
  comment: 3,
  endorsed: 10,
  thanked: 99,
  followed: 99,
  trail: 99,
}
export const DAY_LIMIT = 150

/** What counts as enough. `gem` is the most people who can be behind a place for it to still be a hidden gem, `fave` the fewest for it to be a favourite. */
export const ENOUGH = {
  recWords: 5,
  listPlaces: 3,
  commentWords: 6,
  visitWords: 3,
  gem: 2,
  fave: 8,
  sameText: 0.8,
  sameList: 0.7,
  visitAgainDays: 30,
}
/** Thanks and good calls that don't count: brand-new accounts, the same person over and over, pairs trading them. */
export const TRUST = { minAccountDays: 1, fromSamePerson: 3, traded: 3, windowDays: 30 }

/** Institutions and chains the whole city knows. However quiet they are here, they're no hidden gem. */
export const FAMOUS: readonly string[] = [
  'mtr',
  'vb',
  'ctr',
  'brahmins',
  'veena',
  'taaza',
  'rameshwaram',
  'airlines',
  'koshys',
  'nagarjuna',
  'shivaji',
  'meghana',
  'truffles',
  'toit',
  'thirdwave',
  'bluetokai',
  'lavonne',
  'glens',
  'corner',
  'vvpuram',
]

// ---- levels. Each one asks for things you've done, so nobody gets there by repeating something small.
export type Measure = 'finds' | 'tips' | 'areas' | 'foods' | 'gems' | 'people' | 'lists'
export const MEASURE: Record<Measure, (n: number) => string> = {
  finds: (n) => `Eat at ${n} different places`,
  tips: (n) => (n === 1 ? 'Recommend a place' : `Recommend ${n} places`),
  areas: (n) => `Explore ${n} neighbourhoods`,
  foods: (n) => `Try ${n} kinds of food`,
  gems: (n) => (n === 1 ? 'Find a hidden gem' : `Find ${n} hidden gems`),
  people: (n) => `Help ${n} people with your tips`,
  lists: (n) => (n === 1 ? 'Publish a collection' : `Publish ${n} collections`),
}
export const LEVELS: readonly { name: string; line: string; needs: Partial<Record<Measure, number>> }[] = [
  { name: 'Curious Explorer', line: 'You came for the food', needs: {} },
  { name: 'Food Scout', line: 'You go out and report back', needs: { finds: 3, tips: 1 } },
  { name: 'Hidden Gem Hunter', line: 'You find places before the crowd does', needs: { finds: 8, areas: 3, gems: 2 } },
  {
    name: 'Local Foodie',
    line: 'You know your way around the city by taste',
    needs: { finds: 15, areas: 5, foods: 5, people: 5 },
  },
  {
    name: 'Taste Curator',
    line: 'People plan their weekends around your picks',
    needs: { finds: 25, lists: 2, people: 20 },
  },
]

// ---- the Food Passport
type Page = 'hood' | 'food' | 'mile'
export const PAGES: Record<Page, [string, string]> = {
  hood: ['Neighbourhoods', 'Eat at two places in one area'],
  food: ['Kinds of food', 'Eat at two places of one kind'],
  mile: ['Milestones', 'For what you find and share'],
}
/** `tint` is the field behind the picture. `area` and `cats` say which finds fill it. */
type Stamp = {
  page: Page
  name: string
  line: string
  goal: number
  art: string
  tint: 'orange' | 'blue' | 'peach' | 'sky' | 'sand'
  area?: string
  cats?: string[]
  /** What to say when it lands. */ won?: string
}
const hood = (name: string, art: string, tint: Stamp['tint'], of: string, area = name): Stamp => ({
    page: 'hood',
    name,
    line: of,
    goal: 2,
    art,
    tint,
    area,
  }),
  food = (name: string, line: string, art: string, tint: Stamp['tint'], cats: string[]): Stamp => ({
    page: 'food',
    name,
    line,
    goal: 2,
    art,
    tint,
    cats,
  })
export const STAMPS = {
  indiranagar: hood('Indiranagar', 'st-metro', 'peach', 'For the Purple Line, and everything a walk from it'),
  koramangala: hood('Koramangala', 'st-signal', 'sand', 'For the signal everyone gives directions from'),
  hsr: hood('HSR Layout', 'st-duck', 'orange', 'For the birds on Agara Lake'),
  jayanagar: hood('Jayanagar', 'st-tree', 'peach', 'For the tree-lined blocks'),
  basavanagudi: hood('Basavanagudi', 'st-peanut', 'blue', 'For Kadalekai Parishe, the groundnut fair'),
  malleshwaram: hood('Malleshwaram', 'st-flowers', 'sky', 'For the flower market'),
  central: hood('Central Bengaluru', 'st-bandstand', 'blue', 'For the bandstand in Cubbon Park'),
  tiffin: food('Tiffin time', 'Two breakfast or South Indian places', 'idli', 'orange', ['breakfast', 'south']),
  coffee: food('Coffee run', 'Two cafes or coffee roasters', 'pourover', 'sand', ['coffee', 'cafes']),
  meals: food('Full plate', 'Two places for biryani or meals', 'biryani', 'blue', ['meals']),
  street: food('Street side', 'Two street food spots', 'chaat', 'sand', ['street']),
  bakery: food('Fresh batch', 'Two bakeries', 'croissant', 'orange', ['bakery']),
  dessert: food('Sweet tooth', 'Two places for dessert', 'sundae', 'sky', ['dessert']),
  western: food('Burger and slice', 'Two places for burgers or pizza', 'burger', 'peach', ['western']),
  pubs: food('Pub night', 'Two pubs', 'beer', 'blue', ['pubs']),
  first: {
    page: 'mile',
    name: 'First find',
    line: 'Tell people about the first place you ate at',
    goal: 1,
    won: 'Your passport is open',
    art: 'st-cloche',
    tint: 'sand',
  },
  gem: {
    page: 'mile',
    name: 'Hidden gem',
    line: 'Eat somewhere only one or two people have mentioned',
    goal: 1,
    won: 'Word hasn\u2019t got round about this one yet',
    art: 'st-gem',
    tint: 'sky',
  },
  fave: {
    page: 'mile',
    name: 'Crowd favourite',
    line: 'Eat at three places people here keep recommending',
    goal: 3,
    won: 'Three places this city swears by',
    art: 'st-heart',
    tint: 'peach',
  },
  trail: {
    page: 'mile',
    name: 'Trail finished',
    line: "Go to every place in someone's collection",
    goal: 1,
    won: 'Every stop, start to finish',
    art: 'st-flag',
    tint: 'blue',
  },
  curator: {
    page: 'mile',
    name: 'First collection',
    line: 'Publish a collection of three places or more',
    goal: 1,
    won: 'People can follow your list now',
    art: 'lists',
    tint: 'orange',
  },
  taste: {
    page: 'mile',
    name: 'Trusted taste',
    line: 'Ten people find your tips helpful',
    goal: 10,
    won: 'Ten people have found your tips helpful',
    art: 'st-spoon',
    tint: 'blue',
  },
  company: {
    page: 'mile',
    name: 'Good company',
    line: 'Five people thank you for a comment',
    goal: 5,
    won: 'Five people were glad you joined in',
    art: 'st-talk',
    tint: 'peach',
  },
  spree: {
    page: 'mile',
    name: 'Up for anything',
    line: 'Finish five challenges',
    goal: 5,
    won: 'That\u2019s five challenges done',
    art: 'st-chilli',
    tint: 'sand',
  },
} satisfies Record<string, Stamp>
export type StampId = keyof typeof STAMPS
export const STAMP_IDS = Object.keys(STAMPS) as StampId[]
export const stamp = (id: StampId): Stamp => STAMPS[id]

// ---- challenges. One from each group at a time. No deadline: each stays until it's done, then the next one steps in.
export type ChallengeId =
  'cafes' | 'hood' | 'newfood' | 'gem' | 'trail' | 'sharer' | 'visits' | 'curator' | 'helper' | 'saver' | 'taker'
/** `goal` is [the first time round, every time after]. */
export const CHALLENGES: Record<
  ChallengeId,
  { group: 0 | 1 | 2; name: string; line: (n: number) => string; goal: [number, number] }
> = {
  cafes: { group: 0, name: 'Cafe hopping', line: (n) => `Find ${n} new cafes`, goal: [3, 5] },
  newfood: {
    group: 0,
    name: 'Something different',
    line: () => "Try a kind of food you haven't told us about yet",
    goal: [1, 1],
  },
  hood: {
    group: 0,
    name: 'Off your usual route',
    line: (n) => `Eat at ${n} places in an area that's new to you`,
    goal: [2, 3],
  },
  gem: {
    group: 0,
    name: 'Off the radar',
    line: (n) =>
      n > 1
        ? `Eat at ${n} places only one or two people have mentioned`
        : 'Eat at a place only one or two people have mentioned',
    goal: [1, 2],
  },
  trail: { group: 0, name: 'Follow the trail', line: () => "Go to every place in someone's collection", goal: [1, 1] },
  visits: { group: 1, name: 'How was it?', line: (n) => `Say how ${n} visits went`, goal: [3, 5] },
  sharer: { group: 1, name: 'Pass it on', line: (n) => `Recommend ${n} places you like`, goal: [3, 4] },
  curator: {
    group: 1,
    name: 'Set the table',
    line: () => 'Publish a collection of three places or more',
    goal: [1, 1],
  },
  taker: {
    group: 2,
    name: 'Take their word',
    line: (n) => `Eat at ${n} places someone here recommended`,
    goal: [2, 4],
  },
  saver: {
    group: 2,
    name: 'Same taste',
    line: (n) => `Save ${n} tips from people who like what you like`,
    goal: [5, 5],
  },
  helper: {
    group: 2,
    name: 'Lend a hand',
    line: (n) => (n > 1 ? `Answer ${n} people's questions with a place` : "Answer someone's question with a place"),
    goal: [1, 3],
  },
}

/** Why something doesn't count, in words a person can act on. */
export const WHY = {
  repeat: "You've already told people about this place",
  thin: 'A little more detail makes this count',
  copy: 'This is close to something you already posted',
  short: 'Three places or more makes this count',
  source: 'Say where you heard about it to make this count',
  photo: 'A few words or a photo puts this in your passport',
  limit: '',
  self: 'This one is your own',
  notip: 'Nobody has recommended it yet',
  newcomer: 'From a very new account',
  pair: 'Same person, several times',
  traded: 'Traded good calls',
} as const
export type Why = keyof typeof WHY
