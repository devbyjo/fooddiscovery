import { useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeftIcon, CheckIcon, ShuffleIcon, XIcon } from '@phosphor-icons/react'
import { cn } from '../lib/cn'
import { TALKED } from '../lib/buzz'
import { AREAS, INTENTS, PRICE, type Area, type DishKind, type Intent } from '../lib/data'
import { buzz } from '../lib/feel'
import { another, AVATARS, EVERYONE, EVERY_MOOD, MOODS, nameOf, PLAIN, readLook, type Look } from '../lib/look'
import { LIVE, reason } from '../lib/live'
import { plural, useStore } from '../lib/store'
import { alike, answered, because, DIETS, DISH, HEAT, lineFor, NO_TASTE, picks, type Taste } from '../lib/taste'
import { Art, Dish, TINT } from '../components/Art'
import { Character } from '../components/Character'
import { Picture, PlaceMeta } from '../components/posts'
import { Avatar, Button, Chip, Field, Pane } from '../components/ui'

type Step = 'mail' | 'hello' | 'shape' | 'mood' | 'name' | 'food' | 'how' | 'where' | 'plate'
type Mode = 'first' | 'join' | 'quick' | 'look' | 'mood' | 'taste'
/** The same steps serve the first visit, joining halfway through something, and editing later. */
const STEPS: Record<Mode, Step[]> = {
  first: ['hello', 'shape', 'mood', 'name', 'food', 'how', 'where', 'plate'],
  join: ['shape', 'mood', 'name', 'food', 'how', 'where', 'plate'],
  quick: ['shape', 'name'],
  look: ['shape', 'mood', 'name'],
  mood: ['mood'],
  taste: ['food', 'how', 'where'],
}
// On the web, setting up ends with an email address, so the character has an account to live in
if (LIVE) {
  STEPS.first.push('mail')
  STEPS.join.push('mail')
  STEPS.quick.push('mail')
}
const FIELD: Record<Step, string> = {
  mail: 'var(--field-peach)',
  hello: 'var(--field-blue)',
  shape: 'var(--field-sky)',
  mood: 'var(--field-sky)',
  name: 'var(--field-sky)',
  food: 'var(--field-peach)',
  how: 'var(--field-peach)',
  where: 'var(--field-sand)',
  plate: 'var(--field-blue)',
}
const FOODS = (Object.keys(DISH) as DishKind[]).filter((d) => d !== 'cake')
const REACT = ['Phew, thank you.', 'Nice and gentle.', 'Bring it on.', 'My tongue! Worth it.']
type Draft = { look: Look; name: string; line: string; areas: Area[]; eats: Taste }

export function Onboard({ home }: { home: boolean }) {
  const s = useStore(),
    k = s.sheet?.kind
  const unnamed = LIVE && !!s.account && !s.onboarded // signed in, but never finished a character
  const mode: Mode | undefined = unnamed
    ? 'join'
    : LIVE && s.status === 'loading'
      ? undefined
      : k === 'join'
        ? s.sheet!.then
          ? 'quick'
          : 'join'
        : k === 'edit'
          ? s.sheet!.id === 'taste'
            ? 'taste'
            : s.sheet!.id === 'mood'
              ? 'mood'
              : 'look'
          : !s.onboarded && !s.toured && home && !s.composer
            ? 'first'
            : undefined
  return mode ? <Flow key={mode + unnamed} mode={mode} /> : null
}

function Flow({ mode }: { mode: Mode }) {
  const s = useStore(),
    [known] = useState(!!s.account),
    steps = known ? STEPS[mode].filter((x) => x !== 'mail') : STEPS[mode], // fixed for the whole visit, even if signing in happens elsewhere meanwhile
    fresh = mode !== 'look' && mode !== 'mood' && mode !== 'taste',
    then = s.sheet?.then
  const [i, setI] = useState(0),
    step = steps[i],
    last = i === steps.length - 1
  const [d, setD] = useState<Draft>(() => {
    const kept = fresh ? (s.drafts.onboard as Partial<Draft> | undefined) : undefined
    return {
      name: s.me.name === 'You' ? '' : s.me.name,
      line: s.me.taste,
      areas: s.onboarded ? s.me.areas : [],
      eats: s.me.eats ?? NO_TASTE,
      ...kept,
      look: readLook(kept?.look) ?? readLook(s.me.look) ?? PLAIN,
    }
  })
  const popup = useRef<HTMLDivElement>(null),
    [err, setErr] = useState(''),
    [follow, setFollow] = useState<string[]>([]),
    [ate, setAte] = useState<DishKind>(),
    [mail, setMail] = useState(''),
    [back, setBack] = useState(false),
    [sent, setSent] = useState(false),
    [busy, setBusy] = useState(false)
  const up = (x: Partial<Draft>) => {
    const n = { ...d, ...x }
    setD(n)
    setErr('')
    if (fresh) s.draft('onboard', n)
  }
  const eat = (x: Partial<Taste>) => up({ eats: { ...d.eats, ...x } }),
    wear = (x: Partial<Look>) => {
      buzz(6)
      up({ look: { ...d.look, ...x } })
    }
  const leave = () => (mode === 'first' ? s.tour() : s.setSheet(null))
  const made = () => ({
    name: d.name.trim() || s.me.name,
    taste: d.line.trim() || lineFor(d.eats),
    areas: d.areas,
    look: d.look,
    eats: d.eats,
  })
  const finish = () => {
    const run = then
    s.finish(made(), follow, mode)
    if (run && !LIVE) setTimeout(run, 60)
  }
  const post = async () => {
    if (busy) return
    setBusy(true)
    setErr('')
    try {
      await s.signIn(mail.trim(), back ? undefined : { ...made(), ...(follow.length ? { follow } : {}) })
      setSent(true)
    } catch (e) {
      setErr(reason(e))
    }
    setBusy(false)
  }
  const next = () => {
    if (step === 'mail') return void post()
    if (step === 'name' && !d.name.trim()) return setErr('Add a name so people know who is talking.')
    buzz(10)
    if (last) finish()
    else setI(i + 1)
  }
  const toggle = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x])
  const n = steps.filter((x) => x !== 'hello' && x !== 'plate' && x !== 'mail'),
    at = (n as Step[]).indexOf(step),
    optional = ['food', 'how', 'where'].includes(step) && fresh

  const says =
    step === 'mail'
      ? sent
        ? 'Off it goes!'
        : back
          ? 'Welcome back!'
          : 'Nearly there!'
      : step === 'name'
        ? d.name.trim()
          ? `Hi, I'm ${d.name.trim().split(' ')[0]}!`
          : 'And you are?'
        : step === 'food'
          ? ate
            ? `${DISH[ate]}? Same.`
            : 'So, what are we eating?'
          : step === 'how'
            ? d.eats.heat === undefined
              ? 'How hot?'
              : REACT[d.eats.heat]
            : step === 'where'
              ? d.areas.length
                ? `See you in ${d.areas[d.areas.length - 1].replace('Central Bengaluru', 'town')}!`
                : 'Where shall we go?'
              : ''

  const body: Record<Step, () => ReactNode> = {
    mail: () =>
      sent ? (
        <div role="status">
          <Title sub={`We sent a link to ${mail.trim()}. Open it on this device and you're in.`}>
            Check your email
          </Title>
          <p className="text-muted-foreground">
            It works once, for the next 20 minutes. Nothing there? Look in spam, or send another.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button look="outline" onClick={post}>
              {busy ? 'Sending…' : 'Send another'}
            </Button>
            <Button
              look="outline"
              onClick={() => {
                setSent(false)
                setErr('')
              }}
            >
              Use a different address
            </Button>
          </div>
          {err && (
            <p role="alert" className="mt-3 text-danger">
              {err}
            </p>
          )}
        </div>
      ) : (
        <>
          <Title
            sub={
              back
                ? 'We\u2019ll send you a link to get back in.'
                : 'We\u2019ll send a link that keeps your character safe. No password.'
            }
          >
            {back ? 'Welcome back' : 'Where should we send your link?'}
          </Title>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              void post()
            }}
          >
            <Field
              label="Email"
              type="email"
              big
              value={mail}
              onText={(v) => {
                setMail(v)
                setErr('')
              }}
              error={err}
              maxLength={200}
              autoFocus
              id="me-mail"
            />
          </form>
          <p className="meta mt-4">Nobody on Tindi sees your address. We only use it to sign you in.</p>
        </>
      ),
    hello: () => (
      <>
        <Dialog.Title className="display text-[36px] text-balance @xl:text-[44px]">
          Good food, from people who live here
        </Dialog.Title>
        <p className="mt-3 text-lg text-muted-foreground">
          Ask Bengaluru where to eat. Start with a character, then tell it what you like.
        </p>
      </>
    ),
    shape: () => (
      <>
        <Title
          sub={mode === 'quick' ? 'Two quick steps, then we carry on where you were.' : 'You can change it any time.'}
        >
          Pick your character
        </Title>
        <ul aria-label="Characters" className="grid grid-cols-5 gap-2 @xl:gap-2.5">
          {EVERYONE.map((id) => (
            <li key={id}>
              <button
                type="button"
                aria-label={AVATARS[id]}
                aria-pressed={d.look.id === id}
                onClick={() => wear({ id })}
                className={cn(TILE, 'p-1', d.look.id === id ? PICKED : 'card')}
              >
                <Character look={{ id, mood: d.look.mood }} className="w-full" />
              </button>
            </li>
          ))}
          <li>
            <Shuffle onClick={() => wear({ id: another(EVERYONE, d.look.id) })} />
          </li>
        </ul>
      </>
    ),
    mood: () => (
      <>
        <Title sub="Swap it whenever you feel like it.">Pick a mood</Title>
        <ul aria-label="Moods" className="grid grid-cols-4 gap-2 @xl:gap-2.5">
          {EVERY_MOOD.map((mood) => (
            <li key={mood}>
              <button
                type="button"
                aria-pressed={d.look.mood === mood}
                onClick={() => wear({ mood })}
                className={cn(TILE, 'p-1.5 pb-2', d.look.mood === mood ? PICKED : 'card')}
              >
                <Character look={{ ...d.look, mood }} className="w-full" />
                <span className="mt-1 block text-[13px] leading-tight font-semibold max-[359px]:text-[12px] @xl:text-[15px]">
                  {MOODS[mood]}
                </span>
              </button>
            </li>
          ))}
          <li>
            <Shuffle onClick={() => wear({ mood: another(EVERY_MOOD, d.look.mood) })} />
          </li>
        </ul>
      </>
    ),
    name: () => (
      <>
        <Title sub={mode === 'look' ? undefined : 'This sits next to everything you ask or recommend.'}>
          {mode === 'look' ? 'Your name' : 'What should people call you?'}
        </Title>
        <div className="grid gap-5">
          <Field
            label="Name"
            big
            value={d.name}
            onText={(name) => up({ name })}
            error={err}
            maxLength={40}
            autoFocus
            id="me-name"
          />
          {mode !== 'quick' && (
            <Field
              label="A line about your taste"
              value={d.line}
              onText={(line) => up({ line })}
              placeholder="Filter coffee, strong. Dosa, crisp."
              hint={fresh ? "Leave it empty and we'll write one from your answers" : undefined}
              maxLength={80}
              id="me-taste"
            />
          )}
          {fresh && !LIVE && (
            <p className="meta">
              This is a prototype. No real account is created, and your name stays in this browser.
            </p>
          )}
        </div>
      </>
    ),
    food: () => (
      <>
        <Title sub="Pick as many as you like. Three is a good start.">What do you crave most?</Title>
        <ul className="grid grid-cols-3 gap-2.5 @xl:grid-cols-4">
          {FOODS.map((f) => {
            const on = d.eats.likes.includes(f)
            return (
              <li key={f}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    buzz(8)
                    if (!on) setAte(f)
                    eat({ likes: toggle(d.eats.likes, f) })
                  }}
                  className={cn(
                    'press relative block w-full rounded-[20px] p-1.5 pb-2.5 text-center text-on-field',
                    on && 'ring-[3px] ring-foreground ring-offset-2 ring-offset-background',
                  )}
                  style={{ background: TINT[f] }}
                >
                  <span className="block h-19 px-1">
                    <Dish kind={f} />
                  </span>
                  <span className="title mt-1 block text-[15px] leading-tight">{DISH[f]}</span>
                  {on && (
                    <span className="pop absolute -top-1.5 -right-1.5 grid size-7 place-items-center rounded-full bg-foreground text-background">
                      <CheckIcon size={16} aria-hidden />
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </>
    ),
    how: () => (
      <>
        <Title>How do you like it?</Title>
        <Group label="What do you eat?">
          <div className="flex flex-wrap gap-2">
            {keys(DIETS).map((x) => (
              <Chip key={x} on={d.eats.diet === x} onClick={() => eat({ diet: d.eats.diet === x ? undefined : x })}>
                {DIETS[x]}
              </Chip>
            ))}
          </div>
        </Group>
        <div className="mt-7">
          <label htmlFor="heat" className="flex items-baseline justify-between gap-3 font-semibold">
            How much chilli?
            <span className={cn('font-normal', d.eats.heat === undefined && 'text-muted-foreground')}>
              {d.eats.heat === undefined ? 'Slide to choose' : HEAT[d.eats.heat]}
            </span>
          </label>
          <input
            id="heat"
            type="range"
            min={0}
            max={3}
            step={1}
            value={d.eats.heat ?? 1}
            aria-valuetext={d.eats.heat === undefined ? 'Not chosen' : HEAT[d.eats.heat]}
            onChange={(e) => {
              buzz(10)
              eat({ heat: +e.target.value })
            }}
            onPointerUp={(e) => d.eats.heat === undefined && eat({ heat: +e.currentTarget.value })}
            className="heat mt-4 w-full"
          />
        </div>
        {d.eats.diet && d.eats.diet !== 'all' && (
          <p className="meta mt-6">
            We'll keep meat-first places out of your picks. Always check with the kitchen, because Tindi doesn't know
            every menu.
          </p>
        )}
      </>
    ),
    where: () => (
      <>
        <Title>Where, and who with?</Title>
        <div className="grid gap-6">
          <Group label="Your side of town">
            <div className="flex flex-wrap gap-2">
              {AREAS.map((a) => (
                <Chip key={a} on={d.areas.includes(a)} onClick={() => up({ areas: toggle(d.areas, a) })}>
                  {a}
                </Chip>
              ))}
            </div>
          </Group>
          <Group label="Usually eating">
            <div className="flex flex-wrap gap-2">
              {(Object.keys(INTENTS) as Intent[])
                .filter((x) => x !== 'budget')
                .map((x) => (
                  <Chip key={x} on={d.eats.with.includes(x)} onClick={() => eat({ with: toggle(d.eats.with, x) })}>
                    {WHO[x]}
                  </Chip>
                ))}
            </div>
          </Group>
          <Group label="Happy to spend">
            <div className="flex gap-2">
              {([1, 2, 3] as const).map((b) => (
                <Chip
                  key={b}
                  on={d.eats.budget === b}
                  onClick={() => eat({ budget: d.eats.budget === b ? undefined : b })}
                >
                  <span className="font-bold">{PRICE[b]}</span> {['Easy', 'Middling', 'Special'][b - 1]}
                </Chip>
              ))}
            </div>
          </Group>
        </div>
      </>
    ),
    plate: () => (
      <Plate
        d={d}
        follow={follow}
        onFollow={(id) => {
          buzz(8)
          setFollow(toggle(follow, id))
        }}
      />
    ),
  }
  const big = step === 'hello' || step === 'shape' || step === 'mood',
    label =
      step === 'mail'
        ? sent
          ? 'Look around meanwhile'
          : busy
            ? 'Sending…'
            : 'Send my link'
        : step === 'hello'
          ? 'Make your character'
          : step === 'plate'
            ? last
              ? 'Open my map'
              : 'Save my character'
            : last
              ? mode === 'quick'
                ? 'Join Tindi'
                : 'Save'
              : 'Next'
  return (
    <Dialog.Root open onOpenChange={(o) => !o && leave()}>
      <Dialog.Portal>
        <Dialog.Popup
          ref={popup}
          initialFocus={step === 'name' ? undefined : popup}
          data-sheet
          tabIndex={-1}
          className="fixed inset-0 z-55 flex flex-col overflow-hidden bg-background text-foreground outline-none lg:flex-row"
        >
          <div
            className={cn(
              'relative shrink-0 overflow-hidden text-on-field transition-colors lg:h-full lg:w-[46%]',
              step === 'hello' ? 'h-[54dvh]' : big ? 'h-[40dvh]' : 'h-[31dvh]',
            )}
            style={{ background: FIELD[step] }}
          >
            <div className="absolute inset-x-0 top-0 z-10 flex items-center gap-3 px-3 pt-[max(10px,env(safe-area-inset-top))]">
              {i > 0 ? (
                <button
                  type="button"
                  aria-label="Back"
                  onClick={() => {
                    setErr('')
                    setSent(false)
                    if (back) {
                      setBack(false)
                      setI(0)
                    } else setI(i - 1)
                  }}
                  className="press grid size-11 shrink-0 place-items-center rounded-full glass-float text-foreground"
                >
                  <ArrowLeftIcon size={21} aria-hidden />
                </button>
              ) : mode !== 'first' ? (
                <button
                  type="button"
                  aria-label="Close"
                  onClick={leave}
                  className="press grid size-11 shrink-0 place-items-center rounded-full glass-float text-foreground"
                >
                  <XIcon size={21} aria-hidden />
                </button>
              ) : (
                <span className="pt-1 pl-1">
                  <Art name="logo" alt="Tindi" className="h-10 w-auto" />
                </span>
              )}
              {at >= 0 && n.length > 1 && (
                <span
                  role="progressbar"
                  aria-label="Setting up"
                  aria-valuemin={1}
                  aria-valuemax={n.length}
                  aria-valuenow={at + 1}
                  aria-valuetext={`Step ${at + 1} of ${n.length}`}
                  className="mx-auto flex w-full max-w-50 gap-1.5"
                >
                  {n.map((x, j) => (
                    <span
                      key={x}
                      className={cn('h-2 flex-1 rounded-full', j <= at ? 'bg-on-field' : 'bg-on-field/20')}
                    />
                  ))}
                </span>
              )}
              {optional ? (
                <button
                  type="button"
                  onClick={() => setI(i + 1)}
                  className="press h-11 shrink-0 rounded-full px-3 font-semibold"
                >
                  Skip
                </button>
              ) : (
                at >= 0 && <span className="size-11 shrink-0" />
              )}
            </div>
            {step === 'hello' ? (
              <Crowd />
            ) : (
              <div className="absolute inset-0 grid place-items-end justify-center pb-9 lg:pb-6">
                {step === 'plate' &&
                  d.eats.likes.slice(0, 5).map((f, j) => (
                    <span
                      key={f}
                      aria-hidden
                      className="pop absolute size-16 @xl:size-24"
                      style={
                        {
                          '--i': j * 4,
                          left: `${[5, 76, 13, 70, 42][j]}%`,
                          top: `${[34, 30, 64, 64, 14][j]}%`,
                        } as CSSProperties
                      }
                    >
                      <Dish kind={f} />
                    </span>
                  ))}
                <motion.div
                  key={step + d.look.id + d.look.mood}
                  initial={{ scaleY: 0.88, scaleX: 1.08, y: 6 }}
                  animate={{ scaleY: 1, scaleX: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 13 }}
                  style={{ transformOrigin: '50% 100%' }}
                  className={cn('relative', says && 'mr-[19vw] lg:mr-24')}
                >
                  <span aria-hidden className="ground absolute bottom-[1%] left-1/2 h-[7%] w-[70%] -translate-x-1/2" />
                  <Character
                    big
                    stand
                    look={d.look}
                    alt={`Your character: ${nameOf(d.look)}`}
                    className={big ? 'size-[30dvh] lg:size-[52dvh]' : 'size-[21dvh] lg:size-[46dvh]'}
                  />
                  {says && (
                    <AnimatePresence mode="popLayout">
                      <motion.span
                        key={says}
                        role="status"
                        initial={{ scale: 0.3, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 460, damping: 20 }}
                        className="shout absolute bottom-[56%] left-[80%] block w-max max-w-34 -rotate-3 rounded-[18px] rounded-bl-[5px] bg-surface px-3.5 py-2.5 text-[16px] text-interactive shadow-float lg:max-w-50 lg:text-[20px]"
                        style={{ transformOrigin: '0 100%' }}
                      >
                        {says}
                      </motion.span>
                    </AnimatePresence>
                  )}
                </motion.div>
              </div>
            )}
          </div>
          <div
            className={cn(
              'relative z-10 flex min-h-0 flex-1 flex-col rounded-t-[28px] lg:mt-0 lg:justify-center lg:rounded-none',
              step === 'hello' ? '-mt-20' : '-mt-6',
            )}
          >
            <Pane lip={step === 'hello' ? 46 : 80} deep={100} by={84} />
            <motion.div
              key={step}
              initial={{ x: 26, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              className="relative @container min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-6 pb-4 lg:mx-auto lg:w-full lg:max-w-145 lg:flex-none lg:px-8"
            >
              {body[step]()}
            </motion.div>
            <div className="relative shrink-0 px-5 pt-2 pb-[max(14px,env(safe-area-inset-bottom))] lg:mx-auto lg:w-full lg:max-w-145 lg:px-8">
              <Button
                className="h-13 w-full text-lg"
                aria-disabled={busy}
                onClick={step === 'mail' && sent ? leave : next}
              >
                {label}
              </Button>
              {step === 'hello' && (
                <div className="mt-1 flex">
                  <button type="button" onClick={leave} className="press h-11 flex-1 rounded-ctl font-semibold">
                    Look around first
                  </button>
                  {LIVE && (
                    <button
                      type="button"
                      onClick={() => {
                        setBack(true)
                        setI(steps.indexOf('mail'))
                      }}
                      className="press h-11 flex-1 rounded-ctl font-semibold"
                    >
                      I have a character
                    </button>
                  )}
                </div>
              )}
              {LIVE && !known && i === 0 && step !== 'hello' && (
                <button
                  type="button"
                  onClick={() => {
                    setBack(true)
                    setI(steps.indexOf('mail'))
                  }}
                  className="press mt-1 h-11 w-full rounded-ctl font-semibold"
                >
                  I already have a character
                </button>
              )}
            </div>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T)[]
const WHO: Record<Intent, string> = {
  solo: 'On my own',
  date: 'With a date',
  family: 'With parents',
  group: 'With a big group',
  work: 'With a laptop',
  budget: 'Under ₹300',
}
const Title = ({ children, sub }: { children: string; sub?: string }) => (
  <div className="mb-5">
    <Dialog.Title className="display text-[30px] text-balance @xl:text-[36px]">{children}</Dialog.Title>
    {sub && <p className="mt-1.5 text-muted-foreground">{sub}</p>}
  </div>
)
const Group = ({ label, children }: { label: string; children: ReactNode }) => (
  <fieldset className="m-0 min-w-0 border-0 p-0">
    <legend className="mb-2.5 p-0 font-semibold">{label}</legend>
    {children}
  </fieldset>
)

// the ring and the card edge are both shadows, so a picked tile swaps one for the other
const TILE = 'press block w-full rounded-[18px] text-center',
  PICKED = 'bg-card ring-[3px] ring-foreground ring-offset-2 ring-offset-background'
/** The last tile in a set: picks for you. */
const Shuffle = ({ onClick }: { onClick: () => void }) => (
  <button
    type="button"
    aria-label="Surprise me"
    onClick={onClick}
    className="press grid size-full place-items-center rounded-[18px] bg-muted text-foreground"
  >
    <ShuffleIcon size={24} aria-hidden />
  </button>
)

/** Everyone together on the welcome screen, back row first, each in a different mood. */
const CROWD: Look[][] = [
  [
    { id: 'coffee', mood: 'wink' },
    { id: 'broccoli', mood: 'default' },
    { id: 'boba', mood: 'happy' },
    { id: 'avocado', mood: 'default' },
    { id: 'fries', mood: 'excited' },
  ],
  [
    { id: 'grapes', mood: 'cool' },
    { id: 'bao', mood: 'sleepy' },
    { id: 'pizza', mood: 'cool' },
    { id: 'donut', mood: 'surprised' },
  ],
  [
    { id: 'croissant', mood: 'wink' },
    { id: 'chilli', mood: 'cool' },
    { id: 'burger', mood: 'happy' },
    { id: 'egg', mood: 'excited' },
    { id: 'sushi', mood: 'default' },
  ],
]
const Crowd = () => (
  <div
    aria-hidden
    className="absolute inset-x-0 bottom-15 mx-auto flex h-[calc(100%-122px)] max-w-150 flex-col justify-between px-1 lg:bottom-[12%] lg:h-[66%]"
  >
    {CROWD.map((row, r) => (
      <div key={r} className="flex min-h-0 flex-1 items-end justify-center">
        {row.map((look, i) => (
          <span
            key={look.id}
            className="pop -mx-[1%] block aspect-square w-[21.5%]"
            style={{ '--i': r * 4 + i, transformOrigin: '50% 100%' } as CSSProperties}
          >
            <Character big stand look={look} className="size-full" />
          </span>
        ))}
      </div>
    ))}
  </div>
)

function Plate({ d, follow, onFollow }: { d: Draft; follow: string[]; onFollow: (id: string) => void }) {
  const s = useStore(),
    known = answered(d.eats) || d.areas.length > 0,
    first = d.name.trim().split(' ')[0]
  const list = useMemo(() => {
    const got = picks(s.places, d.eats, d.areas).map((x) => ({ p: x.p, line: because(x.why) }))
    return got.length
      ? got
      : TALKED.slice(0, 3).map((x) => ({ p: s.place(x.id), line: `Named in ${plural(x.hits.length, 'post')} on X` }))
  }, [])
  const people = useMemo(() => alike(s.people, d.eats, d.areas).slice(0, 3), [])
  return (
    <>
      <Title
        sub={
          known
            ? 'Picked from what you told us. It gets better as you save and visit.'
            : 'You can answer the food questions any time from your profile.'
        }
      >{`${first ? first + ', start' : 'Start'} here`}</Title>
      <ul className="grid gap-2.5">
        {list.map(({ p, line }) => (
          <li key={p.id} className="flex items-center gap-3.5 rounded-tile card p-2.5">
            <Picture place={p} className="h-17 w-22 shrink-0" />
            <div className="min-w-0">
              <p className="title text-lg">{p.name}</p>
              <PlaceMeta p={p} className="block truncate" />
              <p className="text-[15px] font-semibold text-interactive">{line}</p>
            </div>
          </li>
        ))}
      </ul>
      {people.length > 0 && (
        <h2 className="title mt-7 mb-3 text-xl">{known ? 'People with your taste' : 'A few people to follow'}</h2>
      )}
      <ul className="grid gap-3.5">
        {people.map(({ p, both }) => (
          <li key={p.id} className="flex items-center gap-3">
            <Avatar who={p} size={48} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{p.name}</p>
              <p className="meta">{both.length ? both.slice(0, 2).join(', ') : p.area}</p>
            </div>
            <Button
              small
              look={follow.includes(p.id) ? 'outline' : 'secondary'}
              aria-pressed={follow.includes(p.id)}
              aria-label={`Follow ${p.name}`}
              onClick={() => onFollow(p.id)}
            >
              {follow.includes(p.id) ? 'Following' : 'Follow'}
            </Button>
          </li>
        ))}
      </ul>
    </>
  )
}
