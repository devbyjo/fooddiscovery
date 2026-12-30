import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { Select } from '@base-ui/react/select'
import { Toast } from '@base-ui/react/toast'
import {
  CameraIcon,
  CaretDownIcon,
  CheckCircleIcon,
  CheckIcon,
  EarIcon,
  MagnifyingGlassIcon,
  XIcon,
} from '@phosphor-icons/react'
import { cn } from '../lib/cn'
import { Plate } from './Art'
import { Face, lookOf } from './Character'
import type { Person } from '../lib/data'
import { say, toasts, type Win } from '../lib/store'
import { Moment } from './progress'
import { motion } from 'motion/react'

const LOOK = {
  primary: 'solid solid-primary',
  secondary: 'solid solid-secondary',
  destructive: 'solid solid-danger',
  outline: 'bg-surface text-foreground inset-ring inset-ring-border hover:bg-accent active:bg-accent-hover',
  ghost: 'hover:bg-accent hover:text-accent-foreground active:bg-accent-hover',
  /** The strongest neutral. For the main action on a coloured card, where orange would fight the colour. */
  inverse: 'bg-foreground text-background hover:bg-foreground/86 active:bg-foreground/76',
}
export const Spinner = ({ size = 18 }: { size?: number }) => (
  <span
    aria-hidden
    className="spin block shrink-0 rounded-full border-[2.5px] border-current border-r-transparent"
    style={{ width: size, height: size }}
  />
)
/** Every button. `icon` makes it round for a single icon, and then it needs an aria-label. `busy` keeps its width and says so to screen readers. */
export function Button({
  look = 'primary',
  small,
  icon,
  busy,
  disabled,
  className,
  children,
  onClick,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  look?: keyof typeof LOOK
  small?: boolean
  icon?: boolean
  busy?: boolean
}) {
  const off = disabled || busy || p['aria-disabled'] === true
  return (
    <button
      type="button"
      {...p}
      aria-disabled={off || undefined}
      aria-busy={busy || undefined}
      onClick={off ? (e) => e.preventDefault() : onClick}
      className={cn(
        'press relative inline-flex shrink-0 items-center justify-center gap-2 rounded-ctl font-semibold whitespace-nowrap',
        small ? 'h-10 px-3.5 text-[15px]' : 'h-11 px-4.5 text-base',
        icon && (small ? 'w-10 px-0' : 'w-11 px-0'),
        LOOK[look],
        'aria-disabled:cursor-not-allowed',
        !busy && 'aria-disabled:opacity-45',
        className,
      )}
    >
      {busy ? (
        <>
          <span className="invisible inline-flex items-center gap-2">{children}</span>
          <span className="absolute inset-0 grid place-items-center">
            <Spinner />
          </span>
        </>
      ) : (
        children
      )}
    </button>
  )
}

/** Compact action under a post: icon, optional count, pressed state. */
export function Act({
  on,
  label,
  children,
  className,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { on?: boolean; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={on}
      {...p}
      className={cn(
        '-mx-2 inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-ctl px-2 text-[15px] font-medium tabular-nums hover:bg-accent',
        on ? 'text-foreground' : 'text-muted-foreground',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Chip({ on, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { on?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      {...p}
      className={cn(
        'inline-flex h-10 shrink-0 items-center gap-1.5 rounded-ctl px-3.5 text-[15px] font-medium whitespace-nowrap',
        'press',
        'aria-disabled:cursor-not-allowed aria-disabled:opacity-45',
        on
          ? 'bg-secondary text-secondary-foreground hover:bg-secondary-hover'
          : 'bg-surface text-foreground inset-ring inset-ring-border hover:bg-accent active:bg-accent-hover',
        className,
      )}
    />
  )
}

export function Tabs<T extends string>({
  value,
  onChange,
  items,
  label,
  className,
}: {
  value: T
  onChange: (v: T) => void
  items: [T, string, number?][]
  label: string
  className?: string
}) {
  return (
    <div role="group" aria-label={label} className={cn('no-bar -mx-2 flex gap-1 overflow-x-auto px-2 py-1', className)}>
      {items.map(([k, t, n]) => (
        <button
          key={k}
          type="button"
          aria-pressed={value === k}
          onClick={() => onChange(k)}
          className={cn(
            'press relative h-10 shrink-0 rounded-ctl px-3.5 font-semibold whitespace-nowrap focus-visible:-outline-offset-2',
            value === k ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {value === k && (
            <motion.span
              layoutId={'tab-' + label}
              aria-hidden
              className="absolute inset-0 rounded-ctl bg-secondary-subtle"
              transition={{ type: 'spring', stiffness: 480, damping: 34 }}
            />
          )}
          <span className="relative">
            {t}
            {n !== undefined && <span className="ml-1.5 font-normal text-muted-foreground tabular-nums">{n}</span>}
          </span>
        </button>
      ))}
    </div>
  )
}

export function Avatar({ who, size = 40, className }: { who: Person; size?: number; className?: string }) {
  return (
    <span aria-hidden className={cn('block shrink-0 rounded-full', className)} style={{ width: size, height: size }}>
      <Face look={lookOf(who)} />
    </span>
  )
}

/** First-hand or second-hand. The filled and outlined versions never look alike. */
export function Been({ been, className }: { been: boolean; className?: string }) {
  return been ? (
    <span className={cn('inline-flex items-center gap-1 text-[15px] font-semibold text-interactive', className)}>
      <CheckCircleIcon weight="fill" size={17} aria-hidden />
      Been there
    </span>
  ) : (
    <span className={cn('inline-flex items-center gap-1 text-[15px] text-muted-foreground', className)}>
      <EarIcon size={17} aria-hidden />
      Heard about it
    </span>
  )
}

/** What a sheet is made of: glass, clearest along the top. `solid` when the page fills the screen and there is only reading to do. */
export const Pane = ({
  solid,
  lip = 56,
  deep = 86,
  by = 210,
}: {
  solid?: boolean
  lip?: number
  deep?: number
  by?: number
}) => (
  <span
    aria-hidden
    style={{ '--lip': lip + '%', '--deep': deep + '%', '--by': by + 'px' } as CSSProperties}
    className={cn('pointer-events-none absolute inset-0 rounded-[inherit]', solid ? 'bg-background' : 'glass-sheet')}
  />
)

export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
  wide,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  // Sheets open from many places, so remember what had focus and hand it back on close.
  const [from] = useState(() => document.activeElement as HTMLElement | null)
  useEffect(
    () => () => {
      setTimeout(
        () => from?.isConnected && !document.querySelector('[data-sheet]') && from.focus({ preventScroll: true }),
      )
    },
    [from],
  )
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="backdrop veil fixed inset-0 z-54" />
        <Dialog.Popup
          data-sheet
          className={cn(
            'sheet fixed inset-x-0 bottom-0 z-55 flex max-h-[94dvh] flex-col rounded-t-[28px] text-foreground outline-none sm:inset-x-auto sm:top-[6dvh] sm:bottom-auto sm:left-1/2 sm:max-h-[88dvh] sm:w-[calc(100vw-48px)] sm:rounded-[28px]',
            wide
              ? 'sm:-ml-[min(330px,calc(50vw-24px))] sm:max-w-165'
              : 'sm:-ml-[min(240px,calc(50vw-24px))] sm:max-w-120',
          )}
        >
          <Pane lip={74} deep={93} by={90} />
          <div className="relative flex shrink-0 items-center justify-between gap-3 py-3 pr-3 pl-5">
            <Dialog.Title className="title text-xl">{title}</Dialog.Title>
            <Dialog.Close aria-label="Close" className="grid size-11 place-items-center rounded-ctl hover:bg-accent">
              <XIcon size={22} aria-hidden />
            </Dialog.Close>
          </div>
          <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6">{children}</div>
          {footer && (
            <div className="relative shrink-0 border-t border-border px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
              {footer}
            </div>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** Typing here: the edge lights up and spreads, instead of snapping. */
export const LIT =
  'outline-2 outline-transparent transition-[border-color,box-shadow] duration-200 ease-out focus:border-(--border-focus) focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--border-focus)_26%,transparent)] focus-visible:outline-transparent'
export const BOX =
  'w-full rounded-[22px] border-[1.5px] border-input bg-surface px-4.5 text-[17px] text-foreground placeholder:text-muted-foreground hover:border-foreground aria-invalid:border-danger disabled:cursor-not-allowed disabled:border-border disabled:bg-muted disabled:text-disabled ' +
  LIT
/** Every field: one line by default, taller with `multiline`, a search box with `search`, a list to pick from with `options`. */
export function Field({
  label,
  hint,
  error,
  multiline,
  search,
  options,
  big,
  className,
  onText,
  ...p
}: {
  label: string
  hint?: string
  error?: string
  multiline?: number
  search?: boolean
  options?: readonly (readonly [value: string, label: string])[]
  big?: boolean
  className?: string
  value: string
  onText: (v: string) => void
  placeholder?: string
  maxLength?: number
  autoFocus?: boolean
  id?: string
  hideLabel?: boolean
  type?: string
  disabled?: boolean
}) {
  const auto = useId(),
    id = p.id ?? auto,
    { hideLabel, ...rest } = p
  const common = {
    ...rest,
    id,
    'aria-invalid': !!error || undefined,
    'aria-describedby': error || hint ? id + 'h' : undefined,
    onChange: (e: { target: { value: string } }) => onText(e.target.value),
  }
  return (
    <div className={className}>
      <label htmlFor={id} id={id + 'l'} className={cn('mb-1.5 block font-semibold', hideLabel && 'sr-only')}>
        {label}
      </label>
      {options ? (
        <Select.Root
          items={options.map(([value, label]) => ({ value, label }))}
          value={p.value || null}
          onValueChange={(v) => onText((v as string | null) ?? '')}
          disabled={p.disabled}
        >
          <Select.Trigger
            id={id}
            aria-labelledby={id + 'l'}
            aria-invalid={!!error || undefined}
            aria-describedby={common['aria-describedby']}
            className={cn(BOX, 'flex h-12 items-center justify-between gap-3 text-left')}
          >
            <Select.Value
              className="truncate data-placeholder:text-muted-foreground"
              placeholder={p.placeholder ?? 'Choose one'}
            />
            <Select.Icon>
              <CaretDownIcon size={18} aria-hidden />
            </Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner sideOffset={6} alignItemWithTrigger={false} className="z-60">
              <Select.Popup className="menu max-h-72 w-(--anchor-width) overflow-y-auto rounded-[22px] glass-pane p-1.5 text-popover-foreground outline-none">
                {options.map(([v, t]) => (
                  <Select.Item
                    key={v}
                    value={v}
                    className="flex h-11 cursor-pointer items-center justify-between gap-3 rounded-[16px] px-3 font-medium outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-selected:bg-secondary-subtle data-selected:text-foreground"
                  >
                    <Select.ItemText>{t}</Select.ItemText>
                    <Select.ItemIndicator>
                      <CheckIcon size={18} aria-hidden />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      ) : multiline ? (
        <textarea rows={multiline} {...common} className={cn(BOX, 'block resize-none py-3', big && 'title text-2xl')} />
      ) : search ? (
        <span className="relative block">
          <MagnifyingGlassIcon
            size={20}
            aria-hidden
            className={cn(
              'pointer-events-none absolute top-1/2 left-4.5 -translate-y-1/2',
              p.disabled ? 'text-disabled' : 'text-foreground',
            )}
          />
          <input
            type="search"
            autoComplete="off"
            {...common}
            className={cn(BOX, 'h-12 rounded-ctl pl-12 [&::-webkit-search-cancel-button]:hidden')}
          />
        </span>
      ) : (
        <input
          type="text"
          autoComplete={p.type === 'email' ? 'email' : undefined}
          autoCapitalize={p.type === 'email' ? 'none' : undefined}
          {...common}
          className={cn(BOX, 'h-12', big && 'title text-2xl')}
        />
      )}
      {(error || hint) && (
        <p
          id={id + 'h'}
          role={error ? 'alert' : undefined}
          className={cn('mt-1.5 text-[15px]', error ? 'text-danger' : 'text-muted-foreground')}
        >
          {error || hint}
        </p>
      )}
    </div>
  )
}

/** Real photo upload. Shrinks the file so it fits in browser storage. */
export function PhotoPicker({
  value,
  onChange,
  label = 'Add a photo',
}: {
  value?: string
  onChange: (v?: string) => void
  label?: string
}) {
  const ref = useRef<HTMLInputElement>(null)
  const read = async (f?: File) => {
    if (!f) return
    try {
      const img = await createImageBitmap(f),
        k = Math.min(1, 1000 / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = img.width * k
      c.height = img.height * k
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      onChange(c.toDataURL('image/jpeg', 0.78))
    } catch {
      say("That photo couldn't be opened. Try a JPG or PNG")
    }
  }
  return (
    <div>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(e) => {
          read(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {value ? (
        <div className="relative aspect-[3/2] overflow-hidden rounded-tile">
          <img src={value} alt="Your photo" className="size-full object-cover" />
          <Button look="outline" small className="absolute right-2 bottom-2" onClick={() => onChange(undefined)}>
            Remove photo
          </Button>
        </div>
      ) : (
        <Button look="outline" onClick={() => ref.current?.click()}>
          <CameraIcon size={20} aria-hidden />
          {label}
        </Button>
      )}
    </div>
  )
}

export function Empty({
  title,
  text,
  action,
  mood = 'lonely',
}: {
  title: string
  text: string
  action?: ReactNode
  mood?: 'hungry' | 'lonely' | 'lost'
}) {
  return (
    <div className="py-3 text-center">
      <Plate mood={mood} className="mx-auto mb-3 w-34" />
      <h2 className="title mx-auto max-w-80 text-2xl">{title}</h2>
      <p className="mx-auto mt-2 mb-5 max-w-90 text-muted-foreground">{text}</p>
      {action}
    </div>
  )
}

function ToastList() {
  const { toasts: ts } = Toast.useToastManager()
  return ts.map((t) => {
    const win = (t.data as { win?: Win } | undefined)?.win
    return (
      <Toast.Root
        key={t.id}
        toast={t}
        data-shade="dark"
        className="sheet pointer-events-auto mt-2 w-full glass-smoke rounded-[26px] data-limited:hidden"
      >
        <Toast.Content className="py-1.5 pr-2 pl-5">
          <div className="flex min-h-10 items-center gap-3">
            <Toast.Title className="flex-1 text-base leading-5 font-medium" />
            <Toast.Action className="h-10 shrink-0 rounded-ctl px-3 font-semibold text-brand hover:bg-accent" />
          </div>
          {win && <Moment win={win} />}
        </Toast.Content>
      </Toast.Root>
    )
  })
}
export const Toasts = ({ children }: { children: ReactNode }) => (
  <Toast.Provider toastManager={toasts} limit={1}>
    {children}
    <Toast.Portal>
      <Toast.Viewport
        className={
          'pointer-events-none fixed inset-x-4 top-[max(10px,env(safe-area-inset-top))] z-60 mx-auto max-w-110'
        }
      >
        <ToastList />
      </Toast.Viewport>
    </Toast.Portal>
  </Toast.Provider>
)
