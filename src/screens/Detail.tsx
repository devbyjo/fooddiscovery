import { useState, type ReactNode } from 'react'
import { ArrowSquareOutIcon, BookmarkSimpleIcon, CheckCircleIcon, HeartIcon, PencilSimpleIcon, PlusIcon, ShareFatIcon } from '@phosphor-icons/react'
import { VERDICT, type Rec } from '../lib/data'
import { cn } from '../lib/cn'
import { buzz } from '../lib/feel'
import { go, plural, useStore, when } from '../lib/store'
import { A, AskRow, DeleteAct, SeenOn, ListCover, ListTile, Picture, PlaceMeta, PlaceRow, PostCard, SaveAct, VoteAct } from '../components/posts'
import { FollowButton } from '../components/people'
import { far, km, pin } from '../lib/geo'
import { Mood } from '../components/Art'
import { Talk } from '../components/Talk'
import { Bar, LastOne, LevelMark } from '../components/progress'
import { because, match } from '../lib/taste'
import { mentions } from '../lib/buzz'
import { Outside } from './Buzz'
import { Avatar, Been, Button, Empty, Tabs } from '../components/ui'

const Page = ({ children }: { children: ReactNode }) => <div className="px-5 pt-9 pb-32">{children}</div>
const Gone = ({ what }: { what: string }) => <Page><Empty mood="lost" title={`This ${what} isn't here any more`} text="It may have been deleted by the person who posted it." action={<Button onClick={() => go('home')}>Back to the map</Button>} /></Page>
export const strength = (r: Rec) => (r.been ? 4 : 0) + r.upBeen + r.up * 0.4

export function Voice({ r }: { r: Rec }) {
  const s = useStore(), w = s.person(r.by)
  return (
    <div className="flex gap-3"><a href={'#person-' + w.id} aria-label={w.name} className="self-start rounded-full"><Avatar who={w} size={36} /></a>
      <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-x-3"><A to={'person-' + w.id} className="font-semibold">{w.name}</A><LevelMark id={w.id} className="-ml-1.5" /><Been been={r.been} /></div>
        {r.photo && <img src={r.photo} alt={'Photo from ' + w.name} className="mt-2 max-h-72 rounded-tile" />}
        <p className="voice mt-0.5 text-lg">{r.text}</p><SeenOn link={r.link} />{r.tags.length > 0 && <p className="meta mt-1">{r.tags.join(' · ')}</p>}
        <div className="flex items-center gap-3"><VoteAct rec={r} />{r.upBeen > 0 && <span className="meta">{r.upBeen} of them have been</span>}<span className="ml-auto"><DeleteAct p={r} /></span></div></div></div>
  )
}

export function AskPage({ id }: { id: string }) {
  const s = useStore(), a = s.asks.find((x) => x.id === id), [sort, setSort] = useState<'best' | 'new'>('best')
  if (!a) return <Gone what="question" />
  const recs = s.recs.filter((r) => r.askId === id), who = s.person(a.by)
  const groups = [...new Set(recs.map((r) => r.place))].map((p) => { const rs = recs.filter((r) => r.place === p).sort((x, y) => strength(y) - strength(x)); return { p: s.place(p), rs, best: rs.reduce((n, r) => n + strength(r), 0), last: Math.max(...rs.map((r) => r.at)) } }).sort((x, y) => (sort === 'best' ? y.best - x.best : y.last - x.last))
  const related = s.lists.filter((l) => l.items.some((i) => { const p = s.place(i.place); return (!a.area || p.area === a.area) && (!a.cat || p.cats.includes(a.cat)) })).slice(0, 2)
  return (
    <Page>
      <article className="rounded-tile field-peach px-5 pt-5 pb-3 text-on-field">
        <h1 className="display text-[34px] @xl:text-[46px]">{a.title}</h1>
        {a.body && <p className="mt-4 max-w-140 text-lg">{a.body}</p>}
        {a.photo && <img src={a.photo} alt="Added to the question" className="mt-4 max-h-80 rounded-tile" />}
        <div className="mt-5 flex items-center gap-3"><Avatar who={who} /><div className="leading-tight"><A to={'person-' + who.id} className="font-semibold">{who.name}</A><div className="mt-0.5 text-[15px] opacity-70">{[when(a.at), a.area, a.budget && a.budget + ' per person'].filter(Boolean).join(' · ')}</div></div></div>
        <div className="mt-5 flex flex-wrap items-center gap-2"><Button look="inverse" onClick={() => s.openComposer({ kind: 'rec', askId: id })}><PlusIcon size={18} aria-hidden />Recommend a place</Button><span className="ml-auto flex gap-4"><SaveAct kind="ask" id={id} name="question" tone="text-on-field hover:bg-on-field/8" /><button type="button" aria-label="Share question" onClick={() => s.setSheet({ kind: 'share', id: 'ask-' + id })} className="-mr-2 grid size-11 place-items-center rounded-ctl hover:bg-on-field/8"><ShareFatIcon size={22} aria-hidden /></button><DeleteAct p={a} tone="text-on-field hover:bg-on-field/8" /></span></div>
      </article>
      <section className="mt-9" aria-label="Recommended places">
        <div className="flex items-center justify-between gap-3"><h2 className="display text-[26px]">{groups.length ? plural(groups.length, 'place') + ' recommended' : 'No places yet'}</h2>{groups.length > 1 && <Button look="outline" small onClick={() => setSort(sort === 'best' ? 'new' : 'best')}>{sort === 'best' ? 'Most agreed' : 'Newest'}</Button>}</div>
        {groups.length ? <ol className="mt-5 grid gap-10">{groups.map(({ p, rs }) => <li key={p.id}><PlaceRow p={p} right={<SaveAct kind="place" id={p.id} name={p.name} via={rs[0].id} />} /><div className="mt-4 grid gap-4 @xl:ml-36">{rs.map((r) => <Voice key={r.id} r={r} />)}</div></li>)}</ol>
          : <div className="mt-3"><p className="text-lg">{a.by === 'you' ? "We'll put answers in Activity as they come in." : 'Know somewhere that fits? You would be the first to answer.'}</p>{related.length > 0 && <><h3 className="mt-6 mb-3 font-semibold">These collections might help meanwhile</h3><div className="grid gap-3 @xl:grid-cols-2">{related.map((l) => <ListTile key={l.id} l={l} />)}</div></>}</div>}
      </section>
      <div className="mt-12 border-t border-border pt-7"><Talk on={id} askId={id} title="Talk" /></div>
    </Page>
  )
}

export function RecPage({ id }: { id: string }) {
  const s = useStore(), r = s.recs.find((x) => x.id === id), ask = r?.askId && s.asks.find((a) => a.id === r.askId)
  if (!r) return <Gone what="recommendation" />
  return <Page><div><PostCard post={r} /></div>{r.tags.length > 0 && <p className="meta mt-2">{r.tags.join(' · ')}</p>}{ask && <a href={'#ask-' + ask.id} className="mt-5 block rounded-tile field-peach p-4 text-on-field hover:underline"><span className="block text-[15px] opacity-75">In answer to</span><span className="title text-lg">{ask.title}</span></a>}<div className="mt-8 border-t border-border pt-7"><Talk on={id} /></div></Page>
}

export function PlacePage({ id }: { id: string }) {
  const s = useStore(), p = s.places.find((x) => x.id === id), [tab, setTab] = useState<'say' | 'lists' | 'asks'>('say')
  if (!p) return <Gone what="place" />
  const recs = s.recs.filter((r) => r.place === id).sort((a, b) => strength(b) - strength(a)), visits = s.visits.filter((v) => v.place === id), lists = s.lists.filter((l) => l.items.some((i) => i.place === id)), asks = s.asks.filter((a) => s.recs.some((r) => r.askId === a.id && r.place === id))
  const been = s.beenTo(id), me = been.includes('you'), via = s.saved.place.find((x) => x.id === id)?.via, saved = s.isSaved('place', id)
  const why = s.joined && s.me.eats ? match(p, s.me.eats, s.me.areas) : undefined
  const spot = pin(p), dist = spot && s.you && far(km(s.you, spot)), pill = 'press inline-flex h-11 shrink-0 items-center gap-2 rounded-ctl px-4 font-semibold whitespace-nowrap'
  const shot = recs.find((r) => r.photo)?.photo ?? visits.find((v) => v.photo)?.photo, name = (x: string) => (x === 'you' ? 'You' : s.person(x).name.split(' ')[0])
  return (
    <Page>
      <button type="button" aria-label={(saved ? 'Remove from saved: ' : 'Save ') + p.name} aria-pressed={saved} onClick={() => { buzz(saved ? 6 : [10, 40, 14]); s.save('place', id) }} className={cn('ribbon absolute top-0 right-5 z-20 grid h-23 w-14 place-items-center pt-1', saved ? 'solid solid-primary' : 'bg-accent-hover text-foreground')}><HeartIcon size={27} weight={saved ? 'fill' : 'bold'} aria-hidden key={String(saved)} className={saved ? 'pop' : ''} /></button>
      <h1 className="display pr-27 text-[35px]">{p.name}</h1><PlaceMeta p={p} className="mt-1 block pr-18 text-[16px]" />
      {p.aka && p.aka.length > 0 && p.id === 'ctr' && <p className="meta">Also known as Central Tiffin Room</p>}
      <button type="button" aria-label="Share" onClick={() => s.setSheet({ kind: 'share', id: 'place-' + id })} className="press absolute top-7 right-21 z-10 grid size-11 place-items-center rounded-full text-muted-foreground hover:bg-accent"><ShareFatIcon size={24} aria-hidden /></button>
      {why && why.score > 2.5 && why.why.length > 0 && <p className="mt-2.5 flex items-center gap-2.5 pr-18"><Avatar who={s.person('you')} size={34} /><span className="font-semibold text-interactive">{because(why.why)}</span></p>}
      {(been.length > 0 || lists.length > 0 || dist) && <div className="no-bar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pt-1 pb-3">
        {been.length > 0 && <span className="bg-secondary-subtle inline-flex h-11 shrink-0 items-center gap-2.5 rounded-ctl pr-4 pl-1.5 font-semibold whitespace-nowrap"><span className="flex -space-x-2.5">{been.slice(0, 3).map((x) => <Avatar key={x} who={s.person(x)} size={33} className="ring-2 ring-secondary-subtle" />)}</span>{been.length === 1 ? `${name(been[0])} ate here` : `${been.length} ate here`}</span>}
        {lists.length > 0 && <button type="button" onClick={() => setTab('lists')} className={cn(pill, 'gap-1.5 card hover:bg-accent')}><span className="display text-[23px]">{lists.length}</span><span className="text-[14px] leading-4 text-muted-foreground">{lists.length === 1 ? 'collection' : 'collections'}<br />{lists.length === 1 ? 'has it' : 'have it'}</span></button>}
        {dist && <span className={cn(pill, 'bg-surface')}>{dist.replace('About ', '')}</span>}
      </div>}
      {shot && <Picture photo={shot} place={p} className="mt-2 aspect-[16/10]" />}
      <div className="no-bar -mx-5 mt-2 flex gap-2 overflow-x-auto px-5 pb-3"><Button onClick={() => s.openComposer({ kind: 'visit', placeId: id, via })}><CheckCircleIcon size={20} weight={me ? 'fill' : 'bold'} aria-hidden />{me ? 'Add a visit' : 'I went'}</Button><Button look="outline" onClick={() => s.openComposer({ kind: 'rec', placeId: id })}>Recommend</Button>
        <a href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${p.name} ${p.spot} Bengaluru`)} target="_blank" rel="noreferrer" className={cn(pill, 'card hover:bg-accent')}>Directions<ArrowSquareOutIcon size={18} aria-hidden /></a></div>
      <LastOne p={p} />
      <Tabs className="mt-5 mb-5" label="About this place" value={tab} onChange={setTab} items={[['say', 'They say', recs.length + visits.length], ['lists', 'Collections', lists.length], ['asks', 'Questions', asks.length]]} />
      {tab === 'say' && (recs.length + visits.length ? <><div className="grid gap-6 rounded-tile card p-4 pb-2">{recs.map((r) => <Voice key={r.id} r={r} />)}{visits.map((v) => { const w = s.person(v.by); return <div key={v.id} className="flex gap-3"><Avatar who={w} size={36} /><div><A to={'person-' + w.id} className="font-semibold">{w.name}</A> <span className="meta">went {when(v.at)}</span><p className="mt-1 flex items-center gap-2 font-semibold"><Mood v={v.verdict} className="size-8 shrink-0" />{VERDICT[v.verdict]}</p>{v.text && <p className="voice text-lg">{v.text}</p>}</div></div> })}</div><Outside id={id} /></>
        : mentions(id).length ? <><div className="-mt-2 [&>section]:mt-0"><Outside id={id} /></div><div className="mt-8 rounded-tile card p-5"><p className="title text-xl">Nobody on Tindi has written about it yet</p><p className="mt-1 mb-4 text-muted-foreground">If you've eaten here, tell people what to order.</p><Button onClick={() => s.openComposer({ kind: 'rec', placeId: id })}>Be the first</Button></div></>
          : <Empty title="Nobody has written about this yet" text="If you've eaten here, tell people what to order." action={<Button onClick={() => s.openComposer({ kind: 'rec', placeId: id })}>Be the first</Button>} />)}
      {tab === 'lists' && (lists.length ? <div className="grid gap-3 @xl:grid-cols-2">{lists.map((l) => <ListTile key={l.id} l={l} />)}</div> : <Empty title="Not in a collection yet" text="Start one with this place in it." action={<Button onClick={() => s.openComposer({ kind: 'list', placeId: id })}>Make a collection</Button>} />)}
      {tab === 'asks' && (asks.length ? <div className="-mt-3 divide-y divide-border">{asks.map((a) => <AskRow key={a.id} a={a} />)}</div> : <Empty title="It hasn't come up in a question" text="Want to know something about it? Ask." action={<Button onClick={() => s.openComposer({ kind: 'ask', text: `Has anyone been to ${p.name}? ` })}>Ask about it</Button>} />)}
    </Page>
  )
}

/** Someone else's collection doubles as a trail: go to all of it and it's yours to keep. */
function Trail({ items, mine, been }: { items: string[]; mine: boolean; been: number }) {
  const s = useStore(), finds = new Set(s.progress.finds.map((f) => f.place)), n = s.joined ? items.filter((p) => finds.has(p)).length : 0, all = items.length
  const others = s.people.filter((p) => p.id !== 'you' && items.every((x) => s.beenTo(x).includes(p.id))).length, them = others > 0 && `${plural(others, 'person has', 'people have')} been to all of it.`
  if (mine || all < 3) return been > 0 ? <p className="mt-6">You've been to {been} of these {all}.</p> : null
  return <section aria-label="Your way through it" className="mt-6 rounded-tile card p-4"><p className="flex items-baseline justify-between gap-3"><span className="title text-lg">{n >= all ? 'Trail finished' : n ? `${plural(all - n, 'place')} to go` : 'Make it a trail'}</span><span className="font-semibold tabular-nums">{n} of {all}</span></p><Bar part={n / all} label={`${n} of ${all} places visited`} className="mt-2.5" /><p className="mt-2.5 text-[15px] text-muted-foreground">{n >= all ? "You've been to every place here." : been > n ? 'Add a few words to a visit and it counts here.' : "Say how each visit went and you'll earn a stamp at the end."} {them}</p></section>
}
export function ListPage({ id }: { id: string }) {
  const s = useStore(), l = s.lists.find((x) => x.id === id)
  if (!l) return <Gone what="collection" />
  const who = s.person(l.by), mine = s.joined && l.by === 'you', done = l.items.filter((i) => s.beenTo(i.place).includes('you')).length, saves = l.saves + (s.isSaved('list', id) && id !== 'l3' ? 1 : 0)
  return (
    <Page>
      <header className="overflow-hidden rounded-tile field-blue text-on-field">
        <ListCover l={l} className="h-32 @xl:h-64" />
        <div className="px-5 pt-4 pb-5 @xl:px-8 @xl:pt-7 @xl:pb-6"><h1 className="display text-[36px] @xl:text-[48px]">{l.title}</h1>{l.desc && <p className="mt-3 max-w-140 text-lg opacity-90">{l.desc}</p>}
          <div className="mt-5 flex items-center gap-3"><Avatar who={who} className="" /><div className="min-w-0 leading-tight"><A to={'person-' + who.id} className="font-semibold">{who.name}</A><div className="mt-0.5 text-[15px] opacity-75">{plural(l.items.length, 'place')}{saves > 0 && ` · saved by ${saves}`} · updated {when(l.at)}</div></div></div>
          <div className="mt-5 flex flex-wrap gap-2"><Button look="inverse" onClick={() => s.save('list', id)} aria-pressed={s.isSaved('list', id)}><BookmarkSimpleIcon size={20} weight={s.isSaved('list', id) ? 'fill' : 'bold'} aria-hidden />{s.isSaved('list', id) ? 'Saved' : 'Save'}</Button><Button look="outline" onClick={() => s.setSheet({ kind: 'share', id: 'list-' + id })}><ShareFatIcon size={20} aria-hidden />Share</Button>{mine && <Button look="outline" onClick={() => s.openComposer({ kind: 'list', listId: id })}><PencilSimpleIcon size={20} aria-hidden />Edit</Button>}<span className="ml-auto"><DeleteAct p={l} tone="text-on-field hover:bg-on-field/8" /></span></div></div>
      </header>
      <Trail items={l.items.map((i) => i.place)} mine={mine} been={done} />
      <ol className="mt-7 grid gap-8">{l.items.map((i) => { const p = s.place(i.place); return <li key={i.place}><PlaceRow as="h2" p={p} line={<>{i.note && <p className="voice text-[17px]">{i.note}</p>}{s.joined && s.beenTo(p.id).includes('you') && <p className="mt-1 text-[15px] font-semibold text-interactive">You've been</p>}</>} right={<SaveAct kind="place" id={p.id} name={p.name} />} /></li> })}</ol>
      {!mine && s.joined && !s.following.includes(who.id) && <div className="mt-10 flex items-center gap-4 rounded-tile card p-4"><p className="flex-1">Like {who.name.split(' ')[0]}'s taste?</p><FollowButton p={who} /></div>}
      <div className="mt-12 border-t border-border pt-7"><Talk on={id} /></div>
    </Page>
  )
}
