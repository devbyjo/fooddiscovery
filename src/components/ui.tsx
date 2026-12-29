import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { Toast } from '@base-ui/react/toast'
import { CameraIcon, CheckCircleIcon, EarIcon, XIcon } from '@phosphor-icons/react'
import { cn } from '../lib/cn'
import { Plate } from './Art'
import { Face, lookOf } from './Character'
import type { Person } from '../lib/data'
import { say, toasts, type Win } from '../lib/store'
import { Moment, Xp } from './progress'
import { motion } from 'motion/react'

const LOOK = {
  primary: 'gloss grape hover:brightness-106',
  ink: 'bg-on-sun text-white hover:opacity-85',
  quiet: 'bg-panel text-ink inset-ring inset-ring-line hover:bg-line',
  plain: 'text-ink hover:bg-panel',
  light: 'bg-white text-on-sun hover:bg-white/85',
}
export function Button({ look = 'primary', small, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { look?: keyof typeof LOOK; small?: boolean }) {
  return <button type="button" {...p} className={cn('inline-flex shrink-0 items-center justify-center gap-2 rounded-ctl font-semibold whitespace-nowrap press', small ? 'h-10 px-3.5 text-[15px]' : 'h-11 px-4.5 text-base', LOOK[look], 'aria-disabled:cursor-not-allowed aria-disabled:opacity-45', className)} />
}

/** Compact action under a post: icon, optional count, pressed state. */
export function Act({ on, label, children, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { on?: boolean; label: string }) {
  return <button type="button" aria-label={label} aria-pressed={on} {...p} className={cn('-mx-2 inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-ctl px-2 text-[15px] font-medium tabular-nums hover:bg-panel', on ? 'text-ink' : 'text-soft', className)}>{children}</button>
}

export function Chip({ on, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { on?: boolean }) {
  return <button type="button" aria-pressed={on} {...p} className={cn('inline-flex h-10 shrink-0 items-center gap-1.5 rounded-ctl px-3.5 text-[15px] font-medium whitespace-nowrap', 'press', on ? 'bg-ink text-bg' : 'bg-panel text-ink inset-ring inset-ring-line hover:bg-line', className)} />
}

export function Tabs<T extends string>({ value, onChange, items, label, className }: { value: T; onChange: (v: T) => void; items: [T, string, number?][]; label: string; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn('no-bar -mx-2 flex gap-1 overflow-x-auto px-2 py-1', className)}>
      {items.map(([k, t, n]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className={cn('press relative h-10 shrink-0 rounded-ctl px-3.5 font-semibold whitespace-nowrap focus-visible:-outline-offset-2', value === k ? 'text-ink' : 'text-soft hover:text-ink')}>
          {value === k && <motion.span layoutId={'tab-' + label} aria-hidden className="absolute inset-0 rounded-ctl bg-tint" transition={{ type: 'spring', stiffness: 480, damping: 34 }} />}<span className="relative">{t}{n !== undefined && <span className="ml-1.5 font-normal text-soft tabular-nums">{n}</span>}</span>
        </button>
      ))}
    </div>
  )
}

export function Avatar({ who, size = 40, className }: { who: Person; size?: number; className?: string }) {
  return <span aria-hidden className={cn('block shrink-0 rounded-full', className)} style={{ width: size, height: size }}><Face look={lookOf(who)} /></span>
}

/** First-hand or second-hand. The filled and outlined versions never look alike. */
export function Been({ been, className }: { been: boolean; className?: string }) {
  return been
    ? <span className={cn('inline-flex items-center gap-1 text-[15px] font-semibold text-leaf', className)}><CheckCircleIcon weight="fill" size={17} aria-hidden />Been there</span>
    : <span className={cn('inline-flex items-center gap-1 text-[15px] text-soft', className)}><EarIcon size={17} aria-hidden />Heard about it</span>
}

/** What a sheet is made of: glass along the top, solid below. */
export const Pane = ({ lip = 68 }: { lip?: number }) => <span aria-hidden style={{ '--lip': lip + '%' } as CSSProperties} className="pointer-events-none absolute inset-0 flex flex-col overflow-hidden rounded-[inherit]"><span className="glass-lip h-28 shrink-0" /><span className="-mt-px flex-1 bg-bg" /></span>

export function Sheet({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  // Sheets open from many places, so remember what had focus and hand it back on close.
  const [from] = useState(() => document.activeElement as HTMLElement | null)
  useEffect(() => () => { setTimeout(() => from?.isConnected && !document.querySelector('[data-sheet]') && from.focus({ preventScroll: true })) }, [from])
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="backdrop fixed inset-0 z-54 bg-[rgb(24_22_31/0.42)]" />
        <Dialog.Popup data-sheet className={cn('sheet fixed inset-x-0 bottom-0 z-55 flex max-h-[94dvh] flex-col rounded-t-[28px] text-ink outline-none sm:inset-x-auto sm:top-[6dvh] sm:bottom-auto sm:left-1/2 sm:max-h-[88dvh] sm:w-[calc(100vw-48px)] sm:rounded-[28px]', wide ? 'sm:-ml-[min(330px,calc(50vw-24px))] sm:max-w-165' : 'sm:-ml-[min(240px,calc(50vw-24px))] sm:max-w-120')}>
          <Pane lip={90} />
          <div className="relative flex shrink-0 items-center justify-between gap-3 py-3 pr-3 pl-5">
            <Dialog.Title className="title text-xl">{title}</Dialog.Title>
            <Dialog.Close aria-label="Close" className="grid size-11 place-items-center rounded-ctl hover:bg-panel"><XIcon size={22} aria-hidden /></Dialog.Close>
          </div>
          <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6">{children}</div>
          {footer && <div className="relative shrink-0 border-t border-line px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">{footer}</div>}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** Typing here: the edge lights up and spreads, instead of snapping. */
export const LIT = 'outline-2 outline-transparent transition-[border-color,box-shadow] duration-200 ease-out focus:border-(--fill) focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--fill)_24%,transparent)] focus-visible:outline-transparent'
const box = 'w-full rounded-[22px] border-[1.75px] border-line bg-panel px-4.5 text-[17px] text-ink placeholder:text-soft aria-invalid:border-danger ' + LIT
export function Field({ label, hint, error, multiline, big, className, onText, ...p }: { label: string; hint?: string; error?: string; multiline?: number; big?: boolean; className?: string; value: string; onText: (v: string) => void; placeholder?: string; maxLength?: number; autoFocus?: boolean; id?: string; hideLabel?: boolean; type?: string }) {
  const auto = useId(), id = p.id ?? auto, { hideLabel, ...rest } = p
  const common = { ...rest, id, 'aria-invalid': !!error || undefined, 'aria-describedby': error || hint ? id + 'h' : undefined, onChange: (e: { target: { value: string } }) => onText(e.target.value) }
  return (
    <div className={className}>
      <label htmlFor={id} className={cn('mb-1.5 block font-semibold', hideLabel && 'sr-only')}>{label}</label>
      {multiline ? <textarea rows={multiline} {...common} className={cn(box, 'block resize-none py-3', big && 'title text-2xl')} /> : <input type="text" autoComplete={p.type === 'email' ? 'email' : undefined} autoCapitalize={p.type === 'email' ? 'none' : undefined} {...common} className={cn(box, 'h-12', big && 'title text-2xl')} />}
      {(error || hint) && <p id={id + 'h'} role={error ? 'alert' : undefined} className={cn('mt-1.5 text-[15px]', error ? 'text-danger' : 'text-soft')}>{error || hint}</p>}
    </div>
  )
}

/** Real photo upload. Shrinks the file so it fits in browser storage. */
export function PhotoPicker({ value, onChange, label = 'Add a photo' }: { value?: string; onChange: (v?: string) => void; label?: string }) {
  const ref = useRef<HTMLInputElement>(null)
  const read = async (f?: File) => {
    if (!f) return
    try {
      const img = await createImageBitmap(f), k = Math.min(1, 1000 / Math.max(img.width, img.height))
      const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      onChange(c.toDataURL('image/jpeg', 0.78))
    } catch { say("That photo couldn't be opened. Try a JPG or PNG") }
  }
  return (
    <div>
      <input ref={ref} type="file" accept="image/*" className="hidden" aria-hidden tabIndex={-1} onChange={(e) => { read(e.target.files?.[0]); e.target.value = '' }} />
      {value
        ? <div className="relative aspect-[3/2] overflow-hidden rounded-tile"><img src={value} alt="Your photo" className="size-full object-cover" /><Button look="light" small className="absolute right-2 bottom-2" onClick={() => onChange(undefined)}>Remove photo</Button></div>
        : <Button look="quiet" onClick={() => ref.current?.click()}><CameraIcon size={20} aria-hidden />{label}</Button>}
    </div>
  )
}

export function Empty({ title, text, action, mood = 'lonely' }: { title: string; text: string; action?: ReactNode; mood?: 'hungry' | 'lonely' | 'lost' }) {
  return <div className="py-8 text-center"><Plate mood={mood} className="mx-auto mb-5 w-44" /><h2 className="title mx-auto max-w-80 text-2xl">{title}</h2><p className="mx-auto mt-2 mb-5 max-w-90 text-soft">{text}</p>{action}</div>
}

function ToastList() {
  const { toasts: ts } = Toast.useToastManager()
  return ts.map((t) => { const win = (t.data as { win?: Win } | undefined)?.win; return (
    <Toast.Root key={t.id} toast={t} className="sheet pointer-events-auto mt-2 w-full glass-smoke rounded-[26px] data-limited:hidden">
      <Toast.Content className="py-1.5 pr-2 pl-5"><div className="flex min-h-10 items-center gap-3"><Toast.Title className="flex-1 text-base leading-5 font-medium" />{win && win.xp > 0 && <Xp n={win.xp} className="pop mr-1" />}<Toast.Action className="h-10 shrink-0 rounded-ctl px-3 font-semibold text-[#9addb9] hover:bg-white/10" /></div>{win && <Moment win={win} />}</Toast.Content>
    </Toast.Root>
  ) })
}
export const Toasts = ({ children }: { children: ReactNode }) => (
  <Toast.Provider toastManager={toasts} limit={1}>{children}
    <Toast.Portal><Toast.Viewport className={"pointer-events-none fixed inset-x-4 top-[max(10px,env(safe-area-inset-top))] z-60 mx-auto max-w-110"}><ToastList /></Toast.Viewport></Toast.Portal>
  </Toast.Provider>
)
