import { useState } from 'react'
import {
  BellIcon,
  ChatCircleIcon,
  CheckCircleIcon,
  ForkKnifeIcon,
  GearSixIcon,
  HeartIcon,
  MapTrifoldIcon,
  SmileyIcon,
  ThumbsUpIcon,
  UserPlusIcon,
} from '@phosphor-icons/react'
import { type Notice } from '../lib/data'
import { go, plural, say, useStore, when } from '../lib/store'
import { A, AskRow, ListTile, Picture, PlaceRow } from '../components/posts'
import { FollowButton, useShared } from '../components/people'
import { Avatar, Button, Chip, Empty, Tabs } from '../components/ui'
import { Reported } from '../components/Sheets'
import { Keep } from '../components/cards'
import { Bar as Top, Foot } from '../components/Slots'
import { cn } from '../lib/cn'
import { Character, lookOf } from '../components/Character'
import { MyProgress, TheirProgress, WinRow } from '../components/progress'

export function useNotices() {
  const s = useStore()
  const list = s.notices.filter((n) => !n.needs || s.isSaved(...n.needs))
  const wins = s.joined ? s.wins : [],
    ids = [...list, ...wins].map((n) => n.id)
  return { list, wins, ids, fresh: ids.filter((id) => !s.seen.includes(id)).length }
}
const ICON = {
  answer: ForkKnifeIcon,
  follow: UserPlusIcon,
  agree: ThumbsUpIcon,
  visit: HeartIcon,
  comment: ChatCircleIcon,
}

/** Places saved a while ago with no visit yet. This is where the loop closes. */
export function useDidYouGo() {
  const s = useStore()
  return s.saved.place.filter(
    (x) =>
      Date.now() - x.at > 2 * 864e5 &&
      !s.skipped.includes(x.id) &&
      !s.visits.some((v) => v.by === 'you' && v.place === x.id),
  )
}

/** Asks about the oldest one first, one at a time. */
export function DidYouGo({ className }: { className?: string }) {
  const s = useStore(),
    all = useDidYouGo(),
    x = all[all.length - 1]
  if (!x) return null
  const p = s.place(x.id),
    tip = s.recs.find((r) => r.id === x.via)
  return (
    <section aria-label="Did you go?" className={cn('mt-5 rounded-tile field-sky p-4 text-on-field', className)}>
      <div className="flex items-center gap-3.5">
        <Picture place={p} className="size-20 shrink-0" />
        <div className="flex-1">
          <h2 className="title text-[21px]">
            Did you go to <A to={'place-' + p.id}>{p.name}</A>?
          </h2>
          <p className="mt-1 text-[15px] opacity-80">
            {tip ? `Saved from ${s.person(tip.by).name.split(' ')[0]}, ` : 'Saved '}
            {when(x.at)}
          </p>
        </div>
      </div>
      <div className="mt-3.5 flex gap-2">
        <Button
          look="inverse"
          className="flex-1"
          onClick={() => s.openComposer({ kind: 'visit', placeId: p.id, via: x.via })}
        >
          I went
        </Button>
        <Button
          look="ghost"
          className="flex-1 bg-on-field/8 text-on-field hover:bg-on-field/12"
          onClick={() => {
            s.patch((q) => ({ skipped: [...q.skipped, p.id] }))
            say("Okay, we won't ask about this one again")
          }}
        >
          Not yet
        </Button>
      </div>
    </section>
  )
}

export function Activity() {
  const s = useStore(),
    { list, wins, ids, fresh } = useNotices(),
    [f, setF] = useState<'all' | 'answers' | 'people'>('all')
  const show = list.filter((n) =>
    f === 'all' ? true : f === 'answers' ? ['answer', 'comment', 'visit'].includes(n.type) : n.type === 'follow',
  )
  const mark = (id: string) => s.patch((p) => ({ seen: [...new Set([...p.seen, id])] }))
  const both = [
    ...show.map((n) => ({ at: n.at, el: () => row(n) })),
    ...(f === 'all' ? wins : []).map((w) => ({
      at: w.at,
      el: () => (
        <li key={w.id}>
          <WinRow
            w={w}
            isNew={!s.seen.includes(w.id)}
            onOpen={() => {
              mark(w.id)
              s.setSheet(w.kind === 'stamp' ? { kind: 'stamp', id: w.stamp } : { kind: 'progress' })
            }}
          />
        </li>
      ),
    })),
  ].sort((a, b) => b.at - a.at)
  const row = (n: Notice) => {
    const w = s.person(n.by),
      Icon = ICON[n.type],
      isNew = !s.seen.includes(n.id)
    return (
      <li key={n.id}>
        <button
          type="button"
          onClick={() => {
            mark(n.id)
            go(n.to)
          }}
          className="flex w-full gap-3.5 rounded-tile p-3 text-left hover:bg-accent"
        >
          <span className="relative shrink-0 self-start">
            <Avatar who={w} size={44} />
            <span className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full bg-background text-foreground">
              <Icon size={16} weight="fill" aria-hidden />
            </span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block">
              <strong className="font-semibold">{w.name}</strong> {n.line}
            </span>
            {n.quote && <span className="line-clamp-2 text-muted-foreground">{n.quote}</span>}
            <span className="meta">{when(n.at)}</span>
          </span>
          {isNew && (
            <span className="mt-2 size-2.5 shrink-0 rounded-full bg-primary ring-[1.75px] ring-foreground">
              <span className="sr-only">New</span>
            </span>
          )}
        </button>
      </li>
    )
  }
  return (
    <div className="px-5 pt-1 pb-16">
      <Top name="Activity" />
      <div className="flex items-center justify-between">
        <h1 className="display text-[36px]">Activity</h1>
        {fresh > 0 && (
          <Button look="ghost" small onClick={() => s.patch((p) => ({ seen: [...new Set([...p.seen, ...ids])] }))}>
            Mark all as read
          </Button>
        )}
      </div>
      <Reported />
      <DidYouGo />
      <div className="no-bar -mx-5 mt-7 mb-2 flex gap-2 overflow-x-auto px-5">
        <Chip on={f === 'all'} onClick={() => setF('all')}>
          All
        </Chip>
        <Chip on={f === 'answers'} onClick={() => setF('answers')}>
          Answers and replies
        </Chip>
        <Chip on={f === 'people'} onClick={() => setF('people')}>
          Followers
        </Chip>
      </div>
      {both.length ? (
        <ul className="-mx-3">{both.map((x) => x.el())}</ul>
      ) : (
        <Empty
          title="Quiet so far"
          text="Ask something or share a place and replies will land here."
          action={<Button onClick={() => s.openComposer({ kind: 'pick' })}>Share something</Button>}
        />
      )}
    </div>
  )
}

export function Profile({ id }: { id: string }) {
  const s = useStore(),
    me = id === 'you',
    p = s.people.find((x) => x.id === id),
    both = useShared(id),
    news = useNotices().fresh + useDidYouGo().length
  const [tab, setTab] = useState<'recs' | 'lists' | 'asks' | 'been'>('recs')
  if (!p)
    return (
      <div className="px-5 pt-1 pb-34">
        <Empty
          mood="lost"
          title="We can't find this person"
          text="They may have left Tindi."
          action={<Button onClick={() => go('explore')}>Explore</Button>}
        />
      </div>
    )
  const recs = s.recs.filter((r) => r.by === id),
    lists = s.lists.filter((l) => l.by === id),
    asks = s.asks.filter((a) => a.by === id),
    been = s.places.filter((x) => s.beenTo(x.id).includes(id)),
    visits = s.visits.filter((v) => v.by === id),
    first = p.name.split(' ')[0]
  const add = (kind: 'rec' | 'list' | 'ask', label: string) =>
    me ? <Button onClick={() => s.openComposer({ kind })}>{label}</Button> : undefined
  const round = 'press relative grid size-11 place-items-center rounded-full glass-float text-foreground'
  return (
    <div className="px-5 pb-34">
      {!me && <Top name={p.name} />}
      <header
        className={cn(
          'relative -mx-5 rounded-b-tile field-sky px-5 pb-6 text-center text-on-field',
          me ? '-mt-8 pt-12' : '-mt-15 pt-17',
        )}
      >
        {me && (
          <div className="absolute top-9 right-4 flex gap-2">
            {s.joined && (
              <button
                type="button"
                aria-label={news ? `Activity, ${news} new` : 'Activity'}
                onClick={() => go('activity')}
                className={cn(round, 'lg:hidden')}
              >
                <BellIcon size={22} weight="fill" aria-hidden />
                {news > 0 && (
                  <span className="solid solid-primary absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[12px] leading-none font-bold tabular-nums">
                    {news}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              aria-label="Settings"
              onClick={() => s.setSheet({ kind: 'settings' })}
              className={round}
            >
              <GearSixIcon size={23} aria-hidden />
            </button>
          </div>
        )}
        {me && s.joined ? (
          <button
            type="button"
            aria-label="Change your mood"
            onClick={() => s.setSheet({ kind: 'edit', id: 'mood' })}
            className="press relative mx-auto block w-40 rounded-[28px]"
          >
            <Character big stand look={lookOf(p)} />
            <span className="absolute -right-1 bottom-0 grid size-9 place-items-center rounded-full glass-float text-foreground">
              <SmileyIcon size={21} aria-hidden />
            </span>
          </button>
        ) : (
          <Character big stand look={lookOf(p)} className="mx-auto w-40" />
        )}
        <h1 className="display mt-3 text-[34px]">{p.name}</h1>
        {p.taste ? (
          <p className="mx-auto mt-1.5 max-w-80 text-[17px] leading-snug">{p.taste}</p>
        ) : (
          me &&
          s.joined && (
            <button
              type="button"
              onClick={() => s.setSheet({ kind: 'edit', id: 'taste' })}
              className="mt-1.5 underline underline-offset-3"
            >
              Say what you like to eat
            </button>
          )
        )}
        <p className="mt-2 text-[15px] tabular-nums opacity-80">
          {p.area} · {plural(p.followers + (!me && s.following.includes(id) ? 1 : 0), 'follower')}
          {me && ` · ${s.following.length} following`}
        </p>
        {me && !s.joined && (
          <Button className="mt-4" onClick={() => s.setSheet({ kind: 'join' })}>
            Join
          </Button>
        )}
      </header>
      {me ? <MyProgress /> : <TheirProgress p={p} />}
      {!me && both.length > 0 && (
        <p className="mt-3 rounded-tile field-peach p-4 text-on-field">
          You've both been to{' '}
          {both.slice(0, 3).map((x, i) => (
            <span key={x.id}>
              {i > 0 && (i === Math.min(both.length, 3) - 1 ? ' and ' : ', ')}
              <A to={'place-' + x.id} className="font-semibold">
                {x.name}
              </A>
            </span>
          ))}
          .
        </p>
      )}
      <Tabs
        className="mt-8 mb-6"
        label="Profile"
        value={tab}
        onChange={setTab}
        items={[
          ['recs', 'Tips', recs.length],
          ['been', 'Been', been.length],
          ['lists', 'Collections', lists.length],
          ['asks', 'Questions', asks.length],
        ]}
      />
      {tab === 'recs' &&
        (recs.length ? (
          <ul className="grid grid-cols-2 gap-x-3 gap-y-7">
            {recs.map((r) => {
              const x = s.place(r.place)
              return (
                <li key={r.id}>
                  <a href={'#rec-' + r.id} className="press group block">
                    <Picture photo={r.photo} place={x} className="aspect-square" />
                    <span className="title mt-2.5 line-clamp-2 text-[18px] group-hover:underline">{x.name}</span>
                    <span className="voice mt-0.5 line-clamp-3 text-[15px] leading-snug text-muted-foreground">
                      {r.text}
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>
        ) : (
          <Empty
            title={me ? "What's the one place you'd send a friend?" : 'No tips yet'}
            text={me ? 'Start with that. One place, one reason.' : `${first} hasn't recommended anything yet.`}
            action={add('rec', 'Recommend a place')}
          />
        ))}
      {tab === 'lists' &&
        (lists.length ? (
          <div className="grid gap-3 @xl:grid-cols-2">
            {lists.map((l) => (
              <ListTile key={l.id} l={l} />
            ))}
          </div>
        ) : (
          <Empty
            title={me ? 'Make your first collection' : 'No collections yet'}
            text={me ? 'Turn the list in your Notes app into a page you can send.' : 'Nothing collected so far.'}
            action={add('list', 'New collection')}
          />
        ))}
      {tab === 'asks' &&
        (asks.length ? (
          <div className="-mt-3 divide-y divide-border">
            {asks.map((a) => (
              <AskRow key={a.id} a={a} />
            ))}
          </div>
        ) : (
          <Empty
            title="No questions yet"
            text={me ? 'Not sure where to eat this weekend? Ask.' : 'Nothing asked so far.'}
            action={add('ask', 'Ask something')}
          />
        ))}
      {tab === 'been' &&
        (been.length ? (
          <ul className="grid gap-6">
            {been.map((x) => {
              const v = visits.find((y) => y.place === x.id),
                r = recs.find((y) => y.place === x.id && y.been)
              return (
                <li key={x.id}>
                  <PlaceRow
                    as="h2"
                    p={x}
                    line={v?.text || r?.text ? <p className="line-clamp-2">{v?.text || r?.text}</p> : undefined}
                  />
                </li>
              )
            })}
          </ul>
        ) : (
          <Empty title="No visits yet" text="Places appear here once they've been visited." />
        ))}
      {!me && (
        <Foot>
          <FollowButton p={p} className="h-13 flex-1 text-[17px]" />
        </Foot>
      )}
    </div>
  )
}

/** What you're keeping, and the nudge to go. */
export function Saved() {
  const s = useStore(),
    [tab, setTab] = useState<'place' | 'list' | 'ask'>('place'),
    places = s.saved.place.map((x) => ({ x, p: s.place(x.id) })),
    lists = s.saved.list.map((x) => s.lists.find((l) => l.id === x.id)).filter((l) => !!l),
    asks = s.saved.ask.map((x) => s.asks.find((a) => a.id === x.id)).filter((a) => !!a)
  return (
    <div className="px-5 pt-3 pb-34">
      <div className="flex items-center justify-between gap-3">
        <h1 className="display text-[38px]">Saved</h1>
        {places.length > 0 && (
          <Button
            look="outline"
            onClick={() => {
              s.setFilters({ saved: true })
              go('home')
            }}
          >
            <MapTrifoldIcon size={20} aria-hidden />
            On the map
          </Button>
        )}
      </div>
      <DidYouGo />
      <Tabs
        className="mt-5 mb-5"
        label="Saved"
        value={tab}
        onChange={setTab}
        items={[
          ['place', 'Places', places.length],
          ['list', 'Collections', lists.length],
          ['ask', 'Questions', asks.length],
        ]}
      />
      {tab === 'place' &&
        (places.length ? (
          <ul className="grid grid-cols-2 gap-x-3 gap-y-6">
            {places.map(({ x, p }) => {
              const tip = s.recs.find((r) => r.id === x.via),
                went = s.beenTo(p.id).includes('you')
              return (
                <li key={p.id} className="relative flex flex-col">
                  <a href={'#place-' + p.id} className="press group block flex-1">
                    <Picture place={p} className="aspect-square" />
                    <span className="title mt-2.5 line-clamp-2 text-[18px] group-hover:underline">{p.name}</span>
                    <span className="meta block text-[14px]">
                      {tip ? `${p.area} · from ${s.person(tip.by).name.split(' ')[0]}` : p.area}
                    </span>
                  </a>
                  <Keep p={p} over className="absolute top-1 right-1" />
                  <Button
                    look="outline"
                    small
                    className="mt-2.5 w-full"
                    onClick={() => s.openComposer({ kind: 'visit', placeId: p.id, via: x.via })}
                  >
                    {went ? (
                      <>
                        <CheckCircleIcon size={18} weight="fill" aria-hidden className="text-interactive" />
                        Went. Add a visit
                      </>
                    ) : (
                      'I went'
                    )}
                  </Button>
                </li>
              )
            })}
          </ul>
        ) : (
          <Empty
            mood="hungry"
            title="Nothing on your list yet"
            text="Go through the stack and keep the ones that make you hungry."
            action={<Button onClick={() => go('explore')}>Start swiping</Button>}
          />
        ))}
      {tab === 'list' &&
        (lists.length ? (
          <div className="grid gap-3">
            {lists.map((l) => (
              <ListTile key={l.id} l={l} />
            ))}
          </div>
        ) : (
          <Empty
            title="No collections saved"
            text="Lists other people made, ready for the next free weekend."
            action={<Button onClick={() => go('lists')}>See collections</Button>}
          />
        ))}
      {tab === 'ask' &&
        (asks.length ? (
          <div className="-mt-3 divide-y divide-border">
            {asks.map((a) => (
              <AskRow key={a.id} a={a} />
            ))}
          </div>
        ) : (
          <Empty
            title="No questions saved"
            text="Save one and we'll tell you when new answers come in."
            action={<Button onClick={() => go('asks')}>See questions</Button>}
          />
        ))}
      {(places.length > 0 || lists.length > 0) && (
        <p className="meta mt-8 text-center">Only you can see what you save.</p>
      )}
    </div>
  )
}

/** Every collection, or only the ones you keep. */
export function Lists() {
  const s = useStore(),
    [tab, setTab] = useState<'top' | 'saved' | 'mine'>('top')
  const all = [...s.lists].sort((a, b) => b.saves - a.saves),
    show =
      tab === 'top'
        ? all
        : tab === 'saved'
          ? all.filter((l) => s.isSaved('list', l.id))
          : all.filter((l) => l.by === 'you')
  return (
    <div className="px-5 pt-1 pb-34">
      <Top name="Collections" />
      <h1 className="display text-[36px]">
        Collections <span className="text-[22px] text-muted-foreground">{all.length}</span>
      </h1>
      <Tabs
        className="mt-3 mb-5"
        label="Collections"
        value={tab}
        onChange={setTab}
        items={[
          ['top', 'Most saved'],
          ['saved', 'Saved'],
          ['mine', 'Yours'],
        ]}
      />
      {show.length ? (
        <div className="grid gap-3 @xl:grid-cols-2">
          {show.map((l) => (
            <ListTile key={l.id} l={l} />
          ))}
        </div>
      ) : (
        <Empty
          title={tab === 'mine' ? 'Make your first collection' : 'Nothing saved yet'}
          text={
            tab === 'mine'
              ? 'Turn the list in your Notes app into a page you can send.'
              : 'Save a collection and it stays here.'
          }
        />
      )}
      <Foot>
        <Button className="h-13 flex-1 text-[17px]" onClick={() => s.openComposer({ kind: 'list' })}>
          New collection
        </Button>
      </Foot>
    </div>
  )
}
