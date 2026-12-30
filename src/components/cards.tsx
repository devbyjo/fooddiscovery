import { useState, type ReactNode } from 'react'
import { BookmarkSimpleIcon, CaretRightIcon, XIcon } from '@phosphor-icons/react'
import { AnimatePresence, motion, useMotionValue, useTransform } from 'motion/react'
import { cn } from '../lib/cn'
import { PRICE, type Ask, type Cat, type Place } from '../lib/data'
import { buzz, calm, grab } from '../lib/feel'
import { km, pin, type XY } from '../lib/geo'
import { because, match } from '../lib/taste'
import { go, plural, useStore } from '../lib/store'
import { Dish, Plate, TINT } from './Art'
import { Picture, strength } from './posts'
import { Avatar, Button } from './ui'

/** The most useful thing anyone has said about a place, and who said it. */
export function useWord() {
  const s = useStore()
  return (id: string) => {
    const r = s.recs.filter((x) => x.place === id).sort((a, b) => strength(b) - strength(a))[0]
    return r && { r, who: s.person(r.by) }
  }
}
/** Roughly how far, in the way people say it. */
export const away = (a: XY, b: XY) => {
  const d = km(a, b)
  return d < 0.12
    ? 'Next door'
    : d < 1.7
      ? `${Math.max(2, Math.round(d * 1.3 * 12))} min walk`
      : `${d < 10 ? d.toFixed(1) : Math.round(d)} km`
}

/** One tap to keep a place. The same bookmark everywhere. */
export function Keep({
  p,
  via,
  over,
  className,
}: {
  p: Place
  via?: string
  /** On a picture: a glass button instead of a bare icon. */ over?: boolean
  className?: string
}) {
  const s = useStore(),
    on = s.isSaved('place', p.id)
  return (
    <button
      type="button"
      aria-label={(on ? 'Remove from saved: ' : 'Save ') + p.name}
      aria-pressed={on}
      onClick={() => {
        buzz(on ? 6 : [10, 40, 14])
        s.save('place', p.id, via)
      }}
      className={cn(
        'press grid size-11 place-items-center rounded-full',
        on && !over ? 'text-brand' : 'text-foreground',
        className,
      )}
    >
      <span
        key={String(on)}
        className={cn(
          on && 'drop',
          over && 'grid size-9.5 place-items-center rounded-full',
          over && (on ? 'solid solid-primary' : 'glass-float'),
        )}
      >
        <BookmarkSimpleIcon size={over ? 20 : 23} weight={on ? 'fill' : 'bold'} aria-hidden />
      </span>
    </button>
  )
}

/** A place on the strip over the map: what it is, and one person's reason to go. */
export function DeckPlace({ p, from }: { p: Place; from?: XY }) {
  const word = useWord()(p.id),
    at = pin(p)
  return (
    <div className="relative h-full overflow-hidden rounded-[26px] glass-pane">
      <a href={'#place-' + p.id} draggable={false} className="press flex h-full focus-visible:-outline-offset-3">
        <span
          className="grid w-25 shrink-0 place-items-center p-1.5"
          style={{ background: `color-mix(in srgb, ${TINT[p.dish]} 78%, transparent)` }}
        >
          <Dish kind={p.dish} />
        </span>
        <span className="flex flex-1 flex-col p-3 pb-2.5">
          <span className="title block truncate pr-9 text-[19px]">{p.name}</span>
          <span className="meta block truncate pr-8 text-[14px]">
            {[from && at ? away(from, at) : p.area, p.price && PRICE[p.price]].filter(Boolean).join(' · ')}
          </span>
          {word ? (
            <span className="mt-auto flex items-start gap-2">
              <Avatar who={word.who} size={26} />
              <span className="line-clamp-2 text-[14px] leading-[1.28]">{word.r.text}</span>
            </span>
          ) : (
            <span className="mt-auto line-clamp-2 text-[14px] leading-[1.28] text-muted-foreground">
              Nobody has written about it yet. Been here?
            </span>
          )}
        </span>
      </a>
      <Keep p={p} via={word?.r.id} className="absolute top-0.5 right-0.5" />
    </div>
  )
}
/** Someone nearby who is stuck. */
export function DeckAsk({ a }: { a: Ask }) {
  const s = useStore(),
    n = new Set(s.recs.filter((r) => r.askId === a.id).map((r) => r.place)).size,
    who = s.person(a.by)
  return (
    <a
      href={'#ask-' + a.id}
      draggable={false}
      className="press flex h-full flex-col rounded-[26px] field-peach p-3.5 pb-3 shadow-float"
    >
      <span className="flex items-center gap-2 text-[14px] font-semibold">
        <Avatar who={who} size={26} />
        {who.name.split(' ')[0]} is asking
      </span>
      <span className="title mt-2 line-clamp-2 text-[18px]">{a.title}</span>
      <span className="mt-auto flex items-center gap-1 text-[14px] font-semibold">
        {n ? `See ${plural(n, 'answer')}` : 'Can you help?'}
        <CaretRightIcon size={14} aria-hidden />
      </span>
    </a>
  )
}

/** A row you can push sideways, with a name and a way to see all of it. */
export function Shelf({
  title,
  note,
  more,
  children,
  className,
}: {
  title: string
  note?: string
  more?: [label: string, run: () => void]
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('mt-11', className)} aria-label={title}>
      <div className="flex items-end justify-between gap-3">
        <h2 className="display text-[26px]">{title}</h2>
        {more && (
          <Button look="ghost" small className="-mr-2 -mb-1.5 text-interactive" onClick={more[1]}>
            {more[0]}
          </Button>
        )}
      </div>
      {note && <p className="mt-1 text-muted-foreground">{note}</p>}
      <ul
        onPointerDown={grab}
        onDragStart={(e) => e.preventDefault()}
        className="no-bar -mx-5 mt-4 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-1"
      >
        {children}
      </ul>
    </section>
  )
}
/** A place on a shelf. */
export function Tile({ p, line, className }: { p: Place; line?: ReactNode; className?: string }) {
  return (
    <li className={cn('relative w-38 shrink-0 snap-start', className)}>
      <a href={'#place-' + p.id} className="group press block">
        <Picture place={p} className="aspect-square" />
        <span className="title mt-2.5 line-clamp-2 text-[17px] group-hover:underline">{p.name}</span>
        <span className="meta mt-0.5 line-clamp-2 text-[14px]">{line ?? p.area}</span>
      </a>
      <Keep p={p} over className="absolute top-1 right-1" />
    </li>
  )
}
/** What stands closest to a place, so there is always a next stop. */
export function Around({ p, title = 'While you’re there' }: { p: Place; title?: string }) {
  const s = useStore(),
    at = pin(p)
  if (!at) return null
  const near = s.places
    .filter((x) => x.id !== p.id && pin(x))
    .map((x) => ({ x, d: km(at, pin(x)!) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 7)
  return (
    <Shelf title={title} note={near[0].d < 1.7 ? `Close to ${p.name}` : `The nearest places to ${p.name}`}>
      {near.map(({ x }) => (
        <Tile
          key={x.id}
          p={x}
          line={
            <>
              {away(at, pin(x)!)}
              <br />
              {x.cuisine}
            </>
          }
        />
      ))}
    </Shelf>
  )
}
/** Same idea, other side of town. */
export function Like({ p }: { p: Place }) {
  const s = useStore(),
    got = s.places
      .filter((x) => x.id !== p.id && (x.dish === p.dish || (p.cats[0] && x.cats[0] === p.cats[0])))
      .map((x) => ({
        x,
        n:
          (x.dish === p.dish ? 3 : 0) +
          s.recs.filter((r) => r.place === x.id).length +
          x.good.filter((g) => p.good.includes(g)).length -
          (x.area === p.area ? 2 : 0),
      }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 7)
  return got.length < 2 ? null : (
    <Shelf title={`If you like ${p.name}`}>
      {got.map(({ x }) => (
        <Tile key={x.id} p={x} />
      ))}
    </Shelf>
  )
}

// ---- the stack: one place at a time, keep it or let it go
const NOW: [until: number, title: string, cats: Cat[]][] = [
  [4, 'Late cravings?', ['dessert', 'street', 'pubs']],
  [11, 'What’s for breakfast?', ['breakfast', 'south', 'bakery', 'coffee']],
  [15, 'What’s for lunch?', ['meals', 'south', 'western']],
  [18, 'Chai and something?', ['cafes', 'coffee', 'bakery', 'street']],
  [22, 'What’s for dinner?', ['western', 'pubs', 'meals', 'street']],
  [25, 'Late cravings?', ['dessert', 'street', 'pubs']],
]
export const hour = () => NOW.find(([h]) => new Date().getHours() < h)!
const passed = new Set<string>() // only for this visit

function Card({ p, top, depth, onThrow }: { p: Place; top: boolean; depth: number; onThrow: (way: 1 | -1) => void }) {
  const s = useStore(),
    word = useWord()(p.id),
    x = useMotionValue(0),
    rotate = useTransform(x, [-260, 260], [-14, 14]),
    yes = useTransform(x, [30, 110], [0, 1]),
    no = useTransform(x, [-110, -30], [1, 0])
  const m = s.joined && s.me.eats ? match(p, s.me.eats, s.me.areas) : undefined,
    why = m && m.score > 2.5 ? because(m.why.slice(0, 1)) : ''
  return (
    <motion.article
      aria-hidden={!top}
      inert={!top}
      custom={0}
      style={{ x, rotate, background: TINT[p.dish], zIndex: 3 - depth, transformOrigin: '50% 100%' }}
      className="absolute inset-0 touch-pan-y overflow-hidden rounded-[30px] text-on-field select-none"
      drag={top ? 'x' : false}
      dragSnapToOrigin
      dragElastic={0.9}
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={(_, i) => {
        const go = i.offset.x + i.velocity.x * 0.2
        if (Math.abs(go) > 120) onThrow(go > 0 ? 1 : -1)
      }}
      initial={{ scale: 0.86, y: 34, opacity: 0 }}
      animate={{ scale: 1 - depth * 0.055, y: depth * 13, opacity: 1 }}
      exit="out"
      variants={{
        out: (way: number) => ({
          x: way * 520,
          opacity: calm() ? 0 : 1,
          transition: { duration: calm() ? 0 : 0.32, ease: [0.3, 0, 0.7, 1] },
        }),
      }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
    >
      <a
        href={'#place-' + p.id}
        draggable={false}
        onClick={(e) => {
          if (Math.abs(x.get()) > 6) e.preventDefault()
        }}
        className="absolute inset-0 focus-visible:-outline-offset-4"
      >
        <span className="absolute inset-x-5 top-4.5 flex h-7 items-center gap-2 text-[15px] font-semibold">
          {why ? (
            <>
              <Avatar who={s.person('you')} size={26} />
              {why}
            </>
          ) : (
            p.area
          )}
        </span>
        <span className="absolute inset-x-1 top-11 bottom-[24%]">
          <Dish kind={p.dish} />
        </span>
        <span
          className={cn(
            'absolute inset-x-2.5 bottom-2.5 flex flex-col rounded-[22px] p-4 pt-3.5 text-foreground',
            top ? 'glass-frost' : 'opacity-0',
          )}
        >
          <span className="display text-[29px] leading-[0.96] text-balance">{p.name}</span>
          <span className="mt-1.5 text-[15px] text-muted-foreground">
            {[p.cuisine, p.area, p.price && PRICE[p.price]].filter(Boolean).join(' · ')}
          </span>
          {word && (
            <span className="mt-2.5 flex items-start gap-2.5">
              <Avatar who={word.who} size={32} />
              <span className="voice line-clamp-2 text-[16px] leading-snug">{word.r.text}</span>
            </span>
          )}
        </span>
      </a>
      <motion.span
        aria-hidden
        style={{ opacity: yes }}
        className="strip pointer-events-none absolute top-16 left-5 -rotate-12 text-[34px]"
      >
        Save it
      </motion.span>
      <motion.span
        aria-hidden
        style={{ opacity: no }}
        className="shout pointer-events-none absolute top-16 right-5 rotate-12 rounded-[12px] bg-foreground px-3 pt-2.5 pb-1.5 text-[30px] text-background"
      >
        Not now
      </motion.span>
    </motion.article>
  )
}
export function Stack({ onDone }: { onDone: () => void }) {
  const s = useStore(),
    [, , cats] = hour()
  const [pool, setPool] = useState(() => deal()),
    [i, setI] = useState(0),
    [way, setWay] = useState(1),
    [kept, setKept] = useState(0)
  function deal() {
    const eats = s.me.eats ?? { likes: [], with: [] },
      all = s.places
        .filter(
          (p) =>
            pin(p) && !p.added && !passed.has(p.id) && !s.isSaved('place', p.id) && !s.beenTo(p.id).includes('you'),
        )
        .map((p) => ({
          p,
          n:
            (s.joined ? match(p, eats, s.me.areas).score : 0) +
            (p.cats.some((c) => cats.includes(c)) ? 2.5 : 0) +
            Math.min(2, s.recs.filter((r) => r.place === p.id).length) +
            (s.recs.some((r) => r.place === p.id && r.been) ? 2 : 0) +
            (eats.likes.includes(p.dish) ? 1 : 0),
        })),
      out: Place[] = []
    // never the same dish twice in a row
    while (out.length < 12 && all.length) {
      all.sort(
        (a, b) =>
          b.n -
          (b.p.dish === out[out.length - 1]?.dish ? 9 : 0) -
          (a.n - (a.p.dish === out[out.length - 1]?.dish ? 9 : 0)),
      )
      out.push(all.shift()!.p)
    }
    return out
  }
  const word = useWord(),
    p = pool[i],
    left = pool.slice(i, i + 3)
  const toss = (w: 1 | -1) => {
    if (!p) return
    if (w > 0 && !s.joined) return s.save('place', p.id) // asks them to join first
    setWay(w)
    buzz(w > 0 ? [10, 40, 14] : 6)
    passed.add(p.id)
    if (w > 0) {
      s.save('place', p.id, word(p.id)?.r.id)
      setKept(kept + 1)
    }
    setI(i + 1)
  }
  return (
    <section aria-label="Places to try, one at a time" className="mt-6">
      <div
        className="relative h-[clamp(330px,50dvh,430px)]"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') toss(1)
          else if (e.key === 'ArrowLeft') toss(-1)
        }}
      >
        <AnimatePresence custom={way} initial={false}>
          {[...left].reverse().map((q) => (
            <Card key={q.id} p={q} top={q === p} depth={left.indexOf(q)} onThrow={toss} />
          ))}
        </AnimatePresence>
        {!p && (
          <div className="absolute inset-0 grid place-content-center justify-items-center rounded-[30px] card p-6 text-center">
            <Plate className="w-36" />
            <p className="display mt-4 text-[26px]">
              {kept ? `${plural(kept, 'place')} to try` : 'That’s the whole stack'}
            </p>
            <p className="mt-1.5 text-muted-foreground">
              {kept ? 'They’re waiting in Saved.' : 'Nothing grabbed you? Have a look around town.'}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {kept > 0 && <Button onClick={() => go('saved')}>See them</Button>}
              <Button
                look="outline"
                onClick={() => {
                  passed.clear()
                  setKept(0)
                  setI(0)
                  setPool(deal())
                  if (!kept) onDone()
                }}
              >
                Deal again
              </Button>
            </div>
          </div>
        )}
      </div>
      {p && (
        <div className="mt-9 flex items-center justify-center gap-4">
          <button
            type="button"
            aria-label={`Not now: ${p.name}`}
            onClick={() => toss(-1)}
            className="press grid size-14 place-items-center rounded-full card shadow-float"
          >
            <XIcon size={26} aria-hidden />
          </button>
          <span aria-hidden className="w-24 text-center text-[14px] leading-tight text-muted-foreground">
            Swipe, or tap to look inside
          </span>
          <button
            type="button"
            aria-label={`Save ${p.name}`}
            onClick={() => toss(1)}
            className="press solid solid-primary grid size-14 place-items-center rounded-full"
          >
            <BookmarkSimpleIcon size={26} weight="fill" aria-hidden />
          </button>
        </div>
      )}
      <p role="status" className="sr-only">
        {p ? p.name : 'No more places in the stack'}
      </p>
    </section>
  )
}
