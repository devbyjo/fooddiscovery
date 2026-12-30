import { useEffect, useRef } from 'react'
import { CaretRightIcon, MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react'
import { AREAS, CATS, INTENTS, type Cat, type Intent } from '../lib/data'
import { findPlaces, matching, norm } from '../lib/guess'
import { go, plural, useStore, type Filters } from '../lib/store'
import { Art, Dish, type ArtName } from '../components/Art'
import { TALKED } from '../lib/buzz'
import { AskRow, ListTile, PlaceRow } from '../components/posts'
import { PersonRow } from '../components/people'
import { hour, Keep, Shelf, Stack } from '../components/cards'
import { answered, picks } from '../lib/taste'
import { peek } from '../components/RouteSheet'
import { cn } from '../lib/cn'
import { STAMPS } from '../game/rules'
import { Avatar, Button, Chip, Empty, LIT, Tabs } from '../components/ui'

/** Set just before coming here from the search bar on the map, so you can start typing straight away. */
export const searchNow = { on: false }

function SearchBox() {
  const s = useStore(),
    f = s.filters,
    ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (searchNow.on) {
      searchNow.on = false
      ref.current?.focus({ preventScroll: true })
      ref.current?.select()
    }
  }, [])
  return (
    <div className="relative">
      <label htmlFor="search" className="sr-only">
        Search places, questions, collections and people
      </label>
      <MagnifyingGlassIcon size={22} aria-hidden className="absolute top-4 left-4 z-10 text-foreground" />
      <input
        ref={ref}
        id="search"
        type="text"
        enterKeyHint="search"
        value={f.q ?? ''}
        onChange={(e) => {
          s.setFilters({ ...f, q: e.target.value })
        }}
        placeholder="Dosa, date night, Karthik…"
        className={cn(
          'peer h-13.5 w-full rounded-ctl border-[1.5px] border-input bg-surface pr-12 pl-12 text-[17px] text-foreground placeholder:text-muted-foreground',
          LIT,
        )}
      />
      {f.q && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => s.setFilters({ ...f, q: '' })}
          className="absolute top-1.5 right-1.5 grid size-10.5 place-items-center rounded-ctl hover:bg-accent"
        >
          <XIcon size={20} aria-hidden />
        </button>
      )}
    </div>
  )
}
/** A kind picked on the map stays on the map. It only becomes a search when you search. */
export const filtering = (f: Filters) => !!(f.q?.trim() || f.area || f.good || f.tab)
/** Search on top; below it, things to stumble on until you look for something, then results that also light up on the map. */
export function Explore() {
  const s = useStore(),
    f = s.filters,
    on = filtering(f),
    kind = f.good ? INTENTS[f.good as Intent].label : f.cat ? CATS[f.cat as Cat] : '',
    what = kind && f.area ? `${kind} in ${f.area}` : kind || f.area || 'Find'
  return (
    <div className="px-5 pt-3 pb-34">
      <div className="mb-4 flex items-end justify-between gap-3">
        <h1 className={cn('display', what.length > 16 ? 'text-[31px]' : 'text-[38px]')}>{on ? what : hour()[1]}</h1>
        {on && (
          <Button look="outline" small className="shrink-0" onClick={() => s.setFilters({})}>
            Clear
          </Button>
        )}
      </div>
      <SearchBox />
      {on ? <Results /> : <Browse />}
    </div>
  )
}
const HOODS = Object.values(STAMPS).filter((x) => 'area' in x && x.area) as {
  name: string
  area: string
  art: ArtName
  tint: string
}[]
function Browse() {
  const s = useStore(),
    open = (f: Filters) => {
      s.setFilters(f)
      document.getElementById('scroller')?.scrollTo(0, 0)
      peek()
    }
  const mine =
    s.joined && (answered(s.me.eats) || s.me.areas.length)
      ? picks(s.places, s.me.eats ?? { likes: [], with: [] }, s.me.areas, 8)
      : []
  // tips from people whose food answers overlap with yours, one each, for places you haven't been to or saved
  const same = s.joined
    ? s.recs
        .filter(
          (r, i, all) =>
            s.near.includes(r.by) &&
            !s.beenTo(r.place).includes('you') &&
            !s.isSaved('place', r.place) &&
            !mine.slice(0, 3).some((m) => m.p.id === r.place) &&
            all.findIndex((x) => x.place === r.place) === i,
        )
        .sort((a, b) => b.up - a.up)
        .filter((r, i, all) => all.findIndex((x) => x.by === r.by) === i)
        .slice(0, 6)
    : []
  const answers = (id: string) => new Set(s.recs.filter((r) => r.askId === id).map((r) => r.place)).size
  const asks = s.asks
    .filter((a) => a.by !== 'you')
    .map((a) => ({ a, n: answers(a.id) }))
    .sort((x, y) => Number(x.n > 0) - Number(y.n > 0) || y.a.at - x.a.at)
    .slice(0, 6)
  return (
    <div>
      <Stack onDone={() => s.setFilters({})} />
      <Shelf title="What's the occasion?" className="mt-10">
        {(Object.keys(INTENTS) as Intent[]).map((k) => (
          <li key={k} className="w-34 shrink-0 snap-start">
            <button
              type="button"
              onClick={() => open({ good: k })}
              className="press flex h-42 w-full flex-col overflow-hidden rounded-tile text-left text-on-field"
              style={{ background: `var(--field-${INTENTS[k].tint})` }}
            >
              <span className="title px-3.5 pt-3.5 text-[19px]">{INTENTS[k].label}</span>
              <span className="mt-auto block h-24 w-full px-3 pb-3">
                <Dish kind={INTENTS[k].dish} floor />
              </span>
            </button>
          </li>
        ))}
      </Shelf>
      <section aria-labelledby="hoods" className="mt-11">
        <h2 id="hoods" className="display text-[26px]">
          Pick a side of town
        </h2>
        <ul className="mt-4 grid grid-cols-2 gap-2.5 @xl:grid-cols-4">
          {HOODS.map((h, i) => {
            const all = s.places.filter((p) => p.area === h.area),
              got = s.joined ? new Set(s.progress.finds.filter((x) => x.area === h.area).map((x) => x.place)).size : 0
            return (
              <li key={h.area} className={cn(i === HOODS.length - 1 && '@max-xl:col-span-2')}>
                <button
                  type="button"
                  onClick={() => open({ area: h.area })}
                  className="press relative flex h-32 w-full flex-col overflow-hidden rounded-tile p-3.5 text-left text-on-field"
                  style={{ background: `var(--field-${h.tint})` }}
                >
                  <span className="title relative z-10 text-[19px]">{h.name}</span>
                  <span className="relative z-10 text-[14px] opacity-80">
                    {got ? `${got} of ${all.length} eaten` : plural(all.length, 'place')}
                  </span>
                  <span className="absolute -right-2 -bottom-3 size-24">
                    <Art name={h.art} />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>
      <Shelf title="Can you help?" note="People stuck for somewhere to eat" more={['All questions', () => go('asks')]}>
        {asks.map(({ a, n }) => {
          const w = s.person(a.by)
          return (
            <li key={a.id} className="w-68 shrink-0 snap-start">
              <a
                href={'#ask-' + a.id}
                className="press flex h-full min-h-44 flex-col rounded-tile field-peach p-4 text-on-field"
              >
                <span className="flex items-center gap-2 text-[15px] font-semibold">
                  <Avatar who={w} size={30} />
                  {w.name.split(' ')[0]}
                </span>
                <span className="title mt-3 line-clamp-4 text-[20px] text-pretty">{a.title}</span>
                <span className="mt-auto flex items-center gap-1 pt-3 text-[15px] font-semibold">
                  {n ? `See ${plural(n, 'answer')}` : 'Be the first to answer'}
                  <CaretRightIcon size={15} aria-hidden />
                </span>
              </a>
            </li>
          )
        })}
      </Shelf>
      <Shelf title="Collections" note="Lists people made for their friends" more={['See all', () => go('lists')]}>
        {[...s.lists]
          .sort((a, b) => b.saves - a.saves)
          .map((l) => (
            <li key={l.id} className="flex w-62 shrink-0 snap-start">
              <ListTile l={l} className="w-full" />
            </li>
          ))}
      </Shelf>
      <a
        href="#buzz"
        className="press mt-11 flex items-center gap-3 overflow-hidden rounded-tile field-orange py-4 pr-4 pl-3 text-on-field"
      >
        <span className="w-24 shrink-0">
          <Art name="buzz" className="h-auto" />
        </span>
        <span className="flex-1">
          <span className="title block text-[23px]">Buzzing around town</span>
          <span className="mt-1 block text-[15px] leading-snug">
            {TALKED.slice(0, 2)
              .map((x) => s.place(x.id).name)
              .join(', ')}{' '}
            and {TALKED.length - 2} more places people are posting about
          </span>
        </span>
      </a>
      {same.length > 1 && (
        <Shelf title="Same taste as you" note="Tips from people who like the food you like">
          {same.map((r) => {
            const p = s.place(r.place),
              w = s.person(r.by)
            return (
              <li key={r.id} className="relative flex w-68 shrink-0 snap-start flex-col rounded-tile card p-4">
                <a href={'#person-' + w.id} className="flex items-center gap-2.5 pr-10 font-semibold hover:underline">
                  <Avatar who={w} size={34} />
                  {w.name}
                </a>
                <a href={'#rec-' + r.id} className="group mt-3 flex flex-1 gap-3">
                  <span className="flex-1">
                    <span className="title block text-xl group-hover:underline">{p.name}</span>
                    <span className="meta block">{p.area}</span>
                    <span className="voice mt-1.5 line-clamp-3 text-[16px]">{r.text}</span>
                  </span>
                </a>
                <Keep p={p} via={r.id} className="absolute top-2.5 right-2" />
              </li>
            )
          })}
        </Shelf>
      )}
      <section className="mt-11">
        <h2 className="display text-[26px]">Or go by craving</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {(Object.keys(CATS) as Cat[]).map((k) => (
            <Chip key={k} onClick={() => open({ cat: k, tab: 'places' })}>
              {CATS[k]}
            </Chip>
          ))}
        </div>
      </section>
    </div>
  )
}

function Results() {
  const s = useStore(),
    f = s.filters,
    tab = f.tab ?? 'places',
    q = norm(f.q ?? '')
  const has = (...t: (string | undefined)[]) =>
    !q || q.split(' ').every((w) => norm(t.filter(Boolean).join(' ')).includes(w))
  const byName = new Set(findPlaces(f.q ?? '', s.places, 20).map((p) => p.id))
  const places = matching(f.q ?? '', s.places, s.recs)
    .filter(
      (p) =>
        (!f.area || p.area === f.area) &&
        (!f.cat || p.cats.includes(f.cat as Cat)) &&
        (!f.good || p.good.includes(f.good as Intent)),
    )
    .map((p) => ({ p, recs: s.recs.filter((r) => r.place === p.id) }))
    .sort((a, b) => b.recs.length - a.recs.length)
  const ids = new Set(places.map((x) => x.p.id)),
    narrowed = !!(f.area || f.cat || f.good)
  const asks = s.asks.filter(
    (a) =>
      (!f.area || a.area === f.area) &&
      (!f.cat || a.cat === f.cat) &&
      has(a.title, a.body, a.area) &&
      (!f.good || s.recs.some((r) => r.askId === a.id && ids.has(r.place))),
  )
  const lists = s.lists.filter(
    (l) =>
      (q ? has(l.title, l.desc) || l.items.some((i) => byName.has(i.place)) : true) &&
      (!narrowed || l.items.some((i) => ids.has(i.place))),
  )
  const people = s.people.filter(
    (p) => p.id !== 'you' && (!f.area || p.area === f.area) && has(p.name, p.taste, p.area, ...p.tags),
  )
  const set = (x: Partial<Filters>) => s.setFilters({ ...f, ...x })
  const count = { places: places.length, asks: asks.length, lists: lists.length, people: people.length }[tab]
  const question = [
    f.good ? INTENTS[f.good as Intent].label : f.cat ? CATS[f.cat as Cat] : f.q || 'Somewhere good',
    f.area && 'in ' + f.area,
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <div>
      <div
        className="no-bar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 @xl:mx-0 @xl:flex-wrap @xl:px-0"
        role="group"
        aria-label="Areas"
      >
        <Chip on={!f.area} onClick={() => set({ area: undefined })}>
          All areas
        </Chip>
        {AREAS.map((a) => (
          <Chip key={a} on={f.area === a} onClick={() => set({ area: f.area === a ? undefined : a })}>
            {a}
          </Chip>
        ))}
      </div>
      <div
        className="no-bar -mx-5 mt-2 flex gap-2 overflow-x-auto px-5 @xl:mx-0 @xl:flex-wrap @xl:px-0"
        role="group"
        aria-label="Occasions"
      >
        {(Object.keys(INTENTS) as Intent[]).map((k) => (
          <Chip key={k} on={f.good === k} onClick={() => set({ good: f.good === k ? undefined : k })}>
            {INTENTS[k].label}
          </Chip>
        ))}
      </div>
      {f.cat && (
        <div className="mt-2">
          <Chip on onClick={() => set({ cat: undefined })}>
            {CATS[f.cat as Cat]}
            <XIcon size={16} aria-hidden />
            <span className="sr-only">Remove filter</span>
          </Chip>
        </div>
      )}
      <Tabs
        className="mt-5 mb-7"
        label="Kind of result"
        value={tab}
        onChange={(t) => set({ tab: t })}
        items={[
          ['places', 'Places', places.length],
          ['asks', 'Questions', asks.length],
          ['lists', 'Collections', lists.length],
          ['people', 'People', people.length],
        ]}
      />
      <p className="sr-only" role="status">
        {plural(count, 'result')}
      </p>
      {!count ? (
        <Empty
          title="Nobody has covered this yet"
          text="Loosen a filter, or ask. Someone here probably knows."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => s.openComposer({ kind: 'ask', text: question })}>Ask the community</Button>
              <Button look="outline" onClick={() => s.setFilters({})}>
                Clear filters
              </Button>
            </div>
          }
        />
      ) : tab === 'places' ? (
        <ul className="grid gap-7">
          {places.map(({ p, recs }) => {
            const top = [...recs].sort((a, b) => Number(b.been) - Number(a.been) || b.up - a.up)[0]
            return (
              <li key={p.id}>
                <PlaceRow
                  as="h2"
                  p={p}
                  line={
                    top ? (
                      <p className="line-clamp-2">
                        <strong className="font-semibold">{s.person(top.by).name.split(' ')[0]}:</strong>{' '}
                        <span className="voice text-base">{top.text}</span>
                      </p>
                    ) : (
                      <p className="text-muted-foreground">
                        In {plural(s.lists.filter((l) => l.items.some((i) => i.place === p.id)).length, 'collection')}.
                        No recommendations yet.
                      </p>
                    )
                  }
                />
              </li>
            )
          })}
        </ul>
      ) : tab === 'asks' ? (
        <div className="-mt-3 divide-y divide-border">
          {asks.map((a) => (
            <AskRow key={a.id} a={a} />
          ))}
        </div>
      ) : tab === 'lists' ? (
        <div className="grid gap-3 @xl:grid-cols-2">
          {lists.map((l) => (
            <ListTile key={l.id} l={l} />
          ))}
        </div>
      ) : (
        <ul className="grid gap-5">
          {people.map((p) => (
            <li key={p.id}>
              <PersonRow p={p} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
