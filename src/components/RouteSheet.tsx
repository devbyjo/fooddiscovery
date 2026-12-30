import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { animate, motion, type MotionValue } from 'motion/react'
import { ArrowLeftIcon, XIcon } from '@phosphor-icons/react'
import { cn } from '../lib/cn'
import { buzz, calm } from '../lib/feel'
import { go } from '../lib/store'
import { SlotContext, type Slots } from './Slots'
import { Pane } from './ui'

export const TOP = 46
/** On a big screen: the rail of tabs, then the panel next to it. */
export const RAIL = 116,
  PANEL = 452
export const halfOf = (vh: number) => Math.round(vh * 0.44)
export type Snap = 'half' | 'full'
/** Lets a page ask its own sheet to step down, so the map shows what was just chosen. */
export const peek = () => window.dispatchEvent(new Event('tindi-peek'))

/** Every page lives in this one sheet over the map. On a phone you drag it between half and full, or down to close.
    On a big screen the same sheet is a floating panel on the left.
    Tabs keep the tab bar underneath. Everything else has a way back on top and its main action at the bottom. */
export function RouteSheet({
  id,
  label,
  open,
  tab,
  prefer,
  wide,
  vh,
  y,
  depth,
  onSnap,
  onGone,
  children,
}: {
  id: string
  tab: boolean
  label: string
  open: boolean
  prefer: Snap
  wide: boolean
  vh: number
  y: MotionValue<number>
  depth: number
  onSnap: (s: Snap) => void
  onGone: () => void
  children: ReactNode
}) {
  const root = useRef<HTMLDivElement>(null),
    scroll = useRef<HTMLDivElement>(null),
    run = useRef<{ stop: () => void } | null>(null),
    [snap, setSnapState] = useState<Snap>(prefer),
    at = useRef<Snap>(prefer),
    from = useRef<HTMLElement | null>(null)
  const setSnap = useCallback(
    (s: Snap) => {
      at.current = s
      setSnapState(s)
      onSnap(s)
    },
    [onSnap],
  )
  const to = useCallback(
    (px: number, velocity = 0, done?: () => void) => {
      run.current?.stop()
      if (calm()) {
        y.set(px)
        return done?.()
      }
      run.current = animate(y, px, {
        type: 'spring',
        stiffness: 330,
        damping: 32,
        mass: 0.9,
        velocity,
        onComplete: done,
      })
    },
    [y],
  )
  const settle = useCallback(
    (s: Snap, velocity = 0) => {
      setSnap(s)
      to(s === 'full' ? TOP : halfOf(vh), velocity)
    },
    [setSnap, to, vh],
  )
  const gone = useRef(onGone)
  gone.current = onGone

  useEffect(() => {
    if (open) {
      if (root.current?.contains(document.activeElement)) return
      from.current = document.activeElement as HTMLElement
      root.current?.focus({ preventScroll: true })
    }
  }, [open, id])
  useEffect(() => {
    if (wide) {
      if (!open) {
        const t = setTimeout(() => gone.current(), 200)
        return () => clearTimeout(t)
      }
      return
    }
    if (open) settle(prefer)
    else
      to(vh + 20, 0, () => {
        ;(from.current?.isConnected && from.current !== document.body
          ? from.current
          : document.querySelector<HTMLElement>('.map')
        )?.focus({ preventScroll: true })
        gone.current()
      })
  }, [open, id, prefer, wide, vh])
  useEffect(() => {
    const f = () => {
      scroll.current?.scrollTo(0, 0)
      if (!wide) settle('half')
    }
    addEventListener('tindi-peek', f)
    return () => removeEventListener('tindi-peek', f)
  }, [settle, wide])
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open && !document.querySelector('[data-sheet],[role=menu]')) go('home')
    }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [open])

  // the finger owns the sheet at half height; at full height it only takes over when the page is already scrolled to the top
  useEffect(() => {
    const el = root.current
    if (!el || wide) return
    let s: { x: number; y: number; from: number; mode: '' | 'drag' | 'none'; h: [number, number][] } | null = null
    const start = (x: number, py: number) => {
      run.current?.stop()
      s = { x, y: py, from: y.get(), mode: '', h: [] }
    }
    const move = (x: number, py: number, grab: boolean, stop: () => void) => {
      if (!s) return
      const dx = x - s.x,
        dy = py - s.y
      if (!s.mode) {
        if (Math.abs(dx) + Math.abs(dy) < 3) return
        s.mode =
          Math.abs(dx) > Math.abs(dy)
            ? 'none'
            : grab || at.current === 'half' || ((scroll.current?.scrollTop ?? 0) <= 0 && dy > 0)
              ? 'drag'
              : 'none'
      }
      if (s.mode !== 'drag') return
      stop()
      const n = s.from + dy
      y.set(n < TOP ? TOP - (TOP - n) * 0.22 : n)
      s.h = [...s.h.slice(-4), [performance.now(), py]]
    }
    const end = () => {
      if (!s) return
      const { mode, h } = s
      s = null
      if (mode !== 'drag') return settle(at.current)
      const a = h[0],
        z = h[h.length - 1],
        v = a && z[0] - a[0] > 5 ? ((z[1] - a[1]) / (z[0] - a[0])) * 1000 : 0,
        land = y.get() + v * 0.16,
        half = halfOf(vh)
      buzz(5)
      if (land > half + (vh - half) * 0.4) return go('home')
      settle(land < (TOP + half) / 2 ? 'full' : 'half', v)
    }
    const handle = (t: EventTarget | null) => !!(t as Element | null)?.closest?.('[data-grab]')
    let grab = false
    const ts = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        grab = handle(e.target)
        start(e.touches[0].clientX, e.touches[0].clientY)
      }
    }
    const tm = (e: TouchEvent) =>
      move(e.touches[0].clientX, e.touches[0].clientY, grab, () => e.cancelable && e.preventDefault())
    const mm = (e: MouseEvent) => move(e.clientX, e.clientY, true, () => e.preventDefault()),
      mu = () => {
        removeEventListener('mousemove', mm)
        removeEventListener('mouseup', mu)
        end()
      }
    const md = (e: MouseEvent) => {
      if (handle(e.target)) {
        start(e.clientX, e.clientY)
        addEventListener('mousemove', mm)
        addEventListener('mouseup', mu)
      }
    }
    const wh = (e: WheelEvent) => {
      if (at.current === 'half' && e.deltaY > 0) {
        e.preventDefault()
        settle('full')
      }
    }
    el.addEventListener('touchstart', ts, { passive: true })
    el.addEventListener('touchmove', tm, { passive: false })
    el.addEventListener('touchend', end)
    el.addEventListener('touchcancel', end)
    el.addEventListener('mousedown', md)
    el.addEventListener('wheel', wh, { passive: false })
    return () => {
      el.removeEventListener('touchstart', ts)
      el.removeEventListener('touchmove', tm)
      el.removeEventListener('touchend', end)
      el.removeEventListener('touchcancel', end)
      el.removeEventListener('mousedown', md)
      el.removeEventListener('wheel', wh)
      mu()
    }
  }, [wide, vh, settle, y])

  // the bar's name appears once the page's own title is out of sight
  const [past, setPast] = useState(false)
  useEffect(() => setPast(false), [id])
  const [bar, setBar] = useState<HTMLElement | null>(null),
    [foot, setFoot] = useState<HTMLElement | null>(null),
    [name, setName] = useState<HTMLElement | null>(null),
    slots = useMemo<Slots>(() => ({ bar, foot, name }), [bar, foot, name])
  const back = depth > 1,
    round = 'press grid size-11 shrink-0 place-items-center rounded-full hover:bg-accent'
  const top = (
    <div
      data-grab={wide ? undefined : ''}
      hidden={tab && wide}
      data-past={past || undefined}
      className={cn(
        'sheet-bar absolute inset-x-0 top-0 z-30',
        !wide && 'cursor-grab active:cursor-grabbing',
        tab ? 'h-8' : wide ? 'h-15 pt-2' : 'h-17 pt-4',
      )}
    >
      {!wide && (
        <span
          aria-hidden
          className="absolute top-2.5 left-1/2 h-1.5 w-11 -translate-x-1/2 rounded-full bg-foreground/25"
        />
      )}
      {!tab && (
        <div className="flex items-center gap-1 px-2.5">
          {back ? (
            <button type="button" aria-label="Back" onClick={() => history.back()} className={round}>
              <ArrowLeftIcon size={23} aria-hidden />
            </button>
          ) : (
            !wide && (
              <button
                type="button"
                aria-label="Close and go back to the map"
                onClick={() => go('home')}
                className={round}
              >
                <XIcon size={22} aria-hidden />
              </button>
            )
          )}
          <span
            ref={setName}
            aria-hidden
            className="title min-w-0 flex-1 truncate px-1 text-lg transition-opacity duration-150"
            style={{ opacity: past ? 1 : 0 }}
          />
          <span ref={setBar} className="flex shrink-0 items-center" />
          {wide && (
            <button
              type="button"
              aria-label="Close and go back to the map"
              onClick={() => go('home')}
              className={round}
            >
              <XIcon size={22} aria-hidden />
            </button>
          )}
        </div>
      )}
    </div>
  )
  const under = (
    <div
      ref={setFoot}
      data-off={!open || undefined}
      className={cn(
        'sheet-foot z-45 flex items-center gap-2.5 px-5 pt-8 empty:hidden',
        wide
          ? 'absolute inset-x-0 bottom-0 pb-5'
          : 'fixed inset-x-0 bottom-0 mx-auto max-w-150 pb-[max(16px,env(safe-area-inset-bottom))]',
      )}
    />
  )
  const page = (
    <SlotContext value={slots}>
      <div
        ref={scroll}
        id="scroller"
        onScroll={(e) => setPast(e.currentTarget.scrollTop > 64)}
        className={cn(
          '@container relative isolate h-full overflow-y-auto overscroll-contain',
          tab ? 'pt-7' : wide ? 'pt-14' : 'pt-15',
          !wide && snap === 'half' && 'touch-pan-x overflow-hidden',
        )}
      >
        {children}
      </div>
    </SlotContext>
  )
  const shared = {
    ref: root,
    id: 'main',
    role: 'dialog',
    'aria-label': label,
    tabIndex: -1,
    onFocus: (e: React.FocusEvent) => {
      if (
        open &&
        !wide &&
        at.current === 'half' &&
        e.target !== root.current &&
        e.target.getBoundingClientRect().bottom > innerHeight - 90
      )
        settle('full')
    },
  } as const
  if (wide)
    return (
      <motion.div
        {...shared}
        initial={{ x: -PANEL - RAIL }}
        animate={{ x: open ? 0 : -PANEL - RAIL }}
        transition={{ type: 'spring', stiffness: 330, damping: 33 }}
        style={{ left: RAIL, width: PANEL - 16 }}
        className="absolute inset-y-4 z-40 overflow-hidden rounded-[32px] text-foreground shadow-float outline-none"
      >
        <Pane lip={62} deep={88} by={150} />
        {page}
        {top}
        {under}
      </motion.div>
    )
  return (
    <>
      <motion.div
        {...shared}
        style={{ y, height: vh - TOP }}
        className="absolute inset-x-0 top-0 z-40 mx-auto max-w-150 overflow-hidden rounded-t-[32px] text-foreground shadow-[0_-6px_30px_var(--shade-2)] outline-none"
      >
        <Pane solid={snap === 'full'} />
        {page}
        {top}
      </motion.div>
      {under}
    </>
  )
}
