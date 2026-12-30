import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  ArrowLeftIcon,
  BookmarkSimpleIcon,
  CheckCircleIcon,
  CopyIcon,
  DotsThreeIcon,
  EyeIcon,
  HeartIcon,
  InfoIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  NavigationArrowIcon,
  PaletteIcon,
  PencilSimpleIcon,
  PlusIcon,
  ShareFatIcon,
  SquaresFourIcon,
  StackIcon,
  TrashIcon,
  XCircleIcon,
} from '@phosphor-icons/react'
import { Art, Dish } from '../components/Art'
import { CityMap } from '../components/CityMap'
import { Badge, Card, Choice, Choices, Confirm, Nav, Note, Pop, Skeleton } from '../components/controls'
import { Helpful, PlaceRow } from '../components/posts'
import { Bar, LevelMark, StampArt } from '../components/progress'
import { Act, Avatar, Been, Button, Chip, Empty, Field, Sheet, Tabs } from '../components/ui'
import { cn } from '../lib/cn'
import { contrast, hex, over, resolve } from '../lib/color'
import { CATS, type Cat } from '../lib/data'
import { setShade, useShade } from '../lib/shade'
import { say, useStore } from '../lib/store'
import { DIM, PAIRS, REJECTED, type Pair } from './pairs'
import { useStates } from './states'

/* Campaign Room, shown with the app's own components and tokens. Every value on this page is read from the CSS as it is right now. */

const copy = (t: string) =>
  navigator.clipboard.writeText(t).then(
    () => say(`${t} copied`),
    () => say('Your browser blocked copying'),
  )
const css = (t: string) => (t.startsWith('--') ? `var(${t})` : t)
/** Reads colours off an element in each theme, so light and dark can stand next to each other. */
function useRead() {
  const light = useRef<HTMLSpanElement>(null),
    dark = useRef<HTMLSpanElement>(null),
    [ready, set] = useState(false)
  useLayoutEffect(() => set(true), [])
  const read = (t: string, theme: 'light' | 'dark') => {
    const el = (theme === 'light' ? light : dark).current
    return el && ready ? resolve(el, css(t)) : [0, 0, 0, 0]
  }
  return {
    read,
    probes: (
      <span hidden>
        <span ref={light} data-shade="light" />
        <span ref={dark} data-shade="dark" />
      </span>
    ),
  }
}
const Section = ({
  title,
  text,
  children,
  id,
}: {
  title: string
  text?: ReactNode
  children: ReactNode
  id?: string
}) => (
  <section id={id} className="mt-12 first:mt-0">
    <h2 className="display text-[28px]">{title}</h2>
    {text && <p className="mt-2 max-w-160 text-muted-foreground">{text}</p>}
    <div className="mt-5">{children}</div>
  </section>
)

// ---- colour
const BRAND = [
  ['brief-paper', 'Brief Paper', 'Main background'],
  ['peach-brief', 'Peach Brief', 'Warm surface'],
  ['campaign-orange', 'Campaign Orange', 'Primary brand'],
  ['electric-blue', 'Electric Blue', 'Secondary brand'],
  ['press-black', 'Press Black', 'Brand typography'],
]
const JOBS: [string, number][] = [
  ['Backgrounds', 2],
  ['Components', 3],
  ['Borders', 3],
  ['Solids', 2],
  ['Text', 2],
]
function Swatch({ token, name, role, big }: { token: string; name: string; role?: string; big?: boolean }) {
  const el = useRef<HTMLButtonElement>(null),
    [v, set] = useState({ hex: '', dark: false }),
    shade = useShade()
  useLayoutEffect(() => {
    const c = resolve(el.current!, `var(${token})`)
    set({ hex: hex(c), dark: contrast(c, [255, 255, 255]) > contrast(c, [0, 0, 0]) })
  }, [token, shade])
  return (
    <button
      ref={el}
      type="button"
      onClick={() => copy(v.hex)}
      aria-label={`Copy ${name}, ${v.hex}`}
      className={cn(
        'press group flex w-full flex-col text-left inset-ring inset-ring-border',
        big ? 'h-44 rounded-tile p-4' : 'h-19 rounded-[14px] p-2',
      )}
      style={{ background: `var(${token})`, color: v.dark ? 'white' : 'black' }}
    >
      <span className={big ? 'title text-xl' : 'text-[14px] font-semibold'}>{name}</span>
      {role && <span className="text-[15px]">{role}</span>}
      <span
        className={cn(
          'mt-auto flex items-center justify-between gap-1 font-medium tabular-nums',
          big ? 'text-base' : 'text-[12px]',
        )}
      >
        {v.hex}
        {big && <CopyIcon size={18} aria-hidden />}
      </span>
    </button>
  )
}
const Scale = ({ name, label }: { name: string; label: string }) => (
  <div className="mt-7 first:mt-0">
    <h3 className="title text-xl">{label}</h3>
    <ul className="mt-2.5 grid grid-cols-4 gap-1.5 sm:grid-cols-6 xl:grid-cols-12">
      {Array.from({ length: 12 }, (_, i) => (
        <li key={i}>
          <Swatch token={`--${name}-${i + 1}`} name={String(i + 1)} />
        </li>
      ))}
    </ul>
  </div>
)
const Colour = () => (
  <>
    <Section title="The five brand colours" text="Fixed. Tap one to copy it.">
      <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-5">
        {BRAND.map(([t, n, r]) => (
          <li key={t}>
            <Swatch big token={`--brand-${t}`} name={n} role={r} />
          </li>
        ))}
      </ul>
    </Section>
    <Section
      title="Brand scales"
      text="Twelve steps each, in the spirit of Radix. They are our own values, not an official Radix palette. Each group of steps has a job."
    >
      <ul className="mb-7 hidden grid-cols-12 gap-1.5 text-[14px] font-medium text-muted-foreground xl:grid">
        {JOBS.map(([j, n]) => (
          <li key={j} className="border-b-2 border-border-strong pb-1" style={{ gridColumn: `span ${n}` }}>
            {j}
          </li>
        ))}
      </ul>
      <p className="mb-6 text-[15px] text-muted-foreground xl:hidden">
        1 and 2 backgrounds, 3 to 5 components, 6 to 8 borders, 9 and 10 solids, 11 and 12 text.
      </p>
      <Scale name="orange" label="Orange" />
      <Scale name="blue" label="Blue" />
      <Scale name="peach" label="Peach" />
      <Scale name="neutral" label="Warm neutral" />
    </Section>
    <Section
      title="Meaning scales"
      text="Only for how something went: it worked, take care, it failed. Never as decoration."
    >
      <Scale name="success" label="Success" />
      <Scale name="warning" label="Warning" />
      <Scale name="danger" label="Danger" />
    </Section>
  </>
)

// ---- what each token points at
const GROUPS: [string, [string, string][]][] = [
  [
    'Backgrounds',
    [
      ['background', 'The page'],
      ['background-subtle', 'A quiet area of the page'],
      ['overlay', 'Behind a sheet'],
      ['scrim', 'Behind a full-screen moment'],
    ],
  ],
  [
    'Surfaces',
    [
      ['surface', 'Cards'],
      ['surface-elevated', 'Menus and popovers'],
      ['surface-sunken', 'Wells and placeholders'],
      ['muted', 'Badges, disabled fields'],
      ['field-peach', 'Asks'],
      ['field-blue', 'Collections'],
      ['field-orange', 'Buzz'],
    ],
  ],
  [
    'Typography',
    [
      ['text-primary', 'Main text'],
      ['text-secondary', 'Supporting text'],
      ['text-tertiary', 'Quiet text, also muted-foreground'],
      ['text-disabled', 'Disabled'],
      ['text-inverse', 'On a reversed surface'],
      ['text-interactive', 'Links and pressed icons'],
      ['text-brand', 'Orange words'],
    ],
  ],
  [
    'Borders',
    [
      ['border', 'Lines and card edges'],
      ['border-subtle', 'Barely there'],
      ['border-strong', 'Fields and tick boxes, also input'],
      ['border-interactive', 'Selected edge'],
      ['border-focus', 'Field you are typing in'],
      ['focus-ring', 'Keyboard focus, also ring'],
    ],
  ],
  [
    'Interactive',
    [
      ['primary', 'The one thing to do next'],
      ['primary-hover', 'Hovered'],
      ['primary-active', 'Pressed'],
      ['primary-foreground', 'Text on it'],
      ['primary-subtle', 'Tinted surface'],
      ['secondary', 'Second choice, selected'],
      ['secondary-hover', 'Hovered'],
      ['secondary-active', 'Pressed'],
      ['secondary-foreground', 'Text on it'],
      ['secondary-subtle', 'Selected surface'],
      ['accent', 'Hovered surface'],
      ['accent-hover', 'Pressed surface'],
    ],
  ],
  [
    'Feedback',
    [
      ['success', 'Solid'],
      ['success-subtle', 'Tinted'],
      ['text-success', 'Words'],
      ['warning', 'Solid'],
      ['warning-subtle', 'Tinted'],
      ['text-warning', 'Words'],
      ['danger', 'Solid, also destructive'],
      ['danger-subtle', 'Tinted'],
      ['text-danger', 'Words'],
      ['info', 'Solid'],
      ['info-subtle', 'Tinted'],
    ],
  ],
  [
    'Charts',
    [
      ['chart-1', 'First series'],
      ['chart-2', 'Second'],
      ['chart-3', 'Third'],
      ['chart-4', 'Fourth'],
      ['chart-5', 'Fifth'],
    ],
  ],
]
const RAW = ['orange', 'blue', 'peach', 'neutral', 'success', 'warning', 'danger']
  .flatMap((s) => Array.from({ length: 12 }, (_, i) => `${s}-${i + 1}`))
  .concat('brand-press-black')
function Tokens() {
  const { read, probes } = useRead(),
    name = useMemo(
      () =>
        new Map(
          RAW.map((r) => [hex(read('--' + r, 'light')), r.replace('brand-', '').replace('-', ' ')]).reverse() as [
            string,
            string,
          ][],
        ),
      [read],
    )
  const Cell = ({ t, theme }: { t: string; theme: 'light' | 'dark' }) => {
    const c = read('--' + t, theme),
      h = hex(c)
    return (
      <td className="py-2 pr-2 align-top sm:align-middle">
        <span className="flex gap-x-2.5 gap-y-1 max-sm:flex-col sm:items-center">
          <span
            data-shade={theme}
            className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-background inset-ring inset-ring-border-strong"
          >
            <span className="size-6 rounded-[6px]" style={{ background: `var(--${t})` }} />
          </span>
          <span className="text-[15px] leading-tight">
            <span className="block font-medium">
              {(c[3] ?? 1) < 1 ? `${Math.round(c[3] * 100)}% opacity` : (name.get(h) ?? 'between two steps')}
            </span>
            <span className="block text-muted-foreground tabular-nums">{h}</span>
          </span>
        </span>
      </td>
    )
  }
  return (
    <>
      {probes}
      <Section
        title="Semantic tokens"
        text="Components use these names and never the raw scales. Both themes define every name, so switching theme changes values and nothing else. The shadcn/ui names point at the same values."
      >
        {GROUPS.map(([g, list]) => (
          <div key={g} className="mt-9 first:mt-0">
            <h3 className="title mb-2 text-xl">{g}</h3>
            <div className="overflow-x-auto">
              <table className="w-full table-fixed border-collapse text-left">
                <thead className="text-[15px] text-muted-foreground">
                  <tr>
                    <th className="w-[40%] pb-1.5 font-medium">Token</th>
                    <th className="pb-1.5 font-medium">Light</th>
                    <th className="pb-1.5 font-medium">Dark</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border border-t border-border">
                  {list.map(([t, use]) => (
                    <tr key={t}>
                      <th scope="row" className="py-2 pr-3 align-middle font-normal">
                        <span className="block font-semibold">{t}</span>
                        <span className="block text-[15px] text-muted-foreground">{use}</span>
                      </th>
                      <Cell t={t} theme="light" />
                      <Cell t={t} theme="dark" />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </Section>
    </>
  )
}

// ---- components
const AS = [
  ['', 'Default'],
  ['hover', 'Hover'],
  ['active', 'Pressed'],
  ['focus', 'Keyboard focus'],
] as const
/** The same thing at rest, hovered, pressed, focused and disabled. */
function States({
  name,
  children,
  off,
  extra,
}: {
  name: string
  children: ReactNode
  off?: ReactNode
  extra?: [string, ReactNode][]
}) {
  const cells: [string, string, ReactNode][] = [
    ...AS.map(([as, t]): [string, string, ReactNode] => [as, t, children]),
    ...(off ? [['', 'Disabled', off] as [string, string, ReactNode]] : []),
    ...(extra ?? []).map(([t, x]): [string, string, ReactNode] => ['', t, x]),
  ]
  return (
    <div className="border-t border-border py-4">
      <h4 className="mb-3 font-semibold">{name}</h4>
      <ul className="flex flex-wrap items-end gap-x-6 gap-y-4">
        {cells.map(([as, t, x]) => (
          <li key={t} className="grid justify-items-start gap-2">
            <div data-as={as || undefined}>{x}</div>
            <span className="text-[14px] text-muted-foreground">{t}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
const Family = ({ title, children }: { title: string; children: ReactNode }) => (
  <Section title={title}>{children}</Section>
)
const Demo = ({ name, children, text }: { name: string; children: ReactNode; text?: string }) => (
  <div className="border-t border-border py-4">
    <h4 className="font-semibold">{name}</h4>
    {text && <p className="mt-0.5 max-w-140 text-[15px] text-muted-foreground">{text}</p>}
    <div className="mt-3">{children}</div>
  </div>
)
const none = () => {}
const AREAS = [
  ['indiranagar', 'Indiranagar'],
  ['koramangala', 'Koramangala'],
  ['jayanagar', 'Jayanagar'],
] as const
function Components() {
  const s = useStore(),
    [t, setT] = useState(''),
    [pick, setPick] = useState(''),
    [tab, setTab] = useState<'one' | 'two' | 'three'>('one'),
    [chip, setChip] = useState(true),
    [tick, setTick] = useState(true),
    [flip, setFlip] = useState(true),
    [who, setWho] = useState<'all' | 'follow'>('all'),
    [sheet, setSheet] = useState(false),
    [busy, setBusy] = useState(false),
    at = 'components'
  const LOOKS = [
    ['primary', 'Primary', 'I went'],
    ['secondary', 'Secondary', 'Follow'],
    ['outline', 'Outline', 'Directions'],
    ['ghost', 'Ghost', 'Not now'],
    ['destructive', 'Destructive', 'Delete'],
    ['inverse', 'Inverse, for coloured cards', 'Recommend a place'],
  ] as const
  return (
    <>
      <Family title="Buttons">
        {LOOKS.map(([look, name, label]) => (
          <States
            key={look}
            name={name}
            off={
              <Button look={look} disabled>
                {label}
              </Button>
            }
            extra={[
              [
                'Loading',
                <Button key="b" look={look} busy>
                  {label}
                </Button>,
              ],
            ]}
          >
            <Button look={look}>{label}</Button>
          </States>
        ))}
        <States
          name="Icon button"
          off={
            <Button look="outline" icon disabled aria-label="Save">
              <BookmarkSimpleIcon size={20} aria-hidden />
            </Button>
          }
          extra={[
            [
              'Loading',
              <Button key="b" look="outline" icon busy aria-label="Save">
                <BookmarkSimpleIcon size={20} aria-hidden />
              </Button>,
            ],
          ]}
        >
          <Button look="outline" icon aria-label="Save">
            <BookmarkSimpleIcon size={20} aria-hidden />
          </Button>
        </States>
        <Demo name="Sizes and a real wait">
          <div className="flex flex-wrap items-center gap-2.5">
            <Button small>Small</Button>
            <Button>Regular</Button>
            <Button
              busy={busy}
              onClick={() => {
                setBusy(true)
                setTimeout(() => {
                  setBusy(false)
                  say('Posted')
                }, 1600)
              }}
            >
              <PlusIcon size={19} aria-hidden />
              Post it
            </Button>
          </div>
        </Demo>
      </Family>
      <Family title="Fields and choices">
        <div className="grid gap-x-8 lg:grid-cols-2">
          <States
            name="Text"
            off={<Field className="w-52" label="Name" value="" placeholder="Not yet" onText={none} disabled />}
            extra={[
              [
                'Error',
                <Field
                  key="e"
                  className="w-52"
                  label="Name"
                  value="T"
                  onText={none}
                  error="Use at least two letters"
                />,
              ],
            ]}
          >
            <Field className="w-52" label="Name" value="" placeholder="What people call you" onText={none} />
          </States>
          <States
            name="Search"
            off={
              <Field
                className="w-52"
                search
                hideLabel
                label="Search"
                value=""
                placeholder="Search"
                onText={none}
                disabled
              />
            }
          >
            <Field
              className="w-52"
              search
              hideLabel
              label="Search"
              value=""
              placeholder="Dosa, date night"
              onText={none}
            />
          </States>
          <Demo name="Try them">
            <div className="grid max-w-90 gap-4">
              <Field
                label="Your tip"
                multiline={3}
                value={t}
                onText={setT}
                placeholder="What should they order?"
                hint="A dish and one detail is plenty"
              />
              <Field label="Neighbourhood" options={AREAS} value={pick} onText={setPick} placeholder="Choose an area" />
              <Field
                label="Neighbourhood"
                options={AREAS}
                value=""
                onText={none}
                disabled
                placeholder="Not available"
              />
            </div>
          </Demo>
          <Demo name="Checkbox, radio and switch">
            <div className="max-w-90">
              <Choice label="I've eaten here" hint="Shows a tick beside your tip" on={tick} onChange={setTick} />
              <Choice kind="switch" label="Tell me when someone answers" on={flip} onChange={setFlip} />
              <Choice label="Disabled, ticked" on onChange={none} disabled />
              <Choice kind="switch" label="Disabled, off" on={false} onChange={none} disabled />
              <div className="mt-3">
                <Choices
                  label="Whose tips"
                  value={who}
                  onChange={setWho}
                  options={[
                    ['all', 'Everyone'],
                    ['follow', 'People I follow', 'Quieter, and more to your taste'],
                  ]}
                />
              </div>
            </div>
          </Demo>
        </div>
        <States name="Checkbox">
          <Choice label="Been there" on={false} onChange={none} />
        </States>
        <States name="Switch">
          <Choice kind="switch" label="On" on onChange={none} />
        </States>
      </Family>
      <Family title="Getting around">
        <Demo name="Tabs">
          <Tabs
            label="Example tabs"
            value={tab}
            onChange={setTab}
            items={[
              ['one', 'They say', 12],
              ['two', 'Collections', 3],
              ['three', 'Questions', 0],
            ]}
          />
        </Demo>
        <States
          name="Filter chip"
          off={<Chip aria-disabled>Closed</Chip>}
          extra={[
            [
              'Selected',
              <Chip key="s" on={chip} onClick={() => setChip(!chip)}>
                Breakfast
              </Chip>,
            ],
          ]}
        >
          <Chip>Breakfast</Chip>
        </States>
        <Demo name="Bottom navigation" text="Glass, for the foot of a phone. This page uses it on small screens.">
          <Nav kind="bottom" label="Example bottom navigation" at={at} items={STOPS.slice(0, 4)} className="max-w-90" />
        </Demo>
        <Demo name="Sidebar navigation">
          <Nav kind="side" label="Example sidebar" at={at} items={STOPS} className="max-w-60 rounded-tile p-2" />
        </Demo>
        <Demo name="Breadcrumbs">
          <Nav
            kind="crumbs"
            label="Example breadcrumbs"
            at="x"
            items={[
              { id: 'a', label: 'Collections', href: '#design-components' },
              { id: 'x', label: 'Slow Sunday', href: '#design-components' },
            ]}
          />
        </Demo>
      </Family>
      <Family title="Content">
        <Demo name="Cards">
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
            {(['surface', 'raised', 'sunken', 'peach', 'blue', 'orange'] as const).map((on) => (
              <Card key={on} on={on}>
                <p className="title text-lg first-letter:uppercase">{on}</p>
                <p className="mt-1 text-[15px] text-muted-foreground">Quiet text still reads.</p>
              </Card>
            ))}
          </div>
        </Demo>
        <Demo name="Badges">
          <div className="flex flex-wrap gap-2">
            {(['neutral', 'primary', 'secondary', 'accent', 'success', 'warning', 'danger'] as const).map((x) => (
              <Badge key={x} tone={x}>
                {
                  {
                    neutral: 'Draft',
                    primary: 'New',
                    secondary: 'Following',
                    accent: 'Weekend',
                    success: 'Open now',
                    warning: 'Check hours',
                    danger: 'Closed',
                  }[x]
                }
              </Badge>
            ))}
          </div>
        </Demo>
        <Demo name="Avatars">
          <div className="flex items-center gap-3">
            {s.people.slice(0, 5).map((p, i) => (
              <Avatar key={p.id} who={p} size={[64, 52, 44, 36, 28][i]} />
            ))}
          </div>
        </Demo>
        <Demo name="Tooltip, popover, menu, dialog and sheet">
          <div className="flex flex-wrap gap-2.5">
            <Pop
              kind="tooltip"
              trigger={
                <Button look="outline" icon aria-label="Share">
                  <ShareFatIcon size={20} aria-hidden />
                </Button>
              }
            >
              Share
            </Pop>
            <Pop
              kind="popover"
              trigger={
                <Button look="outline">
                  <InfoIcon size={20} aria-hidden />
                  Why this?
                </Button>
              }
            >
              <p className="font-semibold">Picked for you</p>
              <p className="mt-1 text-[15px] text-muted-foreground">
                You like filter coffee, and three people you follow have been.
              </p>
            </Pop>
            <Pop
              kind="menu"
              trigger={
                <Button look="outline" icon aria-label="More">
                  <DotsThreeIcon size={24} aria-hidden />
                </Button>
              }
              items={[
                { label: 'Edit', icon: PencilSimpleIcon, onPick: () => say('Edit') },
                { label: 'Not available', icon: EyeIcon, onPick: none, disabled: true },
                {
                  label: 'Delete',
                  icon: TrashIcon,
                  onPick: () => say('Nothing was deleted, this is an example'),
                  danger: true,
                },
              ]}
            />
            <Confirm
              trigger={<Button look="outline" />}
              label="Dialog"
              title="Delete this collection?"
              action="Delete it"
              onConfirm={() => say('Nothing was deleted, this is an example')}
            >
              People who saved it will lose it too.
            </Confirm>
            <Button look="outline" onClick={() => setSheet(true)}>
              Sheet
            </Button>
          </div>
          {sheet && (
            <Sheet
              open
              onClose={() => setSheet(false)}
              title="A sheet"
              footer={
                <Button className="w-full" onClick={() => setSheet(false)}>
                  Done
                </Button>
              }
            >
              <p>It rises from the bottom on a phone, and sits in the middle on a wide screen.</p>
            </Sheet>
          )}
        </Demo>
      </Family>
      <Family title="Feedback">
        <Demo name="Toast">
          <div className="flex flex-wrap gap-2.5">
            <Button look="outline" onClick={() => say('Saved to your places')}>
              Plain
            </Button>
            <Button look="outline" onClick={() => say('Post deleted', { label: 'Undo', run: none })}>
              With an action
            </Button>
          </div>
        </Demo>
        <Demo name="Alerts">
          <div className="grid gap-2.5 lg:grid-cols-2">
            <Note title="Sample progress">These numbers are made up.</Note>
            <Note tone="success" title="Your question is up">
              People in HSR will see it first.
            </Note>
            <Note tone="warning" title="Hours may have changed">
              Last checked two months ago.
            </Note>
            <Note
              tone="danger"
              title="That didn't go through"
              action={
                <Button small look="outline">
                  Try again
                </Button>
              }
            >
              Everything you wrote is still here.
            </Note>
          </div>
        </Demo>
        <Demo name="Progress">
          <div className="grid max-w-90 gap-3">
            {[0.12, 0.5, 1].map((x) => (
              <Bar key={x} part={x} label={`${x * 100}%`} />
            ))}
          </div>
        </Demo>
        <Demo name="Skeleton">
          <div aria-busy="true" className="grid max-w-90 gap-3">
            <div className="flex items-center gap-3">
              <Skeleton className="size-10 shrink-0" />
              <Skeleton className="flex-1" />
            </div>
            <Skeleton className="h-28 rounded-tile" />
            <Skeleton className="w-2/3" />
          </div>
        </Demo>
        <Demo name="Empty state">
          <Empty
            title="Nothing saved yet"
            text="Save a place and it waits for you here."
            action={<Button>Find somewhere</Button>}
          />
        </Demo>
      </Family>
    </>
  )
}

// ---- in the app
const DOTS: Cat[] = ['breakfast', 'south', 'cafes', 'coffee', 'meals', 'western', 'bakery', 'dessert', 'street', 'pubs']
function InApp() {
  const s = useStore(),
    [cat, setCat] = useState<Cat | ''>(''),
    [active, setActive] = useState<string | undefined>('mtr'),
    [up, setUp] = useState(false),
    [kept, setKept] = useState(false),
    places = useMemo(() => s.places.filter((p) => !cat || p.cats.includes(cat)), [s.places, cat]),
    at = s.places.find((p) => p.id === active)
  const round = 'press grid size-13 shrink-0 place-items-center rounded-full glass-float text-foreground'
  return (
    <>
      <Section
        title="Map, markers and floating controls"
        text="Food stays the loudest thing. The street map sits back in warm neutrals, orange marks only the place you chose, and glass is for whatever floats: thin on bars and buttons, thicker where there are words to read."
      >
        <div className="relative isolate h-110 overflow-hidden rounded-[28px] inset-ring inset-ring-border">
          <CityMap
            className="size-full"
            places={places}
            active={active}
            onPick={setActive}
            quiet
            pad={{ t: 70, b: 90 }}
            tag={
              at && (
                <span className="flex w-max items-baseline gap-2 rounded-ctl bg-foreground px-4 py-2 text-background shadow-float">
                  <span className="title text-[17px]">{at.name}</span>
                </span>
              )
            }
          />
          <div className="absolute inset-x-4 bottom-4 z-30 flex items-center gap-2.5">
            <button type="button" aria-label="Add" className={round}>
              <PlusIcon size={25} aria-hidden />
            </button>
            <span className="flex h-13 flex-1 items-center gap-2.5 rounded-ctl glass-frost px-4.5 text-[17px] font-medium">
              <MagnifyingGlassIcon size={22} aria-hidden />
              Search or explore
            </span>
            <button type="button" aria-label="Where I am" className={round}>
              <NavigationArrowIcon size={24} weight="fill" aria-hidden className="text-interactive" />
            </button>
          </div>
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
          {DOTS.map((k) => (
            <li key={k} className="flex items-center gap-2 text-[15px]">
              <span
                className="size-4 rounded-full border-2 border-paper shadow-float"
                style={{ background: `var(--kind-${k})` }}
              />
              {CATS[k]}
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Filters">
        <div className="flex flex-wrap gap-2">
          <Chip on={!cat} onClick={() => setCat('')}>
            Everything
          </Chip>
          {(['breakfast', 'cafes', 'meals', 'dessert', 'pubs'] as Cat[]).map((k) => (
            <Chip key={k} on={cat === k} onClick={() => setCat(cat === k ? '' : k)}>
              {CATS[k]}
            </Chip>
          ))}
        </div>
      </Section>
      <Section title="A recommendation" text="Voting and saving pop, then settle into blue.">
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="p-5">
            <p className="flex items-center gap-2.5">
              <Avatar who={s.person('sneha')} size={40} />
              <span className="font-semibold">Sneha Kulkarni</span>
              <LevelMark id="sneha" />
            </p>
            <div className="field-orange mt-3 grid h-44 place-items-center rounded-tile">
              <span className="block size-40">
                <Dish kind="idli" />
              </span>
            </div>
            <div className="mt-3.5 flex items-baseline justify-between gap-3">
              <h3 className="display text-[26px]">Veena Stores</h3>
              <Been been />
            </div>
            <p className="voice mt-2">Two idlis, extra chutney, eat standing on the pavement.</p>
            <div className="mt-2 flex items-center gap-5">
              <Helpful on={up} n={18 + +up} mine={false} what="Veena Stores" onPress={() => setUp(!up)} />
              <Act
                on={kept}
                label="Save Veena Stores"
                onClick={() => setKept(!kept)}
                className={kept ? 'text-interactive' : ''}
              >
                <span key={String(kept)} className={kept ? 'drop' : ''}>
                  <HeartIcon size={22} weight={kept ? 'fill' : 'bold'} aria-hidden />
                </span>
                {kept ? 'Saved' : 'Save'}
              </Act>
            </div>
          </Card>
          <div className="grid content-start gap-5">
            {s.places.slice(0, 3).map((p) => (
              <PlaceRow key={p.id} p={p} />
            ))}
          </div>
        </div>
      </Section>
      <Section
        title="Food Passport"
        text="Stamps use the brand's pale steps on paper, in both themes. Progress is always blue."
      >
        <div className="grid gap-6 md:grid-cols-2">
          <div className="flex items-end gap-4">
            {(['indiranagar', 'coffee', 'trail'] as const).map((x, i) => (
              <StampArt key={x} id={x} at={Date.now()} named className={cn('w-26', i % 2 ? 'rotate-2' : '-rotate-2')} />
            ))}
            <StampArt id="gem" className="w-22" />
          </div>
          <Card className="flex items-center gap-4">
            <Art name="level-3" className="h-13 w-17 shrink-0" />
            <div className="flex-1">
              <p className="title text-xl">Hidden Gem Hunter</p>
              <span className="mt-2 flex gap-1">
                <Bar part={0.8} label="Places" className="flex-1" />
                <Bar part={1} label="Areas" className="flex-1" />
                <Bar part={0.4} label="Kinds" className="flex-1" />
              </span>
              <p className="mt-1.5 text-[15px] text-muted-foreground">Eat at 15 different places, 12 so far</p>
            </div>
          </Card>
        </div>
      </Section>
    </>
  )
}

// ---- contrast
function Contrast() {
  const { read, probes } = useRead()
  const got = (p: Pair, theme: 'light' | 'dark') => {
    const a = read(p.ink, theme),
      b = read(p.on, theme)
    return p.glass
      ? Math.min(
          ...[17, 255].map((u) => {
            const under = over(
              b,
              [u, u, u].map((x) => x * DIM[theme]),
            )
            return contrast(over(a, under), under)
          }),
        )
      : contrast(a, b)
  }
  const all = Object.values(PAIRS).flat(),
    fails = all.flatMap((p) =>
      (['light', 'dark'] as const).filter((t) => got(p, t) < p.min).map((t) => `${p.what} in ${t}`),
    )
  const Cell = ({ p, theme }: { p: Pair; theme: 'light' | 'dark' }) => {
    const n = got(p, theme),
      ok = n >= p.min
    return (
      <td className="py-2 pr-2">
        <span className="flex gap-x-2.5 gap-y-1 max-sm:flex-col sm:items-center">
          <span
            data-shade={theme}
            aria-hidden
            className="grid h-9 w-12 shrink-0 place-items-center rounded-[10px] text-lg font-semibold inset-ring inset-ring-border"
            style={{ background: css(p.on), color: css(p.ink) }}
          >
            {p.min === 3 ? <span className="size-4 rounded-full border-[3px] border-current" /> : 'Aa'}
          </span>
          <span
            className={cn('flex items-center gap-1 font-semibold tabular-nums', ok ? 'text-success' : 'text-danger')}
          >
            {ok ? (
              <CheckCircleIcon size={18} weight="fill" aria-hidden />
            ) : (
              <XCircleIcon size={18} weight="fill" aria-hidden />
            )}
            {n.toFixed(2)}
            <span className="sr-only">{ok ? 'passes' : 'fails'}</span>
          </span>
        </span>
      </td>
    )
  }
  const Table = ({ rows, last }: { rows: (Pair & { instead?: string })[]; last?: boolean }) => (
    <div className="overflow-x-auto">
      <table className="w-full table-fixed border-collapse text-left">
        <thead className="text-[15px] text-muted-foreground">
          <tr>
            <th className="w-[42%] pb-1.5 font-medium">Pair</th>
            <th className="w-[13%] pb-1.5 font-medium max-sm:hidden">Needs</th>
            <th className="pb-1.5 font-medium">{last ? 'Measured' : 'Light'}</th>
            <th className="pb-1.5 font-medium">{last ? 'We use' : 'Dark'}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border border-t border-border">
          {rows.map((p) => (
            <tr key={p.what}>
              <th scope="row" className="py-2 pr-3 font-medium">
                {p.what}
              </th>
              <td className="tabular-nums max-sm:hidden">{p.min}</td>
              <Cell p={p} theme="light" />
              {last ? <td className="text-[15px]">{p.instead}</td> : <Cell p={p} theme="dark" />}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
  return (
    <>
      {probes}
      <Section
        title="Measured contrast"
        text="Worked out in your browser just now, from the live tokens. 4.5 is the WCAG AA line for words, 3 for icons and edges. This covers colour pairs only: it is not a full accessibility audit."
      >
        <Note
          tone={fails.length ? 'danger' : 'success'}
          title={
            fails.length ? `${fails.length} of ${all.length * 2} checks fail` : `All ${all.length * 2} checks pass`
          }
        >
          {fails.length ? fails.join('. ') : `${all.length} pairs, in light and in dark.`}
        </Note>
      </Section>
      {Object.entries(PAIRS).map(([g, rows]) => (
        <Section
          key={g}
          title={g}
          text={
            g === 'Over the map'
              ? 'Glass is measured with near-black and with white behind it, and the worse result is shown.'
              : undefined
          }
        >
          <Table rows={rows} />
        </Section>
      ))}
      <Section
        title="Turned down"
        text="These were tried or suggested, and don't reach the line. They're here so they don't come back."
      >
        <Table rows={REJECTED} last />
      </Section>
    </>
  )
}

const STOPS = [
  { id: 'colour', label: 'Colour', icon: PaletteIcon, href: '#design-colour' },
  { id: 'tokens', label: 'Tokens', icon: StackIcon, href: '#design-tokens' },
  { id: 'components', label: 'Components', icon: SquaresFourIcon, href: '#design-components' },
  { id: 'app', label: 'In the app', icon: MapPinIcon, href: '#design-app' },
  { id: 'contrast', label: 'Contrast', icon: EyeIcon, href: '#design-contrast' },
]
const VIEW: Record<string, () => ReactNode> = {
  colour: Colour,
  tokens: Tokens,
  components: Components,
  app: InApp,
  contrast: Contrast,
}
export default function Design({ at }: { at: string }) {
  const id = at in VIEW ? at : 'colour',
    View = VIEW[id],
    shade = useShade(),
    box = useRef<HTMLDivElement>(null)
  useStates()
  useEffect(() => {
    box.current?.scrollTo(0, 0)
  }, [id])
  return (
    <div ref={box} className="@container h-full overflow-y-auto bg-background text-foreground">
      <div className="mx-auto flex max-w-330 lg:gap-10 lg:px-8">
        <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col gap-6 self-start border-r border-sidebar-border bg-sidebar py-8 pr-4 pl-4 lg:flex">
          <a href="#home" className="inline-flex items-center gap-2 font-semibold text-interactive hover:underline">
            <ArrowLeftIcon size={18} aria-hidden />
            Back to Tindi
          </a>
          <Nav kind="side" label="Design system" items={STOPS} at={id} />
        </aside>
        <main className="min-w-0 flex-1 px-5 pt-6 pb-36 lg:px-0 lg:pt-8 lg:pb-20">
          <Nav
            kind="crumbs"
            label="Where you are"
            at="here"
            items={[
              { id: 'home', label: 'Tindi', href: '#home' },
              { id: 'ds', label: 'Design system', href: '#design-colour' },
              { id: 'here', label: STOPS.find((x) => x.id === id)!.label, href: '' },
            ]}
          />
          <div className="mt-3 mb-10 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <h1 className="display text-[44px] sm:text-[64px]">Campaign Room</h1>
            <Choice
              kind="switch"
              label="Dark theme"
              on={shade === 'dark'}
              onChange={(v) => setShade(v ? 'dark' : 'light')}
            />
          </div>
          <View key={id} />
        </main>
      </div>
      <Nav
        kind="bottom"
        label="Design system"
        items={STOPS}
        at={id}
        className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 mx-auto max-w-110 lg:hidden"
      />
    </div>
  )
}
