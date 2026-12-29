import { CheckCircleIcon, MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react'
import { AREAS, CATS, INTENTS, type Cat, type Intent } from '../lib/data'
import { findPlaces, norm } from '../lib/guess'
import { plural, useStore, type Filters } from '../lib/store'
import { Art, Dish } from '../components/Art'
import { TALKED } from '../lib/buzz'
import { AskRow, ListTile, Picture, PlaceRow, SaveAct } from '../components/posts'
import { PersonRow } from '../components/people'
import { alike, answered, because, picks } from '../lib/taste'
import { peek } from '../components/RouteSheet'
import { ChallengePeek } from '../components/progress'
import { cn } from '../lib/cn'
import { Avatar, Button, Chip, Empty, LIT, Tabs } from '../components/ui'

function SearchBox() {
  const s = useStore(), f = s.filters
  return (
    <div className="relative">
      <label htmlFor="search" className="sr-only">Search places, questions, collections and people</label>
      <MagnifyingGlassIcon size={22} aria-hidden className="absolute top-4 left-4 z-10 text-foreground" />
      <input id="search" type="text" enterKeyHint="search" value={f.q ?? ''} onChange={(e) => { s.setFilters({ ...f, q: e.target.value }) }} placeholder="Dosa, date night, Karthik…" className={cn('peer h-13.5 w-full rounded-ctl border-[1.5px] border-input bg-surface pr-12 pl-12 text-[17px] text-foreground placeholder:text-muted-foreground', LIT)} />
      {f.q && <button type="button" aria-label="Clear search" onClick={() => s.setFilters({ ...f, q: '' })} className="absolute top-1.5 right-1.5 grid size-10.5 place-items-center rounded-ctl hover:bg-accent"><XIcon size={20} aria-hidden /></button>}
    </div>
  )
}
const H = ({ children }: { children: string }) => <h2 className="display mt-11 mb-4 text-[26px]">{children}</h2>

export const filtering = (f: Filters) => !!(f.q?.trim() || f.area || f.cat || f.good || f.tab)
/** Search on top; below it, ways in until you pick one, then results that also light up on the map. */
export function Explore() {
  const s = useStore(), on = filtering(s.filters)
  return <div className="px-5 pt-9 pb-32"><h1 className="display mb-4 text-[36px]">{on ? 'Find' : 'Explore'}</h1><SearchBox />{on ? <Results /> : <Browse />}</div>
}
function Browse() {
  const s = useStore(), open = (f: Filters) => { s.setFilters(f); peek() }
  const mine = s.joined && (answered(s.me.eats) || s.me.areas.length) ? picks(s.places, s.me.eats ?? { likes: [], with: [] }, s.me.areas, 8) : []
  const found = new Set(s.joined ? s.progress.finds.map((f) => f.area) : []), tried = AREAS.filter((a) => found.has(String(a)))
  // tips from people whose food answers overlap with yours, one each, for places you haven't been to or saved
  const same = s.joined ? s.recs.filter((r, i, all) => s.near.includes(r.by) && !s.beenTo(r.place).includes('you') && !s.isSaved('place', r.place) && !mine.some((m) => m.p.id === r.place) && all.findIndex((x) => x.place === r.place) === i).sort((a, b) => b.up - a.up).filter((r, i, all) => all.findIndex((x) => x.by === r.by) === i).slice(0, 6) : []
  const waiting = s.asks.filter((a) => a.by !== 'you' && !s.recs.some((r) => r.askId === a.id))
  const busy = [...s.asks].map((a) => ({ a, n: s.recs.filter((r) => r.askId === a.id).length + s.comments.filter((c) => c.on === a.id).length })).filter((x) => x.n > 1).sort((x, y) => y.n - x.n).slice(0, 3)
  return (
    <div>
      <ul className="mt-5 grid grid-cols-2 gap-2.5">{([['asks', 'ask', 'Asks', waiting.length ? `${waiting.length} ${waiting.length === 1 ? 'needs' : 'need'} an answer` : 'Questions from people here', 'field-peach'], ['lists', 'lists', 'Collections', `${s.lists.length} to look through`, 'field-blue']] as const).map(([to, art, name, line, field]) => <li key={to}><a href={'#' + to} className={cn('press group flex size-full flex-col rounded-tile px-4 pt-3.5 pb-3 text-on-field', field)}><span className="title text-[22px] group-hover:underline">{name}</span><span className="text-[15px] leading-5">{line}</span><Art name={art} className="mx-auto mt-2 h-24" /></a></li>)}</ul>
      <a href="#buzz" className="group mt-2.5 flex items-center gap-4 rounded-tile field-orange py-3 pr-5 pl-3 text-on-field"><Art name="buzz" className="size-20 shrink-0" /><span><span className="title block text-[22px] group-hover:underline">Buzzing around town</span><span className="mt-0.5 block text-[15px]">{s.place(TALKED[0].id).name}, {s.place(TALKED[1].id).name} and {TALKED.length - 2} more, named by people on X</span></span></a>
      {mine.length > 0 && <section aria-labelledby="mine"><div className="mt-11 mb-4 flex items-baseline justify-between gap-3"><h2 id="mine" className="display text-[26px]">Picked for you</h2><button type="button" onClick={() => s.setSheet({ kind: 'edit', id: 'taste' })} className="press rounded-ctl font-semibold text-interactive hover:underline">Change</button></div>
        <ul className="no-bar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5">{mine.map(({ p, why }) => <li key={p.id} className="w-50 shrink-0 snap-start"><a href={'#place-' + p.id} className="group block"><Picture place={p} className="aspect-[4/3]" /><span className="title mt-2.5 block text-lg group-hover:underline">{p.name}</span><span className="block text-[15px] text-muted-foreground">{because(why)}</span></a></li>)}</ul></section>}
      {same.length > 1 && <section aria-labelledby="same"><h2 id="same" className="display mt-11 text-[26px]">Same taste as you</h2><p className="mt-1.5 mb-4 text-muted-foreground">Tips from people who like the food you like.</p>
        <ul className="no-bar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5">{same.map((r) => { const p = s.place(r.place), w = s.person(r.by); return <li key={r.id} className="flex w-68 shrink-0 snap-start flex-col rounded-tile card p-4 pb-2"><a href={'#person-' + w.id} className="flex items-center gap-2.5 font-semibold hover:underline"><Avatar who={w} size={34} />{w.name}</a><a href={'#rec-' + r.id} className="group mt-3 block flex-1"><span className="title block text-xl group-hover:underline">{p.name}</span><span className="meta block">{p.area}</span><span className="voice mt-1.5 line-clamp-3">{r.text}</span></a><span className="mt-1"><SaveAct kind="place" id={p.id} name={p.name} via={r.id} /></span></li> })}</ul></section>}
      <ChallengePeek among={['hood', 'saver', 'gem', 'cafes', 'newfood', 'trail']} className="mt-8" />
      <H>What's the occasion?</H>
      <ul className="grid grid-cols-2 gap-2.5 @xl:grid-cols-3">{(Object.keys(INTENTS) as Intent[]).map((k) => <li key={k}><button type="button" onClick={() => open({ good: k })} className="group flex size-full flex-col overflow-hidden rounded-tile text-left text-on-field" style={{ background: `var(--${INTENTS[k].tint})` }}><span className="title px-4 pt-3.5 text-[22px] group-hover:underline">{INTENTS[k].label}</span><span className="mx-auto block mt-2 h-28 w-full px-4 pb-4 @xl:h-32"><Dish kind={INTENTS[k].dish} /></span></button></li>)}</ul>
      <H>By area</H>
      {tried.length > 0 && <p className="-mt-3 mb-3 text-muted-foreground">{tried.length < AREAS.length ? `You've eaten in ${tried.length} of ${AREAS.length}.` : "You've eaten in all of them."}</p>}
      <ul className="grid grid-cols-1 border-t border-border @xl:grid-cols-2 @xl:gap-x-8">{AREAS.map((a) => <li key={a} className="border-b border-border"><button type="button" onClick={() => open({ area: a })} className="flex h-14 w-full items-center justify-between gap-3 text-left hover:underline"><span className="title flex items-center gap-2 text-xl">{a}{tried.includes(a) && <CheckCircleIcon size={20} weight="fill" className="text-interactive" aria-label="tried" />}</span><span className="meta tabular-nums">{plural(s.places.filter((p) => p.area === a).length, 'place')}</span></button></li>)}</ul>
      <H>By kind</H>
      <div className="flex flex-wrap gap-2">{(Object.keys(CATS) as Cat[]).map((k) => <Chip key={k} onClick={() => open({ cat: k })}>{CATS[k]}</Chip>)}</div>
      <H>Collections people save</H>
      <div className="no-bar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5">{[...s.lists].sort((a, b) => b.saves - a.saves).map((l) => <ListTile key={l.id} l={l} className="w-62 shrink-0 snap-start" />)}</div>
      <div className="mt-11 grid gap-x-8 gap-y-11 @xl:grid-cols-2">
        <section><h2 className="display text-[26px]">Busy conversations</h2><div className="mt-1 divide-y divide-border">{busy.map(({ a }) => <AskRow key={a.id} a={a} />)}</div></section>
        {waiting.length > 0 && <section><h2 className="display text-[26px]">Waiting for an answer</h2><div className="mt-1 divide-y divide-border">{waiting.slice(0, 3).map((a) => <AskRow key={a.id} a={a} />)}</div></section>}
      </div>
      <H>People to follow</H>
      <ul className="grid gap-5">{alike(s.people, s.me.eats ?? { likes: [], with: [] }, s.me.areas).map((x) => x.p).filter((p) => !s.following.includes(p.id)).slice(0, 4).map((p) => <li key={p.id}><PersonRow p={p} /></li>)}</ul>
    </div>
  )
}

function Results() {
  const s = useStore(), f = s.filters, tab = f.tab ?? 'places', q = norm(f.q ?? '')
  const has = (...t: (string | undefined)[]) => !q || q.split(' ').every((w) => norm(t.filter(Boolean).join(' ')).includes(w))
  const byName = new Set(findPlaces(f.q ?? '', s.places, 20).map((p) => p.id))
  const places = s.places.filter((p) => (!f.area || p.area === f.area) && (!f.cat || p.cats.includes(f.cat as Cat)) && (!f.good || p.good.includes(f.good as Intent)) && (!q || byName.has(p.id) || has(p.name, p.area, p.cuisine, p.dish, ...p.cats.map((c) => CATS[c]), ...p.good.map((g) => INTENTS[g].label), ...s.recs.filter((r) => r.place === p.id).flatMap((r) => [r.text, ...r.tags]))))
    .map((p) => ({ p, recs: s.recs.filter((r) => r.place === p.id) })).sort((a, b) => b.recs.length - a.recs.length)
  const ids = new Set(places.map((x) => x.p.id)), narrowed = !!(f.area || f.cat || f.good)
  const asks = s.asks.filter((a) => (!f.area || a.area === f.area) && (!f.cat || a.cat === f.cat) && has(a.title, a.body, a.area) && (!f.good || s.recs.some((r) => r.askId === a.id && ids.has(r.place))))
  const lists = s.lists.filter((l) => (q ? has(l.title, l.desc) || l.items.some((i) => byName.has(i.place)) : true) && (!narrowed || l.items.some((i) => ids.has(i.place))))
  const people = s.people.filter((p) => p.id !== 'you' && (!f.area || p.area === f.area) && has(p.name, p.taste, p.area, ...p.tags))
  const set = (x: Partial<Filters>) => s.setFilters({ ...f, ...x })
  const label = [f.good && INTENTS[f.good as Intent].label, f.cat && CATS[f.cat as Cat], f.q && `“${f.q}”`].filter(Boolean).join(', ')
  const count = { places: places.length, asks: asks.length, lists: lists.length, people: people.length }[tab]
  const question = [f.good ? INTENTS[f.good as Intent].label : f.cat ? CATS[f.cat as Cat] : f.q || 'Somewhere good', f.area && 'in ' + f.area].filter(Boolean).join(' ')
  return (
    <div>
      <div className="mt-5 flex items-center justify-between gap-3"><h2 className="display text-[28px]">{label || (f.area ? '' : 'Everywhere')}{label && f.area ? ' in ' : ''}{f.area}</h2><Button look="outline" small onClick={() => s.setFilters({})}>Clear</Button></div>
      <div className="no-bar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 @xl:mx-0 @xl:flex-wrap @xl:px-0" role="group" aria-label="Areas"><Chip on={!f.area} onClick={() => set({ area: undefined })}>All areas</Chip>{AREAS.map((a) => <Chip key={a} on={f.area === a} onClick={() => set({ area: f.area === a ? undefined : a })}>{a}</Chip>)}</div>
      <div className="no-bar -mx-5 mt-2 flex gap-2 overflow-x-auto px-5 @xl:mx-0 @xl:flex-wrap @xl:px-0" role="group" aria-label="Occasions">{(Object.keys(INTENTS) as Intent[]).map((k) => <Chip key={k} on={f.good === k} onClick={() => set({ good: f.good === k ? undefined : k })}>{INTENTS[k].label}</Chip>)}</div>
      {f.cat && <div className="mt-2"><Chip on onClick={() => set({ cat: undefined })}>{CATS[f.cat as Cat]}<XIcon size={16} aria-hidden /><span className="sr-only">Remove filter</span></Chip></div>}
      <Tabs className="mt-5 mb-7" label="Kind of result" value={tab} onChange={(t) => set({ tab: t })} items={[['places', 'Places', places.length], ['asks', 'Questions', asks.length], ['lists', 'Collections', lists.length], ['people', 'People', people.length]]} />
      <p className="sr-only" role="status">{plural(count, 'result')}</p>
      {!count ? <Empty title="Nobody has covered this yet" text="Loosen a filter, or ask. Someone here probably knows." action={<div className="flex flex-wrap justify-center gap-2"><Button onClick={() => s.openComposer({ kind: 'ask', text: question })}>Ask the community</Button><Button look="outline" onClick={() => s.setFilters({})}>Clear filters</Button></div>} />
        : tab === 'places' ? <ul className="grid gap-7">{places.map(({ p, recs }) => { const top = [...recs].sort((a, b) => Number(b.been) - Number(a.been) || b.up - a.up)[0]; return <li key={p.id}><PlaceRow as="h2" p={p} line={top ? <p className="line-clamp-2"><strong className="font-semibold">{s.person(top.by).name.split(' ')[0]}:</strong> <span className="voice text-base">{top.text}</span></p> : <p className="text-muted-foreground">In {plural(s.lists.filter((l) => l.items.some((i) => i.place === p.id)).length, 'collection')}. No recommendations yet.</p>} /></li> })}</ul>
          : tab === 'asks' ? <div className="-mt-3 divide-y divide-border">{asks.map((a) => <AskRow key={a.id} a={a} />)}</div>
            : tab === 'lists' ? <div className="grid gap-3 @xl:grid-cols-2">{lists.map((l) => <ListTile key={l.id} l={l} />)}</div>
              : <ul className="grid gap-5">{people.map((p) => <li key={p.id}><PersonRow p={p} /></li>)}</ul>}
    </div>
  )
}
