import { useState } from 'react'
import { ChatCircleIcon, ForkKnifeIcon, GearSixIcon, SmileyIcon, HeartIcon, MoonIcon, SunIcon, ThumbsUpIcon, UserPlusIcon } from '@phosphor-icons/react'
import { type Notice, type Post } from '../lib/data'
import { go, plural, say, useStore, when } from '../lib/store'
import { A, AskRow, ListTile, Picture, PlaceRow, PostCard } from '../components/posts'
import { FollowButton, useShared } from '../components/people'
import { Avatar, Button, Chip, Empty, Tabs } from '../components/ui'
import { Reported } from '../components/Sheets'
import { LIVE } from '../lib/live'
import { setShade, useShade } from '../lib/shade'
import { Character, lookOf } from '../components/Character'
import { MyProgress, TheirProgress, WinRow } from '../components/progress'

export function useNotices() {
  const s = useStore()
  const list = s.notices.filter((n) => !n.needs || s.isSaved(...n.needs))
  const wins = s.joined ? s.wins : [], ids = [...list, ...wins].map((n) => n.id)
  return { list, wins, ids, fresh: ids.filter((id) => !s.seen.includes(id)).length }
}
const ICON = { answer: ForkKnifeIcon, follow: UserPlusIcon, agree: ThumbsUpIcon, visit: HeartIcon, comment: ChatCircleIcon }

/** Places saved a while ago with no visit yet. This is where the loop closes. */
export function useDidYouGo() {
  const s = useStore()
  return s.saved.place.filter((x) => Date.now() - x.at > 2 * 864e5 && !s.skipped.includes(x.id) && !s.visits.some((v) => v.by === 'you' && v.place === x.id))
}

export function Activity() {
  const s = useStore(), { list, wins, ids, fresh } = useNotices(), [f, setF] = useState<'all' | 'answers' | 'people'>('all'), went = useDidYouGo()
  const show = list.filter((n) => (f === 'all' ? true : f === 'answers' ? ['answer', 'comment', 'visit'].includes(n.type) : n.type === 'follow'))
  const mark = (id: string) => s.patch((p) => ({ seen: [...new Set([...p.seen, id])] }))
  const both = [...show.map((n) => ({ at: n.at, el: () => row(n) })), ...(f === 'all' ? wins : []).map((w) => ({ at: w.at, el: () => <li key={w.id}><WinRow w={w} isNew={!s.seen.includes(w.id)} onOpen={() => { mark(w.id); s.setSheet(w.kind === 'stamp' ? { kind: 'stamp', id: w.stamp } : { kind: 'progress' }) }} /></li> }))].sort((a, b) => b.at - a.at)
  const row = (n: Notice) => { const w = s.person(n.by), Icon = ICON[n.type], isNew = !s.seen.includes(n.id); return (
    <li key={n.id}><button type="button" onClick={() => { mark(n.id); go(n.to) }} className="flex w-full gap-3.5 rounded-tile p-3 text-left hover:bg-accent"><span className="relative shrink-0 self-start"><Avatar who={w} size={44} /><span className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full bg-background text-foreground"><Icon size={16} weight="fill" aria-hidden /></span></span><span className="min-w-0 flex-1"><span className="block"><strong className="font-semibold">{w.name}</strong> {n.line}</span>{n.quote && <span className="line-clamp-2 text-muted-foreground">{n.quote}</span>}<span className="meta">{when(n.at)}</span></span>{isNew && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-primary ring-[1.75px] ring-foreground"><span className="sr-only">New</span></span>}</button></li>) }
  return (
    <div className="px-5 pt-9 pb-32">
      <div className="flex items-center justify-between"><h1 className="display text-[36px]">Activity</h1>{fresh > 0 && <Button look="ghost" small onClick={() => s.patch((p) => ({ seen: [...new Set([...p.seen, ...ids])] }))}>Mark all as read</Button>}</div>
      <Reported />
      {went.length > 0 && <section className="mt-5" aria-labelledby="went"><h2 id="went" className="title mb-3 text-xl">Did you go?</h2><ul className="grid gap-2.5">{went.map((x) => { const p = s.place(x.id), tip = s.recs.find((r) => r.id === x.via); return (
        <li key={x.id} className="rounded-tile card p-3"><div className="flex items-center gap-3.5"><Picture place={p} className="h-18 w-24 shrink-0" /><div className="min-w-0"><A to={'place-' + p.id} className="title text-lg">{p.name}</A><p className="meta">{tip ? `Saved from ${s.person(tip.by).name.split(' ')[0]}, ` : 'Saved '}{when(x.at)}</p></div></div>
          <div className="mt-3 flex gap-2"><Button small onClick={() => s.openComposer({ kind: 'visit', placeId: p.id, via: x.via })}>I went</Button><Button small look="ghost" onClick={() => { s.patch((q) => ({ skipped: [...q.skipped, p.id] })); say("Okay, we won't ask about this one again") }}>Not yet</Button></div></li>) })}</ul></section>}
      <div className="no-bar -mx-5 mt-7 mb-2 flex gap-2 overflow-x-auto px-5"><Chip on={f === 'all'} onClick={() => setF('all')}>All</Chip><Chip on={f === 'answers'} onClick={() => setF('answers')}>Answers and replies</Chip><Chip on={f === 'people'} onClick={() => setF('people')}>Followers</Chip></div>
      {both.length ? <ul className="-mx-3">{both.map((x) => x.el())}</ul> : <Empty title="Quiet so far" text="Ask something or share a place and replies will land here." action={<Button onClick={() => s.openComposer({ kind: 'pick' })}>Share something</Button>} />}
    </div>
  )
}

/** One button that names where it takes you. */
function ShadeButton() {
  const dark = useShade() === 'dark', Icon = dark ? SunIcon : MoonIcon
  return <Button look="outline" onClick={() => setShade(dark ? 'light' : 'dark')}><Icon size={20} aria-hidden />{dark ? 'Light mode' : 'Dark mode'}</Button>
}

export function Profile({ id }: { id: string }) {
  const s = useStore(), me = id === 'you', p = s.people.find((x) => x.id === id), both = useShared(id)
  const [tab, setTab] = useState<'recs' | 'lists' | 'asks' | 'been' | 'saved'>('recs')
  if (!p) return <div className="px-5 pt-9 pb-32"><Empty mood="lost" title="We can't find this person" text="They may have left Tindi." action={<Button onClick={() => go('explore')}>Explore</Button>} /></div>
  const recs = s.recs.filter((r) => r.by === id), lists = s.lists.filter((l) => l.by === id), asks = s.asks.filter((a) => a.by === id), been = s.places.filter((x) => s.beenTo(x.id).includes(id)), visits = s.visits.filter((v) => v.by === id)
  const savedN = s.saved.place.length + s.saved.list.length + s.saved.ask.length
  const add = (kind: 'rec' | 'list' | 'ask', label: string) => (me ? <Button onClick={() => s.openComposer({ kind })}>{label}</Button> : undefined)
  return (
    <div className="px-5 pt-9 pb-32">
      <header className="flex items-start gap-4 @xl:gap-6">{me && s.joined ? <button type="button" aria-label="Change your mood" onClick={() => s.setSheet({ kind: 'edit', id: 'mood' })} className="press relative -mt-3 -ml-2 w-32 shrink-0 rounded-[28px] @xl:w-40"><Character big look={lookOf(p)} /><span className="absolute right-1 bottom-0 grid size-8 place-items-center rounded-full card shadow-float"><SmileyIcon size={19} aria-hidden /></span></button> : <Character big look={lookOf(p)} className="-mt-3 -ml-2 w-32 shrink-0 @xl:w-40" />}<div className="min-w-0 flex-1"><h1 className="display text-[34px]">{p.name}</h1><p className="mt-1 text-lg leading-snug">{p.taste || (me ? 'Add a line about what you like to eat' : '')}</p><p className="meta mt-2 tabular-nums">{p.area} · {plural(p.followers + (!me && s.following.includes(id) ? 1 : 0), 'follower')}{me && ` · ${s.following.length} following`}</p></div></header>
      <div className="mt-5 flex flex-wrap items-center gap-2">{me ? <>{s.joined ? <><Button look="outline" onClick={() => s.setSheet({ kind: 'edit', id: 'look' })}>Edit character</Button><Button look="outline" onClick={() => s.setSheet({ kind: 'edit', id: 'taste' })}>Edit tastes</Button></> : <Button onClick={() => s.setSheet({ kind: 'join' })}>Join</Button>}<Button look="outline" onClick={() => s.setSheet({ kind: 'proto' })}><GearSixIcon size={20} aria-hidden />{LIVE ? 'Account' : 'About this prototype'}</Button><ShadeButton /></> : <FollowButton p={p} />}</div>
      {me ? <MyProgress /> : <TheirProgress p={p} />}
      {!me && both.length > 0 && <p className="mt-5 rounded-tile card p-4">You've both been to {both.slice(0, 3).map((x, i) => <span key={x.id}>{i > 0 && (i === Math.min(both.length, 3) - 1 ? ' and ' : ', ')}<A to={'place-' + x.id} className="font-semibold">{x.name}</A></span>)}.</p>}
      <Tabs className="mt-5 mb-7" label="Profile" value={tab} onChange={setTab} items={[['recs', 'Recommended', recs.length], ['lists', 'Collections', lists.length], ['asks', 'Questions', asks.length], ['been', 'Been', been.length], ...(me ? [['saved', 'Saved', savedN] as ['saved', string, number]] : [])]} />
      {tab === 'recs' && (recs.length ? <div className="grid gap-11">{recs.map((r) => <PostCard key={r.id} post={r as Post} />)}</div> : <Empty title={me ? "What's the one place you'd send a friend?" : 'No recommendations yet'} text={me ? 'Start with that. One place, one reason.' : `${p.name.split(' ')[0]} hasn't recommended anything yet.`} action={add('rec', 'Recommend a place')} />)}
      {tab === 'lists' && (lists.length ? <div className="grid gap-3 @xl:grid-cols-2">{lists.map((l) => <ListTile key={l.id} l={l} />)}</div> : <Empty title={me ? 'Make your first collection' : 'No collections yet'} text={me ? 'Turn the list in your Notes app into a page you can send.' : 'Nothing collected so far.'} action={add('list', 'New collection')} />)}
      {tab === 'asks' && (asks.length ? <div className="-mt-3 divide-y divide-border">{asks.map((a) => <AskRow key={a.id} a={a} />)}</div> : <Empty title="No questions yet" text={me ? 'Not sure where to eat this weekend? Ask.' : 'Nothing asked so far.'} action={add('ask', 'Ask something')} />)}
      {tab === 'been' && (been.length ? <ul className="grid gap-6">{been.map((x) => { const v = visits.find((y) => y.place === x.id), r = recs.find((y) => y.place === x.id && y.been); return <li key={x.id}><PlaceRow as="h2" p={x} line={v?.text || r?.text ? <p className="line-clamp-2">{v?.text || r?.text}</p> : undefined} /></li> })}</ul> : <Empty title="No visits yet" text="Places appear here once they've been visited." />)}
      {tab === 'saved' && me && (savedN ? <div className="grid gap-9">
        {s.saved.place.length > 0 && <section><h2 className="title mb-4 text-xl">Places to try</h2><ul className="grid gap-6">{s.saved.place.map((x) => { const tip = s.recs.find((r) => r.id === x.via); return <li key={x.id}><PlaceRow p={s.place(x.id)} line={tip && <p className="text-[15px]">From {s.person(tip.by).name}</p>} right={<Button look="outline" small onClick={() => s.openComposer({ kind: 'visit', placeId: x.id, via: x.via })}>I went</Button>} /></li> })}</ul></section>}
        {s.saved.list.length > 0 && <section><h2 className="title mb-4 text-xl">Collections</h2><div className="grid gap-3 @xl:grid-cols-2">{s.saved.list.map((x) => s.lists.find((l) => l.id === x.id)).filter((l) => !!l).map((l) => <ListTile key={l.id} l={l} />)}</div></section>}
        {s.saved.ask.length > 0 && <section><h2 className="title text-xl">Questions</h2><div className="divide-y divide-border">{s.saved.ask.map((x) => s.asks.find((a) => a.id === x.id)).filter((a) => !!a).map((a) => <AskRow key={a.id} a={a} />)}</div></section>}
        <p className="meta">Only you can see what you save.</p>
      </div> : <Empty title="Nothing saved yet" text="Save a place and we'll ask how it went." action={<Button onClick={() => go('explore')}>Explore places</Button>} />)}
    </div>
  )
}

/** Every collection, or only the ones you keep. */
export function Lists() {
  const s = useStore(), [tab, setTab] = useState<'top' | 'saved' | 'mine'>('top')
  const all = [...s.lists].sort((a, b) => b.saves - a.saves), show = tab === 'top' ? all : tab === 'saved' ? all.filter((l) => s.isSaved('list', l.id)) : all.filter((l) => l.by === 'you')
  return (
    <div className="px-5 pt-9 pb-32">
      <h1 className="display text-[36px]">Collections <span className="text-[22px] text-muted-foreground">{all.length}</span></h1>
      <Tabs className="mt-3 mb-5" label="Collections" value={tab} onChange={setTab} items={[['top', 'Most saved'], ['saved', 'Saved'], ['mine', 'Yours']]} />
      {show.length ? <div className="grid gap-3 @xl:grid-cols-2">{show.map((l) => <ListTile key={l.id} l={l} />)}</div>
        : <Empty title={tab === 'mine' ? 'Make your first collection' : 'Nothing saved yet'} text={tab === 'mine' ? 'Turn the list in your Notes app into a page you can send.' : 'Save a collection and it stays here.'} />}
      <Button className="mt-5 w-full" onClick={() => s.openComposer({ kind: 'list' })}>New collection</Button>
    </div>
  )
}
