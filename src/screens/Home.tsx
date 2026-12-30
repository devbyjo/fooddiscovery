import { useMemo, useState } from 'react'
import { AREAS, type Post } from '../lib/data'
import { useStore } from '../lib/store'
import { Plate } from '../components/Art'
import { AskRow, PostCard } from '../components/posts'
import { ChallengePeek } from '../components/progress'
import { Bar as Top } from '../components/Slots'
import { Button, Chip, Empty, Tabs } from '../components/ui'

const STARTERS = ['Quiet cafe to work from in ', 'Dinner for two under ₹1,500 in ', 'Breakfast with parents in ']

export function AskBox() {
  const s = useStore()
  return (
    <section
      aria-labelledby="hungry"
      className="-mt-15 rounded-b-tile field-peach px-5 pt-16 pb-5 text-on-field @xl:px-6"
    >
      <div className="flex items-end justify-between gap-3">
        <h1 id="hungry" className="display pb-1 text-[40px] @xl:pb-2 @xl:text-[58px]">
          What are you hungry for?
        </h1>
        <Plate className="-mt-1 -mr-1 w-26 shrink-0 @xl:w-36" />
      </div>
      <button
        type="button"
        onClick={() => s.openComposer({ kind: 'ask' })}
        className="mt-3 flex h-13 w-full items-center press rounded-ctl bg-surface px-5 text-left shadow-float text-[17px] text-muted-foreground hover:bg-accent"
      >
        Ask people who eat around here
      </button>
      <div className="no-bar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 @xl:-mx-6 @xl:px-6">
        {STARTERS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => s.openComposer({ kind: 'ask', text: t })}
            className="press h-10 shrink-0 rounded-ctl bg-on-field/7 px-3.5 text-[15px] font-medium whitespace-nowrap hover:bg-on-field/8"
          >
            {t.replace(/ in $/, '')}
          </button>
        ))}
      </div>
    </section>
  )
}

export function FeedSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-10">
      <p className="sr-only" role="status">
        Loading posts
      </p>
      {[0, 1].map((i) => (
        <div key={i} className="skeleton">
          <div className="flex gap-3">
            <div className="size-10 rounded-full bg-surface" />
            <div className="grid flex-1 content-center gap-2">
              <div className="h-3.5 w-48 rounded bg-surface" />
              <div className="h-3 w-32 rounded bg-surface" />
            </div>
          </div>
          <div className="mt-4 aspect-[3/2] rounded-tile card" />
          <div className="mt-4 h-6 w-2/3 rounded bg-surface" />
          <div className="mt-3 h-4 w-full rounded bg-surface" />
        </div>
      ))}
    </div>
  )
}

export function Home() {
  const s = useStore(),
    [tab, setTab] = useState<'all' | 'follow' | 'near'>('all')
  const posts = useMemo(() => {
    const all: Post[] = [...s.asks, ...s.recs.filter((r) => !r.askId), ...s.lists, ...s.visits]
    const area = (p: Post) => (p.kind === 'ask' ? p.area : p.kind === 'list' ? undefined : s.place(p.place).area)
    return all
      .filter((p) =>
        tab === 'follow'
          ? s.following.includes(p.by) || p.by === 'you'
          : tab === 'near'
            ? s.me.areas.includes(area(p) ?? '')
            : true,
      )
      .sort((a, b) => b.at - a.at)
  }, [s.asks, s.recs, s.lists, s.visits, s.following, s.me.areas, tab, s.places])
  const waiting = s.asks.filter((a) => a.by !== 'you' && !s.recs.some((r) => r.askId === a.id))
  const list = s.preview === 'empty' ? [] : posts
  return (
    <div className="pb-16">
      <Top name="Questions" />
      <AskBox />
      <div className="px-5">
        <Tabs
          className="mt-3 mb-7"
          label="Feed"
          value={tab}
          onChange={setTab}
          items={[
            ['all', 'Everyone'],
            ['follow', 'Following'],
            ['near', 'Near me'],
          ]}
        />
        {tab === 'near' && (
          <div className="-mt-2 mb-7">
            <p className="mb-2 font-semibold">Your areas</p>
            <div className="flex flex-wrap gap-2">
              {AREAS.map((a) => (
                <Chip
                  key={a}
                  on={s.me.areas.includes(a)}
                  onClick={() =>
                    s.setAreas(s.me.areas.includes(a) ? s.me.areas.filter((x) => x !== a) : [...s.me.areas, a])
                  }
                >
                  {a}
                </Chip>
              ))}
            </div>
          </div>
        )}
        {s.preview === 'loading' ? (
          <FeedSkeleton />
        ) : s.preview === 'error' ? (
          <Empty
            mood="lost"
            title="The feed didn't load"
            text="You may be offline. Anything you've saved is still in your profile."
            action={<Button onClick={() => s.setPreview(null)}>Try again</Button>}
          />
        ) : !list.length ? (
          <Empty
            title={tab === 'follow' ? 'Follow a few people whose taste you trust' : 'Nothing here yet'}
            text={
              tab === 'follow'
                ? 'Their questions, tips and visits will show up here.'
                : 'Be the first to ask or recommend something in these areas.'
            }
            action={
              <Button
                onClick={() =>
                  tab === 'follow' ? (setTab('all'), s.setPreview(null)) : s.openComposer({ kind: 'pick' })
                }
              >
                {tab === 'follow' ? 'Find people to follow' : 'Share something'}
              </Button>
            }
          />
        ) : (
          <div className="grid gap-11">
            {list.map((p, i) => (
              <div key={p.id} className="contents">
                <PostCard post={p} />
                {i === 1 && tab === 'all' && <ChallengePeek />}
                {i === 3 && tab === 'all' && waiting.length > 0 && (
                  <section className="border-y border-border py-4">
                    <h2 className="title text-xl">Waiting for an answer</h2>
                    <div className="divide-y divide-border">
                      {waiting.slice(0, 3).map((a) => (
                        <AskRow key={a.id} a={a} />
                      ))}
                    </div>
                  </section>
                )}
              </div>
            ))}
          </div>
        )}
        {!s.preview && list.length > 0 && <p className="meta mt-14 text-center">That's everything for now.</p>}
      </div>
    </div>
  )
}
