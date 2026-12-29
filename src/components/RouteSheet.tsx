import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { animate, motion, type MotionValue } from 'motion/react'
import { ArrowLeftIcon, XIcon } from '@phosphor-icons/react'
import { cn } from '../lib/cn'
import { buzz, calm } from '../lib/feel'
import { go } from '../lib/store'
import { Pane } from './ui'

export const TOP = 46
export const halfOf = (vh: number) => Math.round(vh * 0.44)
export type Snap = 'half' | 'full'
/** Lets a page ask its own sheet to step down, so the map shows what was just chosen. */
export const peek = () => window.dispatchEvent(new Event('tindi-peek'))

/** Every page lives in this one sheet over the map. On a phone you drag it between half and full, or down to close.
    On a big screen the same sheet is a floating panel on the left. */
export function RouteSheet({ id, label, open, prefer, wide, vh, y, depth, onSnap, onGone, children }: {
  id: string; label: string; open: boolean; prefer: Snap; wide: boolean; vh: number; y: MotionValue<number>; depth: number; onSnap: (s: Snap) => void; onGone: () => void; children: ReactNode
}) {
  const root = useRef<HTMLDivElement>(null), scroll = useRef<HTMLDivElement>(null), run = useRef<{ stop: () => void } | null>(null), [snap, setSnapState] = useState<Snap>(prefer), at = useRef<Snap>(prefer), from = useRef<HTMLElement | null>(null)
  const setSnap = useCallback((s: Snap) => { at.current = s; setSnapState(s); onSnap(s) }, [onSnap])
  const to = useCallback((px: number, velocity = 0, done?: () => void) => {
    run.current?.stop()
    if (calm()) { y.set(px); return done?.() }
    run.current = animate(y, px, { type: 'spring', stiffness: 330, damping: 32, mass: 0.9, velocity, onComplete: done })
  }, [y])
  const settle = useCallback((s: Snap, velocity = 0) => { setSnap(s); to(s === 'full' ? TOP : halfOf(vh), velocity) }, [setSnap, to, vh])
  const gone = useRef(onGone); gone.current = onGone

  useEffect(() => { if (open) { if (!root.current?.contains(document.activeElement)) from.current = document.activeElement as HTMLElement; root.current?.focus({ preventScroll: true }) } }, [open, id])
  useEffect(() => { if (wide) { if (!open) { const t = setTimeout(() => gone.current(), 200); return () => clearTimeout(t) } return } if (open) settle(prefer); else to(vh + 20, 0, () => { (from.current?.isConnected && from.current !== document.body ? from.current : document.querySelector<HTMLElement>('.map'))?.focus({ preventScroll: true }); gone.current() }) }, [open, id, prefer, wide, vh])
  useEffect(() => { const f = () => { scroll.current?.scrollTo(0, 0); if (!wide) settle('half') }; addEventListener('tindi-peek', f); return () => removeEventListener('tindi-peek', f) }, [settle, wide])
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape' && open && !document.querySelector('[data-sheet],[role=menu]')) go('home') }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [open])

  // the finger owns the sheet at half height; at full height it only takes over when the page is already scrolled to the top
  useEffect(() => {
    const el = root.current; if (!el || wide) return
    let s: { x: number; y: number; from: number; mode: '' | 'drag' | 'none'; h: [number, number][] } | null = null
    const start = (x: number, py: number) => { run.current?.stop(); s = { x, y: py, from: y.get(), mode: '', h: [] } }
    const move = (x: number, py: number, grab: boolean, stop: () => void) => {
      if (!s) return; const dx = x - s.x, dy = py - s.y
      if (!s.mode) { if (Math.abs(dx) + Math.abs(dy) < 3) return; s.mode = Math.abs(dx) > Math.abs(dy) ? 'none' : grab || at.current === 'half' || ((scroll.current?.scrollTop ?? 0) <= 0 && dy > 0) ? 'drag' : 'none' }
      if (s.mode !== 'drag') return
      stop(); const n = s.from + dy; y.set(n < TOP ? TOP - (TOP - n) * 0.22 : n); s.h = [...s.h.slice(-4), [performance.now(), py]]
    }
    const end = () => {
      if (!s) return; const { mode, h } = s; s = null; if (mode !== 'drag') return settle(at.current)
      const a = h[0], z = h[h.length - 1], v = a && z[0] - a[0] > 5 ? ((z[1] - a[1]) / (z[0] - a[0])) * 1000 : 0, land = y.get() + v * 0.16, half = halfOf(vh)
      buzz(5)
      if (land > half + (vh - half) * 0.4) return go('home')
      settle(land < (TOP + half) / 2 ? 'full' : 'half', v)
    }
    const handle = (t: EventTarget | null) => !!(t as Element | null)?.closest?.('[data-grab]')
    let grab = false
    const ts = (e: TouchEvent) => { if (e.touches.length === 1) { grab = handle(e.target); start(e.touches[0].clientX, e.touches[0].clientY) } }
    const tm = (e: TouchEvent) => move(e.touches[0].clientX, e.touches[0].clientY, grab, () => e.cancelable && e.preventDefault())
    const mm = (e: MouseEvent) => move(e.clientX, e.clientY, true, () => e.preventDefault()), mu = () => { removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); end() }
    const md = (e: MouseEvent) => { if (handle(e.target)) { start(e.clientX, e.clientY); addEventListener('mousemove', mm); addEventListener('mouseup', mu) } }
    const wh = (e: WheelEvent) => { if (at.current === 'half' && e.deltaY > 0) { e.preventDefault(); settle('full') } }
    el.addEventListener('touchstart', ts, { passive: true }); el.addEventListener('touchmove', tm, { passive: false }); el.addEventListener('touchend', end); el.addEventListener('touchcancel', end); el.addEventListener('mousedown', md); el.addEventListener('wheel', wh, { passive: false })
    return () => { el.removeEventListener('touchstart', ts); el.removeEventListener('touchmove', tm); el.removeEventListener('touchend', end); el.removeEventListener('touchcancel', end); el.removeEventListener('mousedown', md); el.removeEventListener('wheel', wh); mu() }
  }, [wide, vh, settle, y])

  const round = 'press pointer-events-auto grid place-items-center rounded-full glass-float text-ink'
  const buttons = <div className={cn('pointer-events-none z-50 flex items-center justify-center gap-3', wide ? 'absolute inset-x-0 bottom-4' : 'fixed inset-x-0 bottom-[max(18px,env(safe-area-inset-bottom))]')}>
    {depth > 1 && <button type="button" aria-label="Back" onClick={() => history.back()} className={cn(round, 'pop size-12')}><ArrowLeftIcon size={21} aria-hidden /></button>}
    <button type="button" aria-label="Close" onClick={() => go('home')} className={cn(round, 'pop size-15')}><XIcon size={25} aria-hidden /></button>{depth > 1 && <span className="w-12" />}</div>
  const page = <div ref={scroll} id="scroller" className={cn('@container relative h-full overflow-y-auto overscroll-contain', !wide && snap === 'half' && 'touch-pan-x overflow-hidden')}>{children}</div>
  const shared = { ref: root, id: 'main', role: 'dialog', 'aria-label': label, tabIndex: -1, onFocus: (e: React.FocusEvent) => { if (open && !wide && at.current === 'half' && e.target !== root.current && e.target.getBoundingClientRect().bottom > innerHeight - 90) settle('full') } } as const
  if (wide) return (
    <motion.div {...shared} initial={{ x: -500 }} animate={{ x: open ? 0 : -500 }} transition={{ type: 'spring', stiffness: 330, damping: 33 }} className="absolute inset-y-4 left-4 z-40 w-108 overflow-hidden rounded-[32px] text-ink shadow-float outline-none"><Pane />{page}{open && buttons}</motion.div>
  )
  return (
    <>
      <motion.div {...shared} style={{ y, height: vh - TOP }} className="absolute inset-x-0 top-0 z-40 mx-auto max-w-150 overflow-hidden rounded-t-[32px] text-ink shadow-[0_-6px_30px_rgb(24_22_31/0.16)] outline-none">
        <Pane lip={snap === 'full' ? 96 : 68} />
        <div data-grab className="absolute inset-x-0 top-0 z-30 flex h-8 cursor-grab justify-center pt-2.5 active:cursor-grabbing"><span aria-hidden className="h-1.5 w-11 rounded-full bg-[light-dark(rgb(0_0_0/0.18),rgb(255_255_255/0.28))]" /></div>
        {page}
      </motion.div>
      {open && buttons}
    </>
  )
}
