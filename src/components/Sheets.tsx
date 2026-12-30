import {
  BowlFoodIcon,
  CaretRightIcon,
  CheckIcon,
  CopyIcon,
  EyeIcon,
  InfoIcon,
  LinkSimpleIcon,
  MoonIcon,
  PlusIcon,
  SmileyIcon,
  SunIcon,
  SwatchesIcon,
  UserCircleIcon,
  type Icon,
} from '@phosphor-icons/react'
import { go, plural, say, useStore } from '../lib/store'
import { ListCover } from './posts'
import { LIVE, reason } from '../lib/live'
import { setShade, useShade } from '../lib/shade'
import { LevelSheet, StampSheet } from './progress'
import type { StampId } from '../game/rules'
import { Confirm } from './controls'
import { Button, Chip, Sheet } from './ui'

const framed = (() => {
  try {
    return window.self !== window.top
  } catch {
    return true
  }
})()
const copy = (text: string, done: string) =>
  navigator.clipboard.writeText(text).then(
    () => say(done),
    () => say('Your browser blocked copying. Select the text and copy it instead'),
  )

function Share({ to, close }: { to: string; close: () => void }) {
  const s = useStore(),
    [kind, id] = [to.slice(0, to.indexOf('-')), to.slice(to.indexOf('-') + 1)]
  const l = kind === 'list' ? s.lists.find((x) => x.id === id) : undefined,
    a = kind === 'ask' ? s.asks.find((x) => x.id === id) : undefined,
    r = kind === 'rec' ? s.recs.find((x) => x.id === id) : undefined,
    p = kind === 'place' ? s.places.find((x) => x.id === id) : undefined
  const tip =
    p && s.recs.filter((x) => x.place === p.id).sort((x, y) => Number(y.been) - Number(x.been) || y.up - x.up)[0]
  const text = l
    ? [
        l.title,
        l.desc,
        '',
        ...l.items.map((i, n) => {
          const p = s.place(i.place)
          return `${n + 1}. ${p.name}, ${p.area}${i.note ? '\n   ' + i.note : ''}`
        }),
        '',
        s.person(l.by).name === 'You' ? 'Made on Tindi' : 'Collected by ' + s.person(l.by).name,
      ]
        .filter((x, i, xs) => x || xs[i - 1])
        .join('\n')
    : a
      ? a.title + '\n\nKnow a place? Answer on Tindi.'
      : r
        ? `${s.place(r.place).name}, ${s.place(r.place).area}\n${r.text}\n\n${s.person(r.by).name}, on Tindi`
        : p
          ? [
              `${p.name}, ${p.spot === p.area ? p.area : p.spot + ', ' + p.area}`,
              ...(tip ? [tip.text, '', `${s.person(tip.by).name}, on Tindi`] : ['', 'Found on Tindi']),
            ].join('\n')
          : ''
  return (
    <div className="grid gap-4">
      <div
        className="max-h-64 overflow-y-auto rounded-tile card p-4 whitespace-pre-wrap"
        tabIndex={0}
        aria-label="Message to share"
      >
        {text}
      </div>
      <div className="grid gap-2">
        <Button onClick={() => copy(text, 'Copied. Paste it anywhere')}>
          <CopyIcon size={20} aria-hidden />
          Copy as a message
        </Button>
        {!framed && (
          <Button look="outline" onClick={() => copy(location.href.split('#')[0] + '#' + to, 'Link copied')}>
            <LinkSimpleIcon size={20} aria-hidden />
            Copy link
          </Button>
        )}
        {s.joined && !LIVE && (
          <Button
            look="outline"
            onClick={() => {
              s.patch(() => ({ joined: false }))
              close()
              go(to)
            }}
          >
            <EyeIcon size={20} aria-hidden />
            See it as someone without an account
          </Button>
        )}
      </div>
      {framed && (
        <p className="meta">Short links like tindi/… need a hosted version. For now, share it as a message.</p>
      )}
    </div>
  )
}

function Collect({ placeId, close }: { placeId: string; close: () => void }) {
  const s = useStore(),
    mine = s.lists.filter((l) => l.by === 'you')
  return (
    <div className="grid gap-2 pb-2">
      {mine.map((l) => {
        const on = l.items.some((i) => i.place === placeId)
        return (
          <button
            key={l.id}
            type="button"
            aria-pressed={on}
            onClick={async () => {
              if (on && l.items.length < 3) return say('A collection needs at least two places')
              try {
                await s.putList(
                  {
                    title: l.title,
                    desc: l.desc,
                    photo: l.photo,
                    items: on ? l.items.filter((i) => i.place !== placeId) : [...l.items, { place: placeId, note: '' }],
                  },
                  l.id,
                )
                say(on ? 'Removed from ' + l.title : 'Added to ' + l.title)
              } catch (e) {
                say(reason(e))
              }
            }}
            className="flex items-center gap-3 rounded-tile p-1.5 pr-3 text-left hover:bg-accent"
          >
            <span className="h-14 w-18 shrink-0 overflow-hidden rounded-tile">
              <ListCover l={l} className="h-14 bg-field-blue" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="title block truncate text-lg">{l.title}</span>
              <span className="meta">{plural(l.items.length, 'place')}</span>
            </span>
            {on ? <CheckIcon size={22} aria-hidden className="text-interactive" /> : <PlusIcon size={22} aria-hidden />}
          </button>
        )
      })}
      {!mine.length && (
        <p className="mb-2 text-muted-foreground">
          You don't have a collection yet. Start one with {s.place(placeId).name}.
        </p>
      )}
      <Button
        look={mine.length ? 'outline' : 'primary'}
        onClick={() => {
          close()
          s.openComposer({ kind: 'list', placeId })
        }}
      >
        <PlusIcon size={20} aria-hidden />
        New collection
      </Button>
    </div>
  )
}

const WORKS = [
  'A profile, a food character with a mood you pick, and food questions that change your map, picks and suggestions',
  'Asking, recommending, collections, comments, votes, follows, saves and visits',
  'Search, filters, spelling mistakes and old place names',
  'Duplicate checks for places and questions',
  'The map: drag, pinch, swipe the cards to move around, nearest places, spin or shake to pick',
  'Discover: a stack of places to swipe, picked from your answers and the time of day',
  'Buzzing: real places named in public posts on X and in food guides, with links',
  'A Food Passport with stamps, levels and open-ended challenges, worked out from what you really do here',
  'Photo upload and draft keeping',
  'Everything you add, kept in this browser only',
]
const NOT = [
  'Other people. Everyone else here is invented, along with their levels and how many found them helpful, and nobody can find your own tips helpful yet',
  'Your passport lives in this browser, so someone who knows how could change it. The server that checks it is written and tested, but not running',
  'Buzzing is a one-time snapshot. It does not refresh, and it cannot read Instagram or Reddit',
  'Accounts, a shared database and live notifications',
  'Short public links and link previews',
  'Reporting, blocking and moderation',
  'Google photos open on Google Maps. They can only show inside Tindi once it has a website of its own',
  'Food models stand in for members\u2019 photos',
  'Place details are samples and map pins are approximate. Check them before launch',
]
function Proto({ close }: { close: () => void }) {
  const s = useStore()
  const see = (p: 'loading' | 'empty' | 'error') => {
    s.setPreview(p)
    close()
    go('asks')
  }
  return (
    <div className="grid gap-6">
      <section>
        <h3 className="title text-lg">Works now</h3>
        <ul className="mt-1.5 grid list-disc gap-1 pl-5">
          {WORKS.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className="title text-lg">Placeholder for now</h3>
        <ul className="mt-1.5 grid list-disc gap-1 pl-5">
          {NOT.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className="title mb-2.5 text-lg">Look at a state</h3>
        <div className="flex flex-wrap gap-2">
          <Chip onClick={() => see('loading')}>Feed loading</Chip>
          <Chip onClick={() => see('empty')}>Feed empty</Chip>
          <Chip onClick={() => see('error')}>Feed error</Chip>
          <Chip on={s.failNext} onClick={() => s.setFailNext(!s.failNext)}>
            Make my next post fail
          </Chip>
          <Chip
            onClick={() => {
              s.patch(() => ({ joined: false }))
              close()
              go('list-l1')
            }}
          >
            Signed-out visitor
          </Chip>
          <Chip onClick={s.restart}>Welcome screens</Chip>
          <Chip onClick={s.fill}>Fill with sample activity</Chip>
        </div>
      </section>
      <section>
        <h3 className="title text-lg">See progress later on</h3>
        <p className="mt-0.5 mb-2.5 text-muted-foreground">
          Made-up histories, played through the real rules. Your own passport isn't touched.
        </p>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['first', 'First few days'],
              ['regular', 'After ten days'],
              ['seasoned', 'After two months'],
            ] as const
          ).map(([k, t]) => (
            <Chip
              key={k}
              on={s.show === k}
              onClick={() => {
                s.setShow(s.show === k ? null : k)
                if (s.show !== k) {
                  close()
                  go('profile')
                }
              }}
            >
              {t}
            </Chip>
          ))}
        </div>
      </section>
      <div className="flex flex-wrap gap-2">
        <Button
          look="outline"
          onClick={() => {
            close()
            go('design')
          }}
        >
          <SwatchesIcon size={20} aria-hidden />
          Design system
        </Button>
        <Reset />
      </div>
    </div>
  )
}
function Reset() {
  const s = useStore()
  return (
    <Confirm
      trigger={<Button look="outline" />}
      label="Reset the prototype"
      title="Reset the prototype?"
      action="Delete and reset"
      onConfirm={s.reset}
    >
      This deletes everything you added in this browser. It can't be undone.
    </Confirm>
  )
}

/** Everything about you and how Tindi looks, out of the way of your profile. */
function Settings() {
  const s = useStore(),
    dark = useShade() === 'dark'
  const rows: [Icon, string, () => void][] = [
    ...(s.joined
      ? ([
          [UserCircleIcon, 'Change your character', () => s.setSheet({ kind: 'edit', id: 'look' })],
          [SmileyIcon, 'Change your mood', () => s.setSheet({ kind: 'edit', id: 'mood' })],
          [BowlFoodIcon, 'What you like to eat', () => s.setSheet({ kind: 'edit', id: 'taste' })],
        ] as [Icon, string, () => void][])
      : []),
    [
      dark ? SunIcon : MoonIcon,
      dark ? 'Switch to light mode' : 'Switch to dark mode',
      () => setShade(dark ? 'light' : 'dark'),
    ],
    [InfoIcon, LIVE ? 'Account' : 'About this prototype', () => s.setSheet({ kind: 'proto' })],
  ]
  return (
    <ul className="-mx-2 pb-2">
      {rows.map(([I, t, run]) => (
        <li key={t}>
          <button
            type="button"
            onClick={run}
            className="flex h-15 w-full items-center gap-4 rounded-tile px-3 text-left text-[18px] font-medium hover:bg-accent"
          >
            <I size={24} aria-hidden />
            {t}
            <CaretRightIcon size={17} aria-hidden className="ml-auto text-muted-foreground" />
          </button>
        </li>
      ))}
    </ul>
  )
}

/** Live version: your account, and what Tindi does with it. */
function Account({ close }: { close: () => void }) {
  const s = useStore(),
    a = s.account
  return (
    <div className="grid gap-6">
      {a && (
        <section>
          <h3 className="title text-lg">Signed in as</h3>
          <p className="mt-1 break-all">{a.email}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button look="outline" onClick={s.signOut}>
              Sign out
            </Button>
            <Erase />
          </div>
        </section>
      )}
      <section>
        <h3 className="title text-lg">Good to know</h3>
        <ul className="mt-1.5 grid list-disc gap-1 pl-5">
          <li>Everything you post is public. Your email, your saves and your food answers are only for you.</li>
          <li>Visits are what people tell us. We don't check that anyone was there.</li>
          <li>Map pins and place details can be wrong. Check before a long trip.</li>
          <li>See something off? Use the flag under any post. Three reports hide it until we've looked.</li>
          <li>Nobody can pay to be recommended here.</li>
        </ul>
      </section>
      {!a && (
        <Button
          onClick={() => {
            close()
            s.setSheet({ kind: 'join' })
          }}
        >
          Join Tindi
        </Button>
      )}
    </div>
  )
}
const Erase = () => (
  <Confirm
    trigger={<Button look="outline" />}
    label="Delete my account"
    title="Delete your account?"
    action="Delete everything"
    onConfirm={useStore().erase}
  >
    Your character, posts, photos, comments and Food Passport go for good. This can't be undone.
  </Confirm>
)
const WHYS = {
  spam: 'Advertising or spam',
  unkind: 'Unkind or unsafe',
  untrue: "It isn't true",
  other: 'Something else',
}
function Report({ to, close }: { to: string; close: () => void }) {
  const s = useStore(),
    i = to.indexOf('-')
  return (
    <>
      <p className="mb-4 text-muted-foreground">The person who posted won't know it was you.</p>
      <ul className="grid gap-2">
        {Object.entries(WHYS).map(([k, t]) => (
          <li key={k}>
            <Button
              look="outline"
              className="h-13 w-full justify-start"
              onClick={() => {
                close()
                void s.report(to.slice(0, i), to.slice(i + 1), k)
              }}
            >
              {t}
            </Button>
          </li>
        ))}
      </ul>
    </>
  )
}
/** For admins: what people have flagged. */
export function Reported() {
  const s = useStore(),
    rows = s.account?.reports ?? []
  if (!rows.length) return null
  return (
    <section className="mt-6" aria-labelledby="flagged">
      <h2 id="flagged" className="title mb-3 text-xl">
        Reported posts
      </h2>
      <ul className="grid gap-2.5">
        {rows.map((r) => (
          <li key={r.ref} className="rounded-tile card p-4">
            <p className="meta">
              {r.who} · {plural(r.n, 'report')} · {r.reasons.map((x) => WHYS[x as keyof typeof WHYS]).join(', ')}
            </p>
            <p className="mt-1 line-clamp-4">{r.text || 'A photo or a visit with no words'}</p>
            <div className="mt-3 flex gap-2">
              <Button small onClick={() => s.settle(r, true)}>
                Remove it
              </Button>
              <Button small look="outline" onClick={() => s.settle(r, false)}>
                Keep it
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Sheets() {
  const s = useStore(),
    x = s.sheet,
    close = () => s.setSheet(null)
  if (!x) return null
  if (x.kind === 'share')
    return (
      <Sheet open onClose={close} title="Share">
        <Share to={x.id!} close={close} />
      </Sheet>
    )
  if (x.kind === 'collect')
    return (
      <Sheet open onClose={close} title="Add to a collection">
        <Collect placeId={x.id!} close={close} />
      </Sheet>
    )
  if (x.kind === 'join' || x.kind === 'edit') return null
  if (x.kind === 'settings')
    return (
      <Sheet open onClose={close} title="Settings">
        <Settings />
      </Sheet>
    )
  if (x.kind === 'progress') return <LevelSheet close={close} />
  if (x.kind === 'stamp') return <StampSheet key={x.id} id={x.id as StampId} close={close} />
  if (x.kind === 'report')
    return (
      <Sheet open onClose={close} title="What's wrong with it?">
        <Report to={x.id!} close={close} />
      </Sheet>
    )
  if (LIVE)
    return (
      <Sheet open onClose={close} title={s.account ? 'Your account' : 'About Tindi'}>
        <Account close={close} />
      </Sheet>
    )
  return (
    <Sheet open onClose={close} title="About this prototype">
      <Proto close={close} />
    </Sheet>
  )
}
