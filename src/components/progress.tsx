import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { ArrowsClockwiseIcon, CaretRightIcon, CheckIcon, XIcon } from '@phosphor-icons/react'
import { cn } from '../lib/cn'
import type { Person, Place } from '../lib/data'
import { buzz, grab } from '../lib/feel'
import { call, LIVE, type Shown } from '../lib/live'
import { match } from '../lib/taste'
import { go, onReveal, plural, useStore, when, type News, type Win as Earned } from '../lib/store'
import { fills, rare, read, type Challenge, type Moved, type Progress } from '../game/engine'
import { fromPosts, type Win } from '../game/play'
import {
  CHALLENGES,
  LEVELS,
  MEASURE,
  PAGES,
  STAMPS,
  WHY,
  stamp,
  type ChallengeId,
  type Measure,
  type StampId,
  type Why,
} from '../game/rules'
import { Art, type ArtName } from './Art'
import { Character, lookOf } from './Character'
import { Note } from './controls'
import { Bar as Top } from './Slots'
import { Button, Sheet } from './ui'

/* The quiet layer: a Food Passport, five levels and a few challenges. Built from these parts, everywhere. */

export const Bar = ({ part, label, className }: { part: number; label: string; className?: string }) => (
  <span
    role="progressbar"
    aria-label={label}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={Math.round(part * 100)}
    className={cn('block h-2 overflow-hidden rounded-ctl bg-progress-track', className)}
  >
    <span
      className="fill block size-full rounded-ctl bg-progress"
      style={{ transform: `scaleX(${part > 0 ? Math.max(0.03, part) : 0})` }}
    />
  </span>
)
/** Goes round your face on the map. The only sign of progress there. */
export const Ring = ({ part }: { part: number }) => (
  <svg viewBox="0 0 60 60" aria-hidden className="pointer-events-none absolute inset-0 size-full -rotate-90">
    <circle cx="30" cy="30" r="28" fill="none" stroke="var(--progress-track)" strokeWidth="3.5" />
    <circle
      cx="30"
      cy="30"
      r="28"
      fill="none"
      stroke="var(--progress)"
      strokeWidth="3.5"
      strokeLinecap="round"
      pathLength={100}
      strokeDasharray={`${Math.max(2, part * 100)} 100`}
    />
  </svg>
)
const day = (at: number, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) =>
  new Date(at).toLocaleDateString('en-IN', o)

// ---- the stamp
/** A 100 by 120 sheet of paper with holes punched along every edge. */
const EDGE = (() => {
  const side = (n: number, dx: number, dy: number, len: number) => {
    const r = 2.6,
      gap = (len - n * 2 * r) / (n + 1)
    return (
      Array.from({ length: n }, () => `l${dx * gap} ${dy * gap}a${r} ${r} 0 0 0 ${dx * 2 * r} ${dy * 2 * r}`).join('') +
      `l${dx * gap} ${dy * gap}`
    )
  }
  return `M0 0${side(11, 1, 0, 100)}${side(13, 0, 1, 120)}${side(11, -1, 0, 100)}${side(13, 0, -1, 120)}z`
})()
/** The cancellation mark that lands on a stamp when it's yours. */
const Postmark = ({ at, className }: { at: number; className?: string }) => (
  <svg
    viewBox="0 0 150 80"
    aria-hidden
    className={cn('absolute text-paper-ink opacity-55 mix-blend-multiply', className)}
    fill="none"
    stroke="currentColor"
    strokeWidth="2.6"
  >
    <circle cx="40" cy="40" r="35" />
    <circle cx="40" cy="40" r="26" strokeWidth="1.6" />
    <path
      d="M78 22q9-7 18 0t18 0t18 0t18 0M80 34q9-7 18 0t18 0t18 0t18 0M80 46q9-7 18 0t18 0t18 0t18 0M78 58q9-7 18 0t18 0t18 0t18 0"
      strokeWidth="2.2"
    />
    <text x="40" y="39" textAnchor="middle" fill="currentColor" stroke="none" className="title" fontSize="15">
      {day(at, { day: 'numeric' })}
    </text>
    <text x="40" y="53" textAnchor="middle" fill="currentColor" stroke="none" className="title" fontSize="12">
      {day(at, { month: 'short' }).toUpperCase()}
    </text>
  </svg>
)
export function StampArt({
  id,
  at,
  className,
  named,
  slam,
  i = 0,
}: {
  id: StampId
  at?: number
  className?: string
  named?: boolean
  slam?: boolean
  i?: number
}) {
  const s = stamp(id)
  return (
    <span
      aria-hidden
      className={cn('stamp relative block aspect-[5/6] shrink-0', slam && 'slam', className)}
      style={{ '--i': i } as CSSProperties}
    >
      <svg
        viewBox="0 0 100 120"
        preserveAspectRatio="none"
        className={cn('absolute inset-0 size-full overflow-visible', at && 'stamp-paper')}
      >
        <path
          d={EDGE}
          fill={at ? 'var(--paper)' : 'transparent'}
          stroke={at ? 'none' : 'var(--dash)'}
          strokeWidth="1.4"
          strokeDasharray={at ? undefined : '3.4 2.6'}
        />
      </svg>
      <span
        className={'absolute inset-x-[9%] inset-y-[7.5%] overflow-hidden rounded-[3px]'}
        style={{ background: at ? `var(--pale-${s.tint})` : undefined }}
      >
        <Art
          name={s.art as ArtName}
          className={cn(
            'absolute inset-x-[8%] w-[84%]',
            !at && 'opacity-55',
            named ? 'top-[7%] h-[66%]' : 'top-[10%] h-[80%]',
          )}
        />
        {named && (
          <span
            className={cn(
              'title absolute inset-x-[5%] bottom-[5.5%] text-center text-[10.5cqw] leading-none',
              at ? 'text-paper-ink' : 'text-muted-foreground',
            )}
          >
            {s.name}
          </span>
        )}
      </span>
      {at && <Postmark at={at} className="postmark top-[2%] -right-[12%] w-[72%] rotate-[14deg]" />}
    </span>
  )
}
/** One in the passport, with its name and how far along it is. */
function StampButton({ x, i }: { x: Progress['stamps'][number]; i: number }) {
  const s = useStore(),
    t = stamp(x.id)
  return (
    <button
      type="button"
      onClick={() => s.setSheet({ kind: 'stamp', id: x.id })}
      aria-label={`${t.name} stamp, ${x.at ? `collected ${day(x.at)}` : `${x.n} of ${x.goal}`}`}
      className="press grid w-full justify-items-center gap-2 rounded-tile text-center"
    >
      <StampArt
        id={x.id}
        at={x.at}
        className={cn('w-[88%]', x.at && (i % 3 === 0 ? '-rotate-2' : i % 3 === 1 ? 'rotate-1' : '-rotate-1'))}
      />
      <span className={cn('text-[15px] leading-tight font-semibold', !x.at && 'text-muted-foreground')}>
        {t.name}
        {!x.at && (
          <span className="block font-medium tabular-nums">
            {x.n} of {x.goal}
          </span>
        )}
      </span>
    </button>
  )
}

// ---- what just moved, said in one line
export const movedName = (m: Moved) => (m.kind === 'stamp' ? `${stamp(m.id).name} stamp` : CHALLENGES[m.id].name)
/** Under the message after a post, save or visit. */
export function Moment({ win }: { win: Earned }) {
  const c = win.moments.find((m) => m.kind === 'challenge'),
    m = win.moved
  if (c)
    return (
      <Line
        art={
          <span className="solid solid-secondary grid size-full place-items-center rounded-full">
            <CheckIcon size={22} />
          </span>
        }
        a={`${CHALLENGES[c.id].name}, done`}
        b="A new challenge is waiting in your passport"
      />
    )
  if (!m) return null
  return (
    <Line
      art={m.kind === 'stamp' ? <StampArt id={m.id} className="mx-auto w-9" /> : <Art name="st-chilli" />}
      a={movedName(m)}
      b={
        <span className="mt-1 flex items-center gap-2.5">
          <Bar part={m.n / m.goal} label={`${movedName(m)}: ${m.n} of ${m.goal}`} className="max-w-40 flex-1" />
          <span className="font-semibold tabular-nums">
            {m.n} of {m.goal}
          </span>
        </span>
      }
    />
  )
}
const Line = ({ art, a, b }: { art: ReactNode; a: string; b: ReactNode }) => (
  <span className="flex items-center gap-3 border-t border-border pt-2 pr-3 pb-2">
    <span className="pop size-11 shrink-0">{art}</span>
    <span className="min-w-0 flex-1">
      <span className="block leading-5 font-semibold">{a}</span>
      <span className="block text-[15px]">{b}</span>
    </span>
  </span>
)
export type Preview = { counts: boolean; why?: Why; moments: News['moments']; moved?: Moved }
/** Next to the button while posting: what it counts towards, or what would make it count. */
export function worthNote(w?: Preview) {
  if (!w) return
  if (!w.counts) return w.why && WHY[w.why]
  const done = w.moments.find((m) => m.kind === 'stamp') ?? w.moments.find((m) => m.kind === 'challenge')
  return done
    ? done.kind === 'stamp'
      ? `This completes your ${stamp(done.id).name} stamp`
      : `This completes ${CHALLENGES[done.id as ChallengeId].name}`
    : w.moved && `Counts towards ${w.moved.kind === 'stamp' ? `your ${movedName(w.moved)}` : movedName(w.moved)}`
}

// ---- the reveal: new stamps, then a new level. Only ever after something you did.
export function Reveal() {
  const s = useStore(),
    [x, set] = useState<News | null>(null),
    [open, setOpen] = useState(false),
    [page, setPage] = useState(0)
  useEffect(
    () =>
      onReveal((n) => {
        s.patch((p) => ({
          seen: [
            ...new Set([
              ...p.seen,
              ...n.moments.flatMap((m) =>
                m.kind === 'stamp' ? 'g-stamp:' + m.id : m.kind === 'level' ? 'g-level' + m.level : [],
              ),
            ]),
          ],
        }))
        setTimeout(() => {
          set(n)
          setPage(0)
          setOpen(true)
        }, 420)
      }),
    [],
  )
  const stamps = x?.moments.filter((m) => m.kind === 'stamp') ?? [],
    level = x?.moments.find((m) => m.kind === 'level')?.level,
    last = page === 1 || !stamps.length || !level,
    showLevel = !!level && (page === 1 || !stamps.length),
    look = lookOf(s.person('you'))
  useEffect(() => {
    if (open) {
      const t = setTimeout(() => buzz(showLevel ? [10, 60, 20] : [0, 26, 60, 12]), 260)
      return () => clearTimeout(t)
    }
  }, [open, page])
  if (!x) return null
  const won = (id: StampId) => {
    const t = stamp(id),
      at = s.progress.finds
        .filter((f) => fills(id, f))
        .slice(0, 2)
        .map((f) => s.place(f.place).name)
    return t.won ?? (at.length ? at.join(' and ') : t.line)
  }
  const three = stamps.slice(0, 3),
    to = LEVELS[level ?? 0]
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Backdrop data-shade="dark" className="backdrop fixed inset-0 z-60 veil-deep" />
        <Dialog.Popup
          data-sheet
          data-shade="dark"
          finalFocus={() => document.getElementById('main')}
          className="backdrop fixed inset-0 z-60 grid place-items-center overflow-y-auto p-6 text-center outline-none"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false)
          }}
        >
          {x.action && (
            <Dialog.Close
              aria-label="Close"
              className="press absolute top-[max(12px,env(safe-area-inset-top))] right-3 grid size-12 place-items-center rounded-full glass-float"
            >
              <XIcon size={21} aria-hidden />
            </Dialog.Close>
          )}
          <div key={page} className="w-full max-w-90">
            {page === 0 && (
              <p className="mx-auto mb-6 flex w-fit items-center gap-2 rounded-ctl glass-frost px-4 py-2 text-[15px] font-medium">
                <CheckIcon size={17} aria-hidden className="text-success" />
                {x.title}
              </p>
            )}
            {showLevel ? (
              <>
                <Art name={`level-${level}`} className="pop mx-auto h-40 w-auto" />
                <p className="mt-6 font-semibold">New level</p>
                <Dialog.Title className="display mt-1 text-[40px]">{LEVELS[level - 1].name}</Dialog.Title>
                <Dialog.Description className="mt-3 text-lg">
                  {LEVELS[level - 1].line}.{to ? ` Next is ${to.name}.` : ' There is nothing above this.'}
                </Dialog.Description>
              </>
            ) : (
              <>
                <div className="relative mx-auto flex h-82 items-end justify-center">
                  <span className="cheer absolute bottom-50 left-1/2 block w-42 -translate-x-1/2">
                    <Character big stand look={look} />
                  </span>
                  {three.map((m, i) => (
                    <StampArt
                      key={m.id}
                      id={m.id}
                      at={Date.now()}
                      named
                      slam
                      i={i}
                      className={cn(
                        three.length === 1 ? 'w-44' : 'w-35',
                        three.length > 1 && (i ? '-ml-9 rotate-6' : '-rotate-6'),
                        three.length === 3 && i === 1 && 'z-10 rotate-0',
                      )}
                    />
                  ))}
                </div>
                <p className="mt-7 font-semibold">{stamps.length > 1 ? `${stamps.length} new stamps` : 'New stamp'}</p>
                <Dialog.Title className="display mt-1 text-[36px]">
                  {stamps.length > 1 ? stamps.map((m) => stamp(m.id).name).join(' and ') : stamp(three[0].id).name}
                </Dialog.Title>
                <Dialog.Description className="mt-3 text-lg">
                  {stamps.length > 1
                    ? `${s.progress.got} of ${s.progress.stamps.length} in your passport.`
                    : won(three[0].id) + (stamp(three[0].id).won ? '.' : '')}
                </Dialog.Description>
              </>
            )}
            <div className="mt-7 flex flex-wrap justify-center gap-2.5">
              {last ? (
                <>
                  <Button
                    onClick={() => {
                      setOpen(false)
                      go('passport')
                    }}
                  >
                    Open passport
                  </Button>
                  {x.action ? (
                    <Button
                      look="outline"
                      onClick={() => {
                        setOpen(false)
                        x.action!.run()
                      }}
                    >
                      {x.action.label}
                    </Button>
                  ) : (
                    <Button look="outline" onClick={() => setOpen(false)}>
                      Carry on
                    </Button>
                  )}
                </>
              ) : (
                <Button onClick={() => setPage(1)}>There's more</Button>
              )}
            </div>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

// ---- challenges
/** Where to go to get on with one. */
export function useStart() {
  const s = useStore()
  return (id: ChallengeId) => {
    const ask = s.asks.find((a) => a.by !== 'you' && !s.recs.some((r) => r.askId === a.id && r.by === 'you')),
      went = s.saved.place.find((x) => !s.visits.some((v) => v.by === 'you' && v.place === x.id))
    if (id === 'sharer') return s.openComposer({ kind: 'rec' })
    if (id === 'curator') return s.openComposer({ kind: 'list' })
    if (id === 'visits' && went) return s.openComposer({ kind: 'visit', placeId: went.id, via: went.via })
    if (id === 'helper' && ask) return go('ask-' + ask.id)
    if (id === 'trail') return go('lists')
    if (id === 'saver' && !s.me.eats?.likes.length) return s.setSheet({ kind: 'edit', id: 'taste' })
    const areas = new Set(s.progress.finds.map((f) => f.area))
    s.setFilters(
      id === 'cafes'
        ? { cat: 'cafes', tab: 'places' }
        : id === 'hood'
          ? {
              area: [
                'HSR Layout',
                'Malleshwaram',
                'Jayanagar',
                'Basavanagudi',
                'Indiranagar',
                'Koramangala',
                'Central Bengaluru',
              ].find((a) => !areas.has(a)),
              tab: 'places',
            }
          : {},
    )
    go('explore')
  }
}
const GO: Partial<Record<ChallengeId, string>> = {
  sharer: 'Recommend a place',
  curator: 'Start a collection',
  helper: 'See a question',
  trail: 'Pick a trail',
  visits: 'Share a visit',
  saver: 'Find tips',
}
function ChallengeRow({ c }: { c: Challenge }) {
  const k = CHALLENGES[c.id]
  return (
    <div>
      <p className="title text-lg">{k.name}</p>
      <p className="mt-0.5 text-[15px]">{k.line(c.goal)}</p>
      {c.goal > 1 && (
        <div className="mt-2 flex items-center gap-2.5">
          <Bar part={c.n / c.goal} label={`${k.name}: ${c.n} of ${c.goal}`} className="flex-1" />
          <span className="text-[14px] font-semibold tabular-nums">
            {c.n} of {c.goal}
          </span>
        </div>
      )}
    </div>
  )
}
export function Challenges() {
  const s = useStore(),
    start = useStart(),
    p = s.progress
  return (
    <section className="mt-10" aria-labelledby="challenges">
      <h2 id="challenges" className="display text-[26px]">
        Something to try
      </h2>
      <p className="mt-1.5 text-muted-foreground">
        No deadlines. Swap any that don't suit you.{p.done > 0 && ` ${plural(p.done, 'challenge')} done so far.`}
      </p>
      <ul className="no-bar -mx-5 mt-4 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5" onPointerDown={grab}>
        {p.challenges.map((c) => (
          <li key={c.group + c.id} className="flex w-70 shrink-0 snap-start flex-col rounded-tile card p-4">
            <ChallengeRow c={c} />
            <div className="mt-auto flex gap-2 pt-3.5">
              <Button look="outline" small onClick={() => start(c.id)}>
                {GO[c.id] ?? 'Find places'}
              </Button>
              <Button
                look="ghost"
                small
                aria-label={`Swap ${CHALLENGES[c.id].name} for another`}
                onClick={() => s.swap(c.group)}
              >
                <ArrowsClockwiseIcon size={17} aria-hidden />
                Swap
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
/** One challenge, tucked between posts. It can be put away. */
export function ChallengePeek({ among, className }: { among?: ChallengeId[]; className?: string }) {
  const s = useStore(),
    start = useStart(),
    p = s.progress,
    off = (c: Challenge) => `${s.show ?? ''}try-${c.group}${c.k}${c.id}`
  const c =
    p.started && s.joined
      ? p.challenges
          .filter((x) => (!among || among.includes(x.id)) && !s.seen.includes(off(x)))
          .sort((a, b) => b.n / b.goal - a.n / a.goal)[0]
      : undefined
  if (!c) return null
  return (
    <section aria-label="Something to try" className={cn('rounded-tile card p-4', className)}>
      <div className="-mt-2 mb-1 flex items-center justify-between">
        <p className="meta">Something to try</p>
        <button
          type="button"
          aria-label="Put this away"
          onClick={() => s.patch((x) => ({ seen: [...x.seen, off(c)] }))}
          className="-mr-2 grid size-10 place-items-center rounded-ctl text-muted-foreground hover:bg-accent"
        >
          <XIcon size={17} aria-hidden />
        </button>
      </div>
      <ChallengeRow c={c} />
      <Button look="outline" small className="mt-3.5" onClick={() => start(c.id)}>
        {GO[c.id] ?? 'Find places'}
      </Button>
    </section>
  )
}

// ---- levels
const need = (x: { id: Measure; n: number; goal: number }) => MEASURE[x.id](x.goal)
/** The one thing closest to done on the way to the next level. */
const closest = (p: Progress) =>
  p.next?.needs.filter((x) => x.n < x.goal).sort((a, b) => b.n / b.goal - a.n / a.goal)[0]
/** Next to a name, once someone is past the first level. */
export function LevelMark({ id, className }: { id: string; className?: string }) {
  const s = useStore(),
    l = s.levels[id] ?? 1
  if (l < 2) return null
  return (
    <span title={LEVELS[l - 1].name} className={cn('inline-block h-4.5 w-6 translate-y-0.5', className)}>
      <Art name={`level-${l}`} alt={LEVELS[l - 1].name} />
    </span>
  )
}
export function LevelSheet({ close }: { close: () => void }) {
  const s = useStore(),
    p = s.progress
  return (
    <Sheet open onClose={close} title="Your level">
      <div className="text-center">
        <Art name={`level-${p.level}`} className="pop mx-auto h-28 w-auto" />
        <p className="display mt-3 text-[30px]">{p.name}</p>
        <p className="mt-1.5 text-muted-foreground">{LEVELS[p.level - 1].line}</p>
      </div>
      <ol className="mt-7 grid gap-1">
        {LEVELS.map((l, i) => {
          const n = i + 1,
            now = n === p.level + 1
          return (
            <li
              key={l.name}
              aria-current={n === p.level ? 'step' : undefined}
              className={cn('flex gap-3.5 rounded-tile px-3 py-2.5', now && 'card')}
            >
              <Art name={`level-${n}`} className={cn('h-10 w-13 shrink-0', n > p.level && 'opacity-40 grayscale')} />
              <div className="min-w-0 flex-1">
                <p className="title flex items-center gap-2 text-lg">
                  {l.name}
                  {n <= p.level && <CheckIcon size={18} className="text-interactive" aria-label="reached" />}
                </p>
                {now ? (
                  <ul className="mt-2 grid gap-2.5 pb-1">
                    {p.next!.needs.map((x) => (
                      <li key={x.id} className="text-[15px]">
                        <span className="flex justify-between gap-3">
                          <span>{need(x)}</span>
                          <span className="font-semibold tabular-nums">
                            {x.n >= x.goal ? (
                              <CheckIcon size={18} className="text-interactive" aria-label="done" />
                            ) : (
                              `${x.n} of ${x.goal}`
                            )}
                          </span>
                        </span>
                        {x.n < x.goal && <Bar part={x.n / x.goal} label={need(x)} className="mt-1.5 h-1.5" />}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[15px] text-muted-foreground">
                    {n === 1
                      ? 'Where everyone starts'
                      : (Object.entries(l.needs) as [Measure, number][])
                          .map(([id, goal]) => MEASURE[id](goal))
                          .join(', ')
                          .replace(/, ([A-Z])/g, (_, c: string) => ', ' + c.toLowerCase())}
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
      <p className="meta mt-5">
        Saving, scrolling and voting never count, and neither does the same place twice. Your level doesn't change who
        sees your tips.
      </p>
    </Sheet>
  )
}

// ---- where a stamp points you
function useIdeas() {
  const s = useStore(),
    been = new Set(s.progress.finds.map((f) => f.place))
  return (id: StampId, n: number): Place[] => {
    const t = stamp(id),
      fit = (p: Place) =>
        t.page === 'mile'
          ? id === 'first' || (id === 'gem' ? rare(p.id, s.known(p.id)) : id === 'fave' && s.known(p.id) >= 8)
          : fills(id, { area: String(p.area), cats: p.cats })
    return s.places
      .filter((p) => !been.has(p.id) && fit(p))
      .map((p) => ({
        p,
        w:
          (s.me.eats ? match(p, s.me.eats, s.me.areas).score : 0) +
          Math.min(3, s.recs.filter((r) => r.place === p.id).length) +
          (s.isSaved('place', p.id) ? 4 : 0),
      }))
      .sort((a, b) => b.w - a.w)
      .slice(0, n)
      .map((x) => x.p)
  }
}
const Idea = ({ p }: { p: Place }) => {
  const s = useStore(),
    tip = s.recs.find((r) => r.place === p.id && r.by !== 'you')
  return (
    <a
      href={'#place-' + p.id}
      onClick={() => s.setSheet(null)}
      className="group flex items-center gap-3 rounded-tile py-1.5"
    >
      <span className="size-13 shrink-0">
        <Art name={`s-${p.dish}`} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="title block truncate text-lg group-hover:underline">{p.name}</span>
        <span className="meta block truncate">
          {tip ? `${s.person(tip.by).name.split(' ')[0]} says go` : p.cuisine} · {p.area}
        </span>
      </span>
      <CaretRightIcon size={18} aria-hidden className="shrink-0 text-muted-foreground" />
    </a>
  )
}
export function StampSheet({ id, close }: { id: StampId; close: () => void }) {
  const s = useStore(),
    t = stamp(id),
    x = s.progress.stamps.find((y) => y.id === id)!,
    ideas = useIdeas()(id, 3),
    counted = t.page === 'mile' ? [] : s.progress.finds.filter((f) => fills(id, f)),
    left = x.goal - x.n
  const more = () => {
    close()
    if (t.area) s.setFilters({ area: t.area, tab: 'places' })
    else if (t.cats)
      s.setFilters({
        cat: t.cats[t.cats.length - 1] === 'south' ? 'breakfast' : t.cats[t.cats.length - 1],
        tab: 'places',
      })
    go('explore')
  }
  const act: Partial<Record<StampId, [string, () => void]>> = {
    first: ['Tell people about a place', () => s.openComposer({ kind: 'rec' })],
    curator: ['Start a collection', () => s.openComposer({ kind: 'list' })],
    trail: ['Pick a trail', () => go('lists')],
    taste: ['Recommend a place', () => s.openComposer({ kind: 'rec' })],
    spree: ['See challenges', () => go('passport')],
    company: ['Join a conversation', () => go('asks')],
  }
  return (
    <Sheet open onClose={close} title={t.page === 'mile' ? 'Milestone' : PAGES[t.page][0]}>
      <div className="text-center">
        <StampArt id={id} at={x.at} named className="mx-auto w-44 rotate-[-2deg]" />
        <p className="display mt-6 text-[30px]">{t.name}</p>
        <p className="mt-1.5">{t.line}</p>
        {x.at ? (
          <p className="meta mt-2">Collected {day(x.at, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        ) : (
          <>
            <Bar part={x.n / x.goal} label={`${x.n} of ${x.goal}`} className="mx-auto mt-4 max-w-50" />
            <p className="mt-2 text-[15px] font-semibold tabular-nums">
              {t.page === 'mile'
                ? `${x.n} of ${x.goal}`
                : `${left === 1 ? 'One more place' : `${left} places`} ${t.area ? `in ${t.name}` : 'to go'}`}
            </p>
          </>
        )}
      </div>
      {counted.length > 0 && (
        <section className="mt-7">
          <h3 className="font-semibold">
            {t.area ? `You've found ${plural(counted.length, 'place')} here` : 'You counted these towards it'}
          </h3>
          <p className="mt-1 text-muted-foreground">{counted.map((f) => s.place(f.place).name).join(', ')}</p>
        </section>
      )}
      {ideas.length > 0 && (!x.at || t.page !== 'mile') && (
        <section className="mt-7">
          <h3 className="font-semibold">{x.at ? 'More to find' : 'Places that would count'}</h3>
          <ul className="mt-1.5">
            {ideas.map((p) => (
              <li key={p.id}>
                <Idea p={p} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="mt-5">
        {act[id] ? (
          !x.at && (
            <Button
              className="w-full"
              onClick={() => {
                close()
                act[id]![1]()
              }}
            >
              {act[id]![0]}
            </Button>
          )
        ) : (t.area || t.cats) && !ideas.length ? (
          <>
            <p className="mb-3 text-muted-foreground">
              You've been to every place we know {t.area ? 'here' : 'of this kind'}. Know another?
            </p>
            <Button
              className="w-full"
              onClick={() => {
                close()
                s.openComposer({ kind: 'rec' })
              }}
            >
              Add a place
            </Button>
          </>
        ) : (
          (t.area || t.cats) && (
            <Button look="outline" className="w-full" onClick={more}>
              See all {t.area ? `in ${t.name}` : 'of this kind'}
            </Button>
          )
        )}
      </div>
    </Sheet>
  )
}

// ---- on your own profile: who you are here, and the way into your passport
export function MyProgress() {
  const s = useStore(),
    p = s.progress,
    c = closest(p)
  if (!s.joined) return null
  const got = p.stamps.filter((x) => x.at).sort((a, b) => b.at! - a.at!),
    peek = [...got, ...p.stamps.filter((x) => !x.at)].slice(0, 3),
    i = p.impact
  return (
    <section aria-label="Your progress" className="mt-6">
      {s.show && <Sample />}
      <button
        type="button"
        onClick={() => go('passport')}
        aria-label={`Food Passport, ${p.got} of ${p.stamps.length} stamps`}
        className="press relative flex w-full items-center gap-4 overflow-hidden rounded-tile field-peach p-4 text-left"
      >
        <span aria-hidden className="flex shrink-0 pl-1">
          {peek.map((x, k) => (
            <StampArt
              key={x.id}
              id={x.id}
              at={x.at}
              className={cn('w-14', ['-rotate-6', '-ml-6 rotate-3', '-ml-6 rotate-10'][k])}
            />
          ))}
        </span>
        <span className="min-w-0 flex-1">
          <span className="title block text-[22px]">Food Passport</span>
          <span className="block text-[15px]">
            {p.got ? `${p.got} of ${p.stamps.length} stamps` : 'Your first stamp is one meal away'}
          </span>
        </span>
        <CaretRightIcon size={20} aria-hidden className="shrink-0" />
      </button>
      <button
        type="button"
        onClick={() => s.setSheet({ kind: 'progress' })}
        className="press mt-2.5 flex w-full items-center gap-4 rounded-tile card p-4 text-left"
      >
        <Art name={`level-${p.level}`} className="h-13 w-17 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="title block text-xl">{p.name}</span>
          {p.next && (
            <span className="mt-2 flex gap-1">
              {p.next.needs.map((x) => (
                <Bar key={x.id} part={x.n / x.goal} label={need(x)} className="flex-1" />
              ))}
            </span>
          )}
          <span className="mt-1.5 block text-[15px] text-muted-foreground">
            {c ? `${need(c)}, ${c.n} so far` : LEVELS[p.level - 1].line}
          </span>
        </span>
      </button>
      {i.people + i.visits > 0 && (
        <p className="mt-3.5 px-1">
          {i.people > 0 && `Your tips helped ${plural(i.people, 'person', 'people')}.`}
          {i.visits > 0 && ` ${plural(i.visits, 'visit')} happened because of you.`}
        </p>
      )}
    </section>
  )
}
const Sample = () => {
  const s = useStore()
  return (
    <Note
      className="mb-3"
      action={
        <Button small look="outline" onClick={() => s.setShow(null)}>
          Back to mine
        </Button>
      }
    >
      Sample progress, not yours.
    </Note>
  )
}

/** On other people's profiles: only what they've collected, worked out from their posts by the same rules. */
export function TheirProgress({ p }: { p: Person }) {
  const s = useStore(),
    [r, set] = useState<Shown | undefined>(() => {
      if (LIVE) return
      const x = read(fromPosts(s.world, p.id))
      return {
        level: x.level,
        stamps: x.stamps.filter((y) => y.at).map((y) => ({ id: y.id, at: y.at! })),
        people: x.impact.people,
      }
    })
  useEffect(() => {
    if (LIVE) call<Shown>('GET', `people/${p.id}/progress`).then(set, () => {})
  }, [p.id])
  if (!r) return null
  const l = LEVELS[r.level - 1]
  return (
    <section aria-label={`${p.name}'s passport`} className="mt-5 rounded-tile card p-4">
      <p className="flex items-center gap-3">
        <Art name={`level-${r.level}`} className="h-9 w-12 shrink-0" />
        <span>
          <span className="title block text-lg">{l.name}</span>
          <span className="meta block">{l.line}</span>
        </span>
      </p>
      {r.stamps.length > 0 && (
        <ul className="no-bar -mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pt-2 pb-1">
          {r.stamps.map((x, i) => (
            <li key={x.id} className="w-16 shrink-0">
              <StampArt id={x.id} at={x.at} className={i % 2 ? 'rotate-2' : '-rotate-2'} />
              <span className="sr-only">{stamp(x.id).name} stamp</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

// ---- the passport
export function Passport() {
  const s = useStore(),
    p = s.progress,
    ideas = useIdeas(),
    open = p.stamps.filter((x) => !x.at && x.n > 0).sort((a, b) => b.n / b.goal - a.n / a.goal),
    n = open.find((x) => ideas(x.id, 1).length) ?? open[0],
    tips = n ? ideas(n.id, 2) : [],
    areas = new Set(p.finds.map((f) => f.area).filter((a) => a !== 'Bengaluru')).size,
    you = s.person('you')
  if (!s.joined)
    return (
      <div className="px-5 pt-1 pb-16 text-center">
        <Top name="Food Passport" />
        <StampArt id="basavanagudi" at={Date.now()} named className="mx-auto mt-6 w-40 -rotate-3" />
        <h1 className="display mt-7 text-[34px]">Every meal leaves a mark</h1>
        <p className="mx-auto mt-2 mb-6 max-w-80 text-muted-foreground">
          Join, tell people where you've eaten, and collect a stamp for every neighbourhood and kind of food.
        </p>
        <Button onClick={() => s.setSheet({ kind: 'join' })}>Join</Button>
      </div>
    )
  return (
    <div className="px-5 pt-1 pb-16">
      <Top name="Food Passport" />
      {s.show && <Sample />}
      <header className="relative overflow-hidden rounded-[28px] bg-secondary p-5 pb-5 text-secondary-foreground [--focus-ring:var(--secondary-foreground)]">
        <svg
          viewBox="0 0 200 200"
          aria-hidden
          className="absolute -right-10 -bottom-16 size-64 opacity-18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="100" cy="100" r="96" />
          <circle cx="100" cy="100" r="88" strokeDasharray="3 7" />
          <circle cx="100" cy="100" r="62" />
        </svg>
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="display text-[38px]">
              Food
              <br />
              Passport
            </h1>
            <p className="mt-3 text-lg font-semibold">{you.name}</p>
            <button
              type="button"
              onClick={() => s.setSheet({ kind: 'progress' })}
              className="press -ml-1 mt-0.5 inline-flex h-10 items-center gap-2 rounded-ctl pr-2 pl-1 font-medium whitespace-nowrap hover:bg-secondary-hover"
            >
              <Art name={`level-${p.level}`} className="h-7 w-9" />
              {p.name}
              <CaretRightIcon size={15} aria-hidden />
            </button>
          </div>
          <Character
            big
            look={lookOf(you)}
            className="-mt-3 -mr-4 -ml-14 w-34 shrink-0 max-[359px]:mt-9 max-[359px]:w-26"
          />
        </div>
        <dl className="relative mt-4 grid grid-cols-3 border-t border-secondary-foreground/30 pt-3.5">
          {(
            [
              [p.finds.length, p.finds.length === 1 ? 'place found' : 'places found'],
              [areas, areas === 1 ? 'area' : 'areas'],
              [p.got, p.got === 1 ? 'stamp' : 'stamps'],
            ] as const
          ).map(([v, t]) => (
            <div key={t} className="flex flex-col-reverse">
              <dt className="text-[14px] leading-tight">{t}</dt>
              <dd className="m-0 display text-[28px] tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </header>
      {!p.finds.length ? (
        <section className="mt-5 rounded-tile card p-5">
          <h2 className="title text-xl">Start with somewhere you already love</h2>
          <p className="mt-1 mb-4 text-muted-foreground">
            Recommend a place you've eaten at, or say how a visit went. Your first stamp lands straight away.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => s.openComposer({ kind: 'rec' })}>Add a place</Button>
            {!LIVE && (
              <Button look="ghost" onClick={() => s.setShow('seasoned')}>
                See a full one
              </Button>
            )}
          </div>
        </section>
      ) : (
        n && (
          <section className="mt-9" aria-labelledby="next">
            <h2 id="next" className="display text-[26px]">
              {n.goal - n.n === 1 ? 'One away' : 'Coming up'}
            </h2>
            <button
              type="button"
              onClick={() => s.setSheet({ kind: 'stamp', id: n.id })}
              className="press mt-3 flex w-full items-center gap-4 text-left"
            >
              <StampArt id={n.id} className="w-19" />
              <span className="min-w-0">
                <span className="title block text-xl">{stamp(n.id).name}</span>
                <span className="block">
                  {stamp(n.id).page === 'mile'
                    ? stamp(n.id).line
                    : n.goal - n.n === 1
                      ? `One more place ${stamp(n.id).area ? 'here' : 'like this'} and it's yours`
                      : stamp(n.id).line}
                </span>
              </span>
            </button>
            {tips.length > 0 && (
              <ul className="mt-3 rounded-tile card px-3 py-1.5">
                {tips.map((x) => (
                  <li key={x.id}>
                    <Idea p={x} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      )}
      {p.started && <Challenges />}
      {(Object.keys(PAGES) as (keyof typeof PAGES)[]).map((k) => {
        const on = p.stamps
            .filter((x) => STAMPS[x.id].page === k)
            .sort((a, b) => Number(!!b.at) - Number(!!a.at) || b.n / b.goal - a.n / a.goal),
          got = on.filter((x) => x.at).length
        return (
          <section key={k} aria-labelledby={'page-' + k} className="mt-11">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id={'page-' + k} className="display text-[26px]">
                {PAGES[k][0]}
              </h2>
              <span className="meta tabular-nums">
                {got} of {on.length}
              </span>
            </div>
            <p className="mt-1.5 text-muted-foreground">{PAGES[k][1]}</p>
            <ul className="mt-5 grid grid-cols-3 gap-x-2 gap-y-6 @xl:grid-cols-4">
              {on.map((x, i) => (
                <li key={x.id}>
                  <StampButton x={x} i={i} />
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      <p className="meta mt-11">
        Visits are what people tell us. We don't check that anyone was there. Deleting a post takes back what it counted
        towards.
      </p>
    </div>
  )
}

/** On a place you haven't been to: only when it's the last one a stamp needs. */
export function LastOne({ p }: { p: Place }) {
  const s = useStore()
  if (!s.joined || s.progress.finds.some((f) => f.place === p.id)) return null
  const x = s.progress.stamps.find(
    (y) =>
      !y.at &&
      y.goal > 1 &&
      y.goal - y.n === 1 &&
      stamp(y.id).page !== 'mile' &&
      fills(y.id, { area: String(p.area), cats: p.cats }),
  )
  if (!x) return null
  return (
    <button
      type="button"
      onClick={() => s.setSheet({ kind: 'stamp', id: x.id })}
      className="press mt-3 flex w-full items-center gap-3 rounded-tile card py-2 pr-4 pl-3 text-left"
    >
      <StampArt id={x.id} className="w-9" />
      <span className="flex-1 text-[15px]">
        Eat here and your <strong className="font-semibold">{stamp(x.id).name}</strong> stamp is complete
      </span>
      <CaretRightIcon size={17} aria-hidden className="text-muted-foreground" />
    </button>
  )
}

// ---- Activity
const winLook = (w: Win): { art: ReactNode; title: string; line: string } => {
  if (w.kind === 'level')
    return {
      art: <Art name={`level-${w.level}`} />,
      title: `You're a ${LEVELS[w.level - 1].name} now`,
      line: LEVELS[w.level - 1].line,
    }
  return {
    art: <StampArt id={w.stamp} at={w.at} className="mx-auto w-9.5 -rotate-3" />,
    title: `${stamp(w.stamp).name} stamp`,
    line: stamp(w.stamp).won ?? stamp(w.stamp).line,
  }
}
export function WinRow({ w, isNew, onOpen }: { w: Win; isNew: boolean; onOpen: () => void }) {
  const { art, title, line } = winLook(w)
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center gap-3.5 rounded-tile p-3 text-left hover:bg-accent"
    >
      <span className="size-11 shrink-0">{art}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block text-[15px] text-muted-foreground">{line}</span>
        <span className="meta">{when(w.at)}</span>
      </span>
      {isNew && (
        <span className="size-2.5 shrink-0 rounded-full bg-primary ring-[1.75px] ring-foreground">
          <span className="sr-only">New</span>
        </span>
      )}
    </button>
  )
}
