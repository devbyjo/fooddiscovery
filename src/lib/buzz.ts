import type { Place } from './data'

/* What people outside Tindi are recommending: a snapshot, read on the date below.
   Each line is our own short summary with a link to the original. Posts by restaurants, promoters and bots were left out.
   To refresh it, add to SOURCES and MENTIONS. When Tindi has a server, this file is what a scheduled job should produce. */
export const CHECKED = '2026-12-27'
export type Source = { at: string; url: string; from: 'X' | 'guide'; name?: string }

const x = (id: string, at: string): Source => ({ at, url: 'https://x.com/i/status/' + id, from: 'X' })
const g = (name: string, at: string, url: string): Source => ({ at, url, from: 'guide', name })
export const SOURCES = {
  pai: x('2133755863316013090', '2026-12-18'),
  topten: x('2123074468662718830', '2026-11-18'),
  goan: x('2079184906308165859', '2026-07-20'),
  pizza: x('2048395531358236935', '2026-04-26'),
  sambar: x('2045826226762461602', '2026-04-19'),
  andhra: x('2041400415674347877', '2026-04-07'),
  bars: x('2040672434861359463', '2026-04-05'),
  slice: x('2040329369454092301', '2026-04-04'),
  coffee: x('2006021700992082066', '2025-12-30'),
  avare: x('2005138280166375732', '2025-12-28'),
  underrated: x('1995458634445107612', '2025-12-01'),
  dosa: x('1995172339114549466', '2025-11-30'),
  fourps: x('1973336258496831683', '2025-10-01'),
  quaint: x('1970409663444459948', '2025-09-23'),
  orderly: x('1964180733662282062', '2025-09-06'),
  curly: g(
    'Curly Tales',
    '2026-11-30',
    'https://curlytales.com/india/food/bored-of-your-usual-spots-new-restaurants-in-bengaluru-to-eat-drink-chill-at/',
  ),
  balcony: g(
    'The Balcony Stories',
    '2026-12-17',
    'https://thebalconystories.com/where-to-eat-christmas-bengaluru-2026/',
  ),
  esquire: g(
    'Esquire India',
    '2026-12-10',
    'https://www.esquireindia.co.in/food-and-drinks/what-to-eat/esquire-india-december-2026-hotlist-must-visit-cafes-and-restaurants-across-bengaluru-mumbai-and-more',
  ),
  tripzilla: g(
    'TripZilla',
    '2026-09-09',
    'https://www.tripzilla.in/travel/bangalore/new-cafes-in-bengaluru-you-should-know-about-in-september-2026/27614',
  ),
  desk: g('holydamn', '2026-12-20', 'https://holydamn.in/bangalore-work-cafes/'),
  social: g('Social Offline', '2026-06-01', 'https://socialoffline.in/blogs/best-cafes-in-bangalore/'),
} satisfies Record<string, Source>
export type SourceId = keyof typeof SOURCES

const MENTIONS: [place: string, source: SourceId, line: string][] = [
  ['bengalurucafe', 'sambar', 'One of three picks for proper Karnataka-style sambar.'],
  ['bengalurucafe', 'avare', 'Went for the avarebele menu in Malleshwaram and loved the rava idli.'],
  ['bengalurucafe', 'dosa', 'Couldn\u2019t get over the dosa, and praised the soft vadas too.'],
  ['bengalurucafe', 'orderly', 'Liked the food, the calm queue and the building in Malleshwaram.'],
  ['ctr', 'topten', 'On a personal top ten for the city.'],
  ['ctr', 'sambar', 'Named for its sambar.'],
  ['ctr', 'underrated', 'The dosa pick on a South Indian list.'],
  ['vb', 'topten', 'Fourth on a personal top ten.'],
  ['vb', 'underrated', 'Shares the dosa spot with CTR.'],
  ['beanlore', 'coffee', 'Third best place to work, after 50 cafes in a year. That was the HSR branch.'],
  ['beanlore', 'quaint', 'A new find in Indiranagar: lovely room, great coffee.'],
  ['meghana', 'topten', 'On a personal top ten for the city.'],
  ['meghana', 'dosa', 'Called a favourite biryani, in passing.'],
  ['guhfa', 'pai', 'Dinner in a room built like a cave.'],
  ['farmlore', 'topten', 'First on a personal top ten.'],
  ['karavalli', 'topten', 'Second on a personal top ten.'],
  ['mtr', 'topten', 'Fifth on a personal top ten.'],
  ['toit', 'topten', 'On a personal top ten for the city.'],
  ['truffles', 'topten', 'On a personal top ten for the city.'],
  ['koshys', 'topten', 'Closes a personal top ten.'],
  ['janot', 'goan', 'A long, thrilled review. The bread and dips, the bisque and a chorizo pancake stood out.'],
  ['brik', 'pizza', 'Happy about the new JP Nagar branch.'],
  ['slice', 'slice', 'A reply calls it the best pizza in the city.'],
  ['fourps', 'fourps', 'Tried many pizza places, keeps going back to this one.'],
  ['rameshwaram', 'sambar', 'Named for its sambar.'],
  ['nagarjuna', 'andhra', 'Says the Andhra meal is a must. Several replies disagree.'],
  ['una', 'bars', 'Top speakeasy pick. Good cocktails, and food that keeps up.'],
  ['forbidden', 'bars', 'For the chicken ghee roast and a twist on the picante.'],
  ['soka', 'bars', 'Busy, friendly, and good for meeting people.'],
  ['paper', 'coffee', 'Best place to work, after 50 cafes in a year.'],
  ['bluetokai', 'coffee', 'Second best place to work. That was the Koramangala branch.'],
  ['subko', 'coffee', 'Best atmosphere, after 50 cafes in a year.'],
  ['araku', 'coffee', 'Third for atmosphere, after 50 cafes in a year.'],
  ['groundup', 'coffee', 'Best pour over, after 50 cafes in a year.'],
  ['benki', 'coffee', 'Second best pour over of the year.'],
  ['bonomi', 'coffee', 'Best cold brew of the year.'],
  ['naivedyam', 'underrated', 'For idli and dosa.'],
  ['sanman', 'underrated', 'For the vada.'],
  ['veena', 'underrated', 'For the idli.'],
  ['khanavali', 'underrated', 'For Uttara Karnataka food.'],
  ['kura', 'balcony', 'Christmas menu until the end of December, and croissants.'],
  ['kura', 'tripzilla', 'New cafe with its own bakery and a weekly coffee tasting.'],
  ['glasshouse', 'esquire', 'New 160-seat rooftop with a wide menu.'],
  ['mala', 'curly', 'New Chengdu-style Chinese.'],
  ['mamacita', 'curly', 'New taqueria and agave bar.'],
  ['bahati', 'curly', 'New rooftop on the 17th and 18th floors.'],
  ['supasan', 'curly', 'New Japanese izakaya.'],
  ['coffeeisland', 'curly', 'The Greek coffee chain\u2019s first cafe here.'],
  ['buco', 'curly', 'New bakehouse with Mangaluru flavours.'],
  ['goodfinds', 'curly', 'New cafe for coffee and simple meals.'],
  ['xaria', 'curly', 'New multi-cuisine place.'],
  ['paper', 'desk', 'Quiet, with plugs. No laptop rule.'],
  ['araku', 'desk', 'Reported to turn laptops away on busy days.'],
  ['subko', 'desk', 'Laptops move to a work zone when it fills up.'],
  ['lavonne', 'social', 'Picked for pastries and brunch.'],
  ['dyu', 'social', 'Picked for a leafy, slow afternoon.'],
  ['champaca', 'social', 'Picked for reading and quiet talk.'],
]

const p = (
  id: string,
  name: string,
  spot: string,
  area: string,
  cats: Place['cats'],
  cuisine: string,
  dish: Place['dish'],
  aka: string[] = [],
): Place => ({ id, name, spot, area, cats, cuisine, dish, good: [], aka })
/** Places Tindi first heard about this way. Areas come from the source or the place's own listing; when neither says, the area is just the city. */
export const FOUND: Place[] = [
  p(
    'bengalurucafe',
    'Bengaluru Cafe',
    '9th Main, 2nd Block',
    'Jayanagar',
    ['breakfast', 'south'],
    'Karnataka',
    'dosa',
    ['bangalore cafe'],
  ),
  p('beanlore', 'Beanlore Coffee Roasters', 'CMH Road', 'Indiranagar', ['cafes', 'coffee'], 'Coffee', 'pourover', [
    'beanlore',
  ]),
  p('guhfa', 'Guhfa', 'Bengaluru', 'Bengaluru', ['meals'], 'Indian', 'meals'),
  p('farmlore', 'Farmlore', 'Bengaluru', 'Bengaluru', ['meals'], 'Tasting menu', 'meals'),
  p('karavalli', 'Karavalli', 'Residency Road', 'Central Bengaluru', ['meals'], 'Southwest coast', 'meals'),
  p('janot', 'Janot', '1 MG-Lido Mall, MG Road', 'Central Bengaluru', ['meals'], 'Goan', 'meals'),
  p('slice', 'Serious Slice', 'Cunningham Road', 'Central Bengaluru', ['western'], 'Pizza', 'pizza'),
  p('fourps', 'Pizza 4P\u2019s', '12th Main', 'Indiranagar', ['western'], 'Pizza', 'pizza', ['pizza 4ps', '4ps']),
  p('una', 'Una Hacienda', 'Bengaluru', 'Bengaluru', ['pubs'], 'Cocktail bar', 'iced'),
  p('forbidden', '403 Forbidden Bar', 'Bengaluru', 'Bengaluru', ['pubs'], 'Cocktail bar', 'iced'),
  p('soka', 'Soka Bar', 'Bengaluru', 'Bengaluru', ['pubs'], 'Cocktail bar', 'iced'),
  p('subko', 'Subko', '100 Feet Road', 'Indiranagar', ['cafes', 'coffee', 'bakery'], 'Coffee and bakes', 'latte', [
    'subko craftery',
  ]),
  p('groundup', 'Ground Up', 'Jayanagar', 'Jayanagar', ['cafes', 'coffee'], 'Coffee', 'pourover'),
  p('benki', 'Benki', 'Bengaluru', 'Bengaluru', ['cafes', 'coffee'], 'Coffee', 'pourover'),
  p('bonomi', 'Bonomi Coffee', '4th Block', 'Koramangala', ['cafes', 'coffee'], 'Coffee', 'iced', ['bonomi']),
  p('naivedyam', 'Naivedyam', 'Jayanagar', 'Jayanagar', ['breakfast', 'south'], 'South Indian', 'idli'),
  p('sanman', 'Hotel Sanman', 'Seshadripuram', 'Seshadripuram', ['breakfast', 'south'], 'South Indian', 'idli'),
  p(
    'khanavali',
    'Basaveshwara Khanavali',
    'Malleshwaram',
    'Malleshwaram',
    ['meals', 'south'],
    'Uttara Karnataka',
    'meals',
  ),
  p('kura', 'Kura', 'Double Road', 'Indiranagar', ['cafes', 'bakery'], 'Coffee and bakes', 'croissant'),
  p('glasshouse', 'The Glasshouse', 'New BEL Road', 'New BEL Road', ['pubs'], 'Rooftop, wide menu', 'beer'),
  p('mala', 'M\u00e1 L\u00e0 Kitchen', '100 Feet Road', 'Indiranagar', ['meals'], 'Chengdu Chinese', 'meals', [
    'ma la kitchen',
    'mala',
  ]),
  p('mamacita', 'Mamacita', 'Church Street', 'Central Bengaluru', ['pubs'], 'Mexican', 'chaat'),
  p('bahati', 'Bahati', 'Kasturba Road', 'Central Bengaluru', ['pubs'], 'Indian and street food', 'chaat'),
  p('supasan', 'Supa San', 'Bagmane Solarium City', 'Whitefield', ['pubs'], 'Japanese', 'beer'),
  p('coffeeisland', 'Coffee Island', 'Aswan Plaza', 'Koramangala', ['cafes', 'coffee'], 'Coffee', 'latte'),
  p('buco', 'BuCo.', '6th Cross, Kodihalli', 'Indiranagar', ['cafes', 'bakery'], 'Bakehouse', 'croissant', ['buco']),
  p('goodfinds', 'Good Finds Cafe', '18th Main, 15th Cross', 'JP Nagar', ['cafes'], 'Cafe', 'latte'),
  p('xaria', 'Xaria', 'RR Nagar', 'RR Nagar', ['meals'], 'Multi-cuisine', 'meals'),
]

export type Mention = Source & { line: string }
export const mentions = (place: string): Mention[] =>
  MENTIONS.filter((m) => m[0] === place)
    .map(([, s, line]) => ({ ...SOURCES[s], line }))
    .sort((a, b) => b.at.localeCompare(a.at))
const ranked = (from: Source['from']) =>
  [...new Set(MENTIONS.filter((m) => SOURCES[m[1]].from === from).map((m) => m[0]))].map((id) => ({
    id,
    all: mentions(id),
    hits: mentions(id).filter((m) => m.from === from),
  }))
/** Named most often first, then most recently. */
export const TALKED = ranked('X').sort(
  (a, b) => b.hits.length - a.hits.length || b.hits[0].at.localeCompare(a.hits[0].at),
)
/** Openings that a food guide covered in the last few months. */
const NEW = [
  'kura',
  'glasshouse',
  'mala',
  'mamacita',
  'bahati',
  'buco',
  'coffeeisland',
  'supasan',
  'goodfinds',
  'xaria',
]
export const OPENED = ranked('guide')
  .filter((x) => NEW.includes(x.id))
  .sort((a, b) => NEW.indexOf(a.id) - NEW.indexOf(b.id))
export const POSTS_READ = Object.values(SOURCES).filter((s) => s.from === 'X').length,
  GUIDES_READ = Object.values(SOURCES).filter((s) => s.from === 'guide').length

const day = (at: string, o: Intl.DateTimeFormatOptions) => new Date(at + 'T12:00:00').toLocaleDateString('en-GB', o)
export const checkedOn = day(CHECKED, { day: 'numeric', month: 'long', year: 'numeric' })
export const credit = (s: Source, short = false) =>
  s.from === 'X'
    ? (short ? '' : 'X, ') + day(s.at, { day: 'numeric', month: 'short', year: 'numeric' })
    : `${s.name}, ${day(s.at, { month: 'short', year: 'numeric' })}`

/** Turn a pasted link into "Instagram", "Reddit" and so on. Anything that isn't a web address comes back empty. */
export function siteOf(link?: string): string | undefined {
  try {
    const u = new URL(link!.trim())
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return
    const h = u.hostname.replace(/^(www|m|old|mobile)\./, '')
    return (
      (
        {
          'instagram.com': 'Instagram',
          'reddit.com': 'Reddit',
          'redd.it': 'Reddit',
          'x.com': 'X',
          'twitter.com': 'X',
          'youtube.com': 'YouTube',
          'youtu.be': 'YouTube',
        } as Record<string, string>
      )[h] ?? h
    )
  } catch {
    return
  }
}
