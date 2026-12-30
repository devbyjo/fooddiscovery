import { useState } from 'react'
import { ArrowSquareOutIcon, LinkIcon } from '@phosphor-icons/react'
import { checkedOn, credit, GUIDES_READ, mentions, OPENED, POSTS_READ, TALKED, type Mention } from '../lib/buzz'
import { plural, useStore } from '../lib/store'
import { Art } from '../components/Art'
import { PlaceRow } from '../components/posts'
import { Keep } from '../components/cards'
import { Bar as Top } from '../components/Slots'
import { Button, Tabs } from '../components/ui'

const Credit = ({ m, short }: { m: Mention; short?: boolean }) => (
  <a
    href={m.url}
    target="_blank"
    rel="noreferrer"
    className="inline-flex items-center gap-1 py-1 text-[15px] font-semibold text-interactive underline-offset-3 hover:underline"
  >
    {credit(m, short)}
    <ArrowSquareOutIcon size={15} aria-hidden />
    <span className="sr-only"> (opens the original)</span>
  </a>
)

/** The newest source is always there. The rest open on a tap. */
function Credits({ hits }: { hits: Mention[] }) {
  const [all, setAll] = useState(false)
  return (
    <div className="flex flex-wrap items-center gap-x-5">
      {(all ? hits : hits.slice(0, 1)).map((m) => (
        <Credit key={m.url} m={m} short />
      ))}
      {!all && hits.length > 1 && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="py-1 text-[15px] font-semibold text-muted-foreground hover:underline"
        >
          and {hits.length - 1} more
        </button>
      )}
    </div>
  )
}

/** Every outside mention of one place, each with its source. */
export function Outside({ id }: { id: string }) {
  const all = mentions(id)
  if (!all.length) return null
  return (
    <section aria-labelledby="outside" className="mt-8">
      <h2 id="outside" className="title text-xl">
        Outside Tindi
      </h2>
      <ul className="mt-2 divide-y divide-border">
        {all.map((m) => (
          <li key={m.url + m.line} className="py-3">
            <p>{m.line}</p>
            <Credit m={m} />
          </li>
        ))}
      </ul>
      <p className="meta">Our summary, not their words. Checked {checkedOn}.</p>
    </section>
  )
}

/** What people elsewhere are recommending. Kept apart from members' own words, and every line links to where it came from. */
export function Buzz() {
  const s = useStore(),
    [tab, setTab] = useState<'x' | 'new'>('x'),
    rows = tab === 'x' ? TALKED : OPENED
  return (
    <div className="pb-16">
      <Top name="Buzzing around town" />
      <header className="-mt-15 rounded-b-tile field-orange px-5 pt-15 pb-5 text-on-field">
        <div className="flex items-end justify-between gap-3">
          <h1 className="display pb-1 text-[38px] @xl:text-[52px]">Buzzing around town</h1>
          <Art name="buzz" className="-mr-1 h-auto w-26 shrink-0 @xl:w-36" />
        </div>
        <p className="mt-2 text-[17px]">
          Places people named in {POSTS_READ} public posts on X and {GUIDES_READ} food guides. Checked {checkedOn}.
        </p>
      </header>
      <div className="px-5">
        <Tabs
          className="mt-3 mb-6"
          label="Buzzing"
          value={tab}
          onChange={setTab}
          items={[
            ['x', 'People on X', TALKED.length],
            ['new', 'New in town', OPENED.length],
          ]}
        />
        <ol className="grid gap-8">
          {rows.map(({ id, hits }) => {
            const p = s.place(id)
            return (
              <li key={id}>
                <PlaceRow
                  as="h2"
                  p={p}
                  right={<Keep p={p} className="-mt-1 -mr-2.5 hover:bg-accent" />}
                  line={
                    tab === 'x' && hits.length > 1 ? (
                      <span className="shout inline-block rounded-[8px] bg-secondary px-2.5 pt-1.5 pb-1 text-[15px] text-secondary-foreground">
                        {plural(hits.length, 'post')}
                      </span>
                    ) : undefined
                  }
                />
                <p className="mt-2">{hits[0].line}</p>
                <Credits hits={hits} />
              </li>
            )
          })}
        </ol>
        <section className="mt-12 rounded-tile card p-5">
          <h2 className="title text-xl">Seen a good one on Instagram or Reddit?</h2>
          <p className="mt-1.5 mb-4 text-muted-foreground">
            Tindi can't read those two by itself yet. Paste the link and tell people what you saw.
          </p>
          <Button onClick={() => s.openComposer({ kind: 'rec', heard: true })}>
            <LinkIcon size={19} aria-hidden />
            Share a link
          </Button>
        </section>
        <p className="meta mt-6">
          This list was put together once and doesn't update by itself yet. Posts by restaurants, promoters and bots
          were left out.
        </p>
      </div>
    </div>
  )
}
