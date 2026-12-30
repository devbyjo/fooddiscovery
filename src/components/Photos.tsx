import { useEffect, useRef, useState } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  CaretRightIcon,
  ImagesIcon,
  XIcon,
} from '@phosphor-icons/react'
import { cn } from '../lib/cn'
import type { Place, Shot } from '../lib/data'
import { calm } from '../lib/feel'
import { call, reason, SITE } from '../lib/live'
import { Plate } from './Art'
import { Button } from './ui'

/** Google's own page for a place. Works everywhere, with no key. */
export const onGoogle = (p: Place) =>
  'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${p.name} ${p.spot} Bengaluru`)
let asked: Promise<boolean> | undefined
const open = () =>
  (asked ??= SITE
    ? call<{ on: boolean }>('GET', 'google').then(
        (r) => r.on,
        () => {
          asked = undefined
          return false
        },
      )
    : Promise.resolve(false))

/** The way in to photos. Opens them here where Tindi can fetch them, and on Google Maps where it can't. */
export function Photos({ p }: { p: Place }) {
  const [on, setOn] = useState(false),
    [up, setUp] = useState(false)
  useEffect(() => {
    let here = true
    void open().then((x) => here && setOn(x))
    return () => {
      here = false
    }
  }, [])
  const look =
      'press mt-4 flex h-14 w-full items-center gap-3 rounded-[20px] card px-4 text-left font-semibold hover:bg-accent',
    inside = (
      <>
        <ImagesIcon size={23} aria-hidden />
        <span className="flex-1">
          See photos{' '}
          <span className="font-normal text-muted-foreground">
            {on ? 'from' : 'on'} <span translate="no">Google Maps</span>
          </span>
        </span>
      </>
    )
  return (
    <>
      {on ? (
        <button type="button" onClick={() => setUp(true)} className={look}>
          {inside}
          <CaretRightIcon size={18} aria-hidden className="text-muted-foreground" />
        </button>
      ) : (
        <a href={onGoogle(p)} target="_blank" rel="noreferrer" className={look}>
          {inside}
          <ArrowUpRightIcon size={18} aria-hidden className="text-muted-foreground" />
        </a>
      )}
      {up && <Gallery p={p} close={() => setUp(false)} />}
    </>
  )
}

/** Fills the screen on purpose: Google's photos may not be shown beside a map that isn't theirs. Each one is fetched when it's reached, because each one costs. */
function Gallery({ p, close }: { p: Place; close: () => void }) {
  const [got, setGot] = useState<Record<number, Shot | string>>({}),
    [at, setAt] = useState(0),
    row = useRef<HTMLUListElement>(null),
    going = useRef(new Set<number>())
  const total = Object.values(got).reduce<number>((n, x) => (typeof x === 'string' ? n : Math.max(n, x.total)), 1)
  const fetchOne = (n: number) => {
    if (going.current.has(n)) return
    going.current.add(n)
    setGot(({ [n]: _, ...rest }) => rest)
    call<Shot>('GET', `google/${p.id}/${n}`).then(
      (s) => setGot((g) => ({ ...g, [n]: s })),
      (e) => {
        going.current.delete(n)
        setGot((g) => ({ ...g, [n]: reason(e) }))
      },
    )
  }
  useEffect(() => {
    const t = setTimeout(() => fetchOne(at), at ? 220 : 0)
    return () => clearTimeout(t)
  }, [at])
  const to = (n: number) => {
    const li = row.current?.children[n] as HTMLElement | undefined
    if (li) row.current!.scrollTo({ left: li.offsetLeft, behavior: calm() ? 'instant' : 'smooth' })
  }
  const round = 'press grid size-12 place-items-center rounded-full bg-surface hover:bg-accent disabled:opacity-35'
  return (
    <Dialog.Root open onOpenChange={(o) => !o && close()}>
      <Dialog.Portal>
        <Dialog.Popup
          data-sheet
          data-shade="dark"
          className="fixed inset-0 z-60 flex flex-col bg-background text-foreground outline-none"
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') to(Math.min(total - 1, at + 1))
            else if (e.key === 'ArrowLeft') to(Math.max(0, at - 1))
          }}
        >
          <div className="flex items-center gap-3 px-4 pt-[max(10px,env(safe-area-inset-top))] pb-2.5">
            <div className="flex-1">
              <Dialog.Title className="title truncate text-xl">{p.name}</Dialog.Title>
              <p className="meta" translate="no">
                Google Maps
              </p>
            </div>
            <Dialog.Close aria-label="Close photos" className={round}>
              <XIcon size={22} aria-hidden />
            </Dialog.Close>
          </div>
          <ul
            ref={row}
            aria-label={`Photos of ${p.name}`}
            className="no-bar relative flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
            onScroll={(e) => {
              const el = e.currentTarget
              setAt(Math.max(0, Math.min(total - 1, Math.round(el.scrollLeft / el.clientWidth))))
            }}
          >
            {Array.from({ length: total }, (_, n) => {
              const x = got[n]
              return (
                <li key={n} inert={n !== at} className="flex h-full w-full shrink-0 snap-center flex-col">
                  {typeof x === 'string' ? (
                    <div role="status" className="m-auto max-w-80 p-6 text-center">
                      <Plate mood="lost" className="mx-auto w-34" />
                      <p className="mt-4 text-lg">{x}</p>
                      <div className="mt-5 flex flex-wrap justify-center gap-2">
                        {/again/.test(x) && <Button onClick={() => fetchOne(n)}>Try again</Button>}
                        <a
                          href={onGoogle(p)}
                          target="_blank"
                          rel="noreferrer"
                          className="press inline-flex h-12 items-center rounded-ctl px-5 font-semibold inset-ring inset-ring-border"
                        >
                          Open Google Maps
                        </a>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="relative min-h-0 flex-1 px-3">
                        {x ? (
                          <img
                            src={x.url}
                            alt={`${p.name}, photo ${n + 1}`}
                            width={x.w}
                            height={x.h}
                            referrerPolicy="no-referrer"
                            draggable={false}
                            onError={() => {
                              going.current.delete(n)
                              setGot((g) => ({ ...g, [n]: "The photo didn't load. Try again in a minute" }))
                            }}
                            className="size-full object-contain"
                          />
                        ) : (
                          <span
                            role="status"
                            aria-label="Loading the photo"
                            className="skeleton block size-full rounded-tile bg-muted"
                          />
                        )}
                      </div>
                      <div className="flex min-h-16 items-center gap-3 px-4 py-2.5">
                        {x && (
                          <>
                            {x.by[0]?.face && (
                              <img
                                src={x.by[0].face}
                                alt=""
                                referrerPolicy="no-referrer"
                                className="size-9 rounded-full"
                              />
                            )}
                            <p className="flex-1 text-[15px] leading-snug">
                              {x.by.length > 0 && (
                                <>
                                  Photo by{' '}
                                  {x.by.map((b, i) => (
                                    <span key={i}>
                                      {i > 0 && ', '}
                                      {b.url ? (
                                        <a
                                          href={b.url}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="font-semibold underline"
                                        >
                                          {b.name}
                                        </a>
                                      ) : (
                                        <b className="font-semibold">{b.name}</b>
                                      )}
                                    </span>
                                  ))}
                                  <br />
                                </>
                              )}
                              <span className="text-muted-foreground">
                                {x.page && (
                                  <a href={x.page} target="_blank" rel="noreferrer" className="underline">
                                    See it on <span translate="no">Google Maps</span>
                                  </a>
                                )}
                                {x.flag && (
                                  <>
                                    {x.page && ' or '}
                                    <a href={x.flag} target="_blank" rel="noreferrer" className="underline">
                                      report it
                                    </a>
                                  </>
                                )}
                              </span>
                            </p>
                          </>
                        )}
                      </div>
                    </>
                  )}
                </li>
              )
            })}
          </ul>
          <div className="flex items-center justify-center gap-5 pt-1 pb-[max(14px,env(safe-area-inset-bottom))]">
            <button
              type="button"
              aria-label="Photo before"
              disabled={at === 0}
              onClick={() => to(at - 1)}
              className={round}
            >
              <ArrowLeftIcon size={21} aria-hidden />
            </button>
            <span
              aria-live="polite"
              className={cn('min-w-16 text-center font-semibold tabular-nums', total < 2 && 'invisible')}
            >
              {at + 1} of {total}
            </span>
            <button
              type="button"
              aria-label="Next photo"
              disabled={at >= total - 1}
              onClick={() => to(at + 1)}
              className={round}
            >
              <ArrowRightIcon size={21} aria-hidden />
            </button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
