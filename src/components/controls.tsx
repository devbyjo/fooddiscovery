import type { ComponentPropsWithoutRef, ReactElement, ReactNode } from 'react'
import { AlertDialog } from '@base-ui/react/alert-dialog'
import { Checkbox } from '@base-ui/react/checkbox'
import { Menu } from '@base-ui/react/menu'
import { Popover } from '@base-ui/react/popover'
import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import { Switch } from '@base-ui/react/switch'
import { Tooltip } from '@base-ui/react/tooltip'
import {
  CaretRightIcon,
  CheckCircleIcon,
  CheckIcon,
  InfoIcon,
  WarningCircleIcon,
  WarningIcon,
  type Icon,
} from '@phosphor-icons/react'
import { cn } from '../lib/cn'
import { Button } from './ui'

/* The rest of the kit. Related controls are one component with a `kind`, so there is one place to change each family. */

const TONE = {
  neutral: 'bg-muted text-foreground',
  primary: 'bg-primary text-primary-foreground',
  secondary: 'bg-secondary-subtle text-interactive',
  accent: 'bg-accent-hover text-foreground',
  success: 'bg-success-subtle text-success',
  warning: 'bg-warning-subtle text-warning',
  danger: 'bg-danger-subtle text-danger',
}
/** A small label. Not pressable: for that, use Chip. */
export const Badge = ({
  tone = 'neutral',
  className,
  ...p
}: ComponentPropsWithoutRef<'span'> & { tone?: keyof typeof TONE }) => (
  <span
    {...p}
    className={cn(
      'inline-flex h-7 items-center gap-1 rounded-ctl px-2.5 text-[14px] leading-none font-semibold whitespace-nowrap',
      TONE[tone],
      className,
    )}
  />
)

const PAPER = {
  surface: 'card text-card-foreground',
  raised: 'bg-surface-elevated text-foreground shadow-float',
  sunken: 'bg-surface-sunken text-foreground',
  peach: 'field-peach',
  blue: 'field-blue',
  orange: 'field-orange',
}
export const Card = ({
  on = 'surface',
  className,
  ...p
}: ComponentPropsWithoutRef<'div'> & { on?: keyof typeof PAPER }) => (
  <div {...p} className={cn('rounded-tile p-4', PAPER[on], className)} />
)

const NOTE: Record<'info' | 'success' | 'warning' | 'danger', [string, Icon, string]> = {
  info: ['bg-info-subtle', InfoIcon, 'text-interactive'],
  success: ['bg-success-subtle', CheckCircleIcon, 'text-success'],
  warning: ['bg-warning-subtle', WarningIcon, 'text-warning'],
  danger: ['bg-danger-subtle', WarningCircleIcon, 'text-danger'],
}
/** Something worth knowing, said where it matters. Danger interrupts a screen reader; the others wait their turn. */
export function Note({
  tone = 'info',
  title,
  children,
  action,
  className,
}: {
  tone?: keyof typeof NOTE
  title?: string
  children?: ReactNode
  action?: ReactNode
  className?: string
}) {
  const [bg, I, ink] = NOTE[tone]
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn('flex flex-wrap items-center gap-3 rounded-tile py-2.5 pr-2.5 pl-4 text-foreground', bg, className)}
    >
      <I size={22} weight="fill" aria-hidden className={cn('shrink-0', ink)} />
      <div className="flex-1 py-1 text-[15px]">
        {title && <p className="text-base font-semibold">{title}</p>}
        {children}
      </div>
      {action}
    </div>
  )
}

/** A placeholder in the shape of what's coming. Put aria-busy on the thing that holds them. */
export const Skeleton = ({ className }: { className?: string }) => (
  <span aria-hidden className={cn('skeleton block h-4 rounded-ctl bg-surface-sunken', className)} />
)

// ---- things you tick, pick or flip
const spot =
  'grid shrink-0 place-items-center border-[1.75px] border-input bg-surface text-secondary-foreground outline-offset-2 group-hover:border-foreground data-checked:border-secondary data-checked:bg-secondary data-disabled:border-border data-disabled:bg-muted data-disabled:data-checked:bg-border-strong'
const Row = ({
  label,
  hint,
  off,
  children,
}: {
  label: ReactNode
  hint?: string
  off?: boolean
  children: ReactNode
}) => (
  <label
    className={cn(
      'group flex min-h-11 items-center gap-3 py-1.5',
      off ? 'cursor-not-allowed text-disabled' : 'cursor-pointer',
    )}
  >
    {children}
    <span className="flex-1">
      <span className="block font-medium">{label}</span>
      {hint && <span className={cn('block text-[15px]', !off && 'text-muted-foreground')}>{hint}</span>}
    </span>
  </label>
)
/** One yes-or-no. A checkbox takes effect when you send the form; a switch takes effect now. */
export function Choice({
  kind = 'checkbox',
  label,
  hint,
  on,
  onChange,
  disabled,
  id,
}: {
  kind?: 'checkbox' | 'switch'
  label: ReactNode
  hint?: string
  on: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
  id?: string
}) {
  const p = { id, checked: on, onCheckedChange: onChange, disabled }
  return (
    <Row label={label} hint={hint} off={disabled}>
      {kind === 'switch' ? (
        <Switch.Root {...p} className={cn(spot, 'flex h-7.5 w-13 items-center justify-start rounded-ctl px-1')}>
          <Switch.Thumb className="knob block size-5 rounded-full bg-(--border-strong) data-checked:translate-x-5 data-checked:bg-secondary-foreground data-disabled:bg-border-strong data-disabled:data-checked:bg-surface" />
        </Switch.Root>
      ) : (
        <Checkbox.Root {...p} className={cn(spot, 'size-6 rounded-[8px]')}>
          <Checkbox.Indicator className="pop block">
            <CheckIcon size={15} aria-hidden />
          </Checkbox.Indicator>
        </Checkbox.Root>
      )}
    </Row>
  )
}
/** One of a few. More than five or six? Use a Field with options. */
export function Choices<T extends string>({
  label,
  value,
  onChange,
  options,
  disabled,
}: {
  label: string
  value: T
  onChange: (v: T) => void
  options: readonly (readonly [value: T, label: string, hint?: string])[]
  disabled?: boolean
}) {
  return (
    <RadioGroup aria-label={label} value={value} onValueChange={(v) => onChange(v as T)} disabled={disabled}>
      {options.map(([v, t, h]) => (
        <Row key={v} label={t} hint={h} off={disabled}>
          <Radio.Root value={v} className={cn(spot, 'size-6 rounded-full')}>
            <Radio.Indicator className="pop block size-2.5 rounded-full bg-secondary-foreground" />
          </Radio.Root>
        </Row>
      ))}
    </RadioGroup>
  )
}

// ---- things that open next to what you pressed
type Item = { label: string; icon?: Icon; onPick: () => void; danger?: boolean; disabled?: boolean }
const float = 'menu z-60 rounded-[22px] glass-pane text-popover-foreground outline-none'
/** `tooltip` names an icon, `popover` explains something, `menu` lists what you can do. `trigger` is the button it belongs to. */
export function Pop({
  kind,
  trigger,
  children,
  items,
}: { trigger: ReactElement } & (
  | { kind: 'tooltip' | 'popover'; children: ReactNode; items?: undefined }
  | { kind: 'menu'; items: Item[]; children?: undefined }
)) {
  if (kind === 'tooltip')
    return (
      <Tooltip.Provider delay={350}>
        <Tooltip.Root>
          <Tooltip.Trigger render={trigger} />
          <Tooltip.Portal>
            <Tooltip.Positioner sideOffset={8} className="z-60">
              <Tooltip.Popup className="menu rounded-[12px] bg-foreground px-3 py-1.5 text-[15px] font-medium text-background shadow-float">
                {children}
              </Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        </Tooltip.Root>
      </Tooltip.Provider>
    )
  if (kind === 'popover')
    return (
      <Popover.Root>
        <Popover.Trigger render={trigger} />
        <Popover.Portal>
          <Popover.Positioner sideOffset={8} className="z-60">
            <Popover.Popup className={cn(float, 'max-w-72 p-4')}>{children}</Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    )
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger render={trigger} />
      <Menu.Portal>
        <Menu.Positioner sideOffset={8} align="start" className="z-60">
          <Menu.Popup className={cn(float, 'min-w-52 p-1.5')}>
            {items!.map(({ label, icon: I, onPick, danger, disabled }) => (
              <Menu.Item
                key={label}
                onClick={onPick}
                disabled={disabled}
                className={cn(
                  'flex h-11 cursor-pointer items-center gap-3 rounded-[16px] px-3 font-medium outline-none data-disabled:cursor-not-allowed data-disabled:text-disabled',
                  danger
                    ? 'text-danger data-highlighted:bg-danger-subtle'
                    : 'data-highlighted:bg-accent data-highlighted:text-accent-foreground',
                )}
              >
                {I && <I size={20} aria-hidden />}
                {label}
              </Menu.Item>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
/** Asks before something that can't be undone. */
export function Confirm({
  trigger,
  label,
  title,
  children,
  action,
  onConfirm,
  keep = 'Keep it',
}: {
  trigger: ReactElement
  label: string
  title: string
  children: ReactNode
  action: string
  onConfirm: () => void
  keep?: string
}) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger render={trigger}>{label}</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop forceRender className="backdrop veil fixed inset-0 z-60" />
        <AlertDialog.Popup
          data-sheet
          className="fixed inset-x-4 top-1/2 z-60 mx-auto max-w-100 -translate-y-1/2 rounded-[28px] bg-background p-6 text-foreground outline-none"
        >
          <AlertDialog.Title className="title text-2xl">{title}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-muted-foreground">{children}</AlertDialog.Description>
          <div className="mt-5 flex flex-wrap gap-2">
            <AlertDialog.Close render={<Button look="outline" />}>{keep}</AlertDialog.Close>
            <AlertDialog.Close render={<Button look="destructive" />} onClick={onConfirm}>
              {action}
            </AlertDialog.Close>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}

// ---- getting around
export type Stop = { id: string; label: string; icon?: Icon; href: string; count?: number }
/** `side` down the edge of a wide screen, `bottom` along the foot of a phone, `crumbs` to say where you are and go back up. */
export function Nav({
  kind,
  items,
  at,
  label,
  className,
}: {
  kind: 'side' | 'bottom' | 'crumbs'
  items: Stop[]
  at: string
  label: string
  className?: string
}) {
  if (kind === 'crumbs')
    return (
      <nav aria-label={label} className={className}>
        <ol className="flex flex-wrap items-center gap-1 text-[15px]">
          {items.map((x, i) => (
            <li key={x.id} className="flex items-center gap-1">
              {i > 0 && <CaretRightIcon size={13} aria-hidden className="text-muted-foreground" />}
              {x.id === at ? (
                <span aria-current="page" className="px-1 py-1.5 font-semibold">
                  {x.label}
                </span>
              ) : (
                <a
                  href={x.href}
                  className="rounded-[8px] px-1 py-1.5 font-medium text-interactive underline-offset-3 hover:underline"
                >
                  {x.label}
                </a>
              )}
            </li>
          ))}
        </ol>
      </nav>
    )
  const side = kind === 'side'
  return (
    <nav
      aria-label={label}
      className={cn(side ? 'bg-sidebar text-sidebar-foreground' : 'glass-frost rounded-[26px] p-1.5', className)}
    >
      <ul className={side ? 'grid gap-1' : 'flex'}>
        {items.map(({ id, label, icon: I, href, count }) => {
          const on = id === at
          return (
            <li key={id} className={side ? '' : 'flex-auto'}>
              <a
                href={href}
                aria-current={on ? 'page' : undefined}
                className={cn(
                  'press flex rounded-[18px] font-semibold',
                  side
                    ? 'h-11 items-center gap-3 px-3.5'
                    : 'h-13 flex-col items-center justify-center gap-1 px-1 text-[12px] leading-none whitespace-nowrap',
                  on
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                    : 'hover:bg-accent hover:text-accent-foreground',
                )}
              >
                {I && (
                  <I
                    size={side ? 20 : 22}
                    weight={on ? 'fill' : 'bold'}
                    aria-hidden
                    className={on ? 'text-interactive' : ''}
                  />
                )}
                <span className={side ? 'flex-1' : ''}>{label}</span>
                {count !== undefined && <span className="font-medium tabular-nums">{count}</span>}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
