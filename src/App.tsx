import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { IconContext } from '@phosphor-icons/react'
import { MotionConfig, motion, useMotionValue, useTransform } from 'motion/react'
import { StoreProvider, useRoute, useStore } from './lib/store'
import { Composer } from './components/Composer'
import { halfOf, RouteSheet, TOP, type Snap } from './components/RouteSheet'
import { Sheets } from './components/Sheets'
import { Toasts } from './components/ui'
import { AskPage, ListPage, PlacePage, RecPage } from './screens/Detail'
import { Buzz } from './screens/Buzz'
import { Explore } from './screens/Explore'
import { Home } from './screens/Home'
import { Enter } from './screens/Enter'
import { LIVE } from './lib/live'
import { Onboard } from './screens/Onboard'
import { MapHome } from './screens/MapHome'
import { Activity, Lists, Profile, Saved } from './screens/You'
import { Nav, TABS } from './components/Nav'
import { Passport, Reveal } from './components/progress'

const Design = lazy(() => import('./design/Page'))

/* The map is home. Every other page is a sheet over it, and the map always shows what the sheet is about. */
type Page = [label: string, prefer: Snap, view: (id: string) => ReactNode]
const PAGES: Record<string, Page> = {
  buzz: ['Buzzing around town', 'half', () => <Buzz />],
  asks: ['Asks', 'full', () => <Home />],
  explore: ['Discover', 'full', () => <Explore />],
  saved: ['Saved', 'full', () => <Saved />],
  lists: ['Collections', 'full', () => <Lists />],
  activity: ['Activity', 'full', () => <Activity />],
  passport: ['Food Passport', 'full', () => <Passport />],
  profile: ['Your profile', 'full', () => <Profile id="you" />],
  ask: ['Question', 'half', (id) => <AskPage id={id} />],
  rec: ['Recommendation', 'half', (id) => <RecPage id={id} />],
  place: ['Place', 'half', (id) => <PlacePage id={id} />],
  list: ['Collection', 'half', (id) => <ListPage id={id} />],
  person: ['Person', 'half', (id) => <Profile id={id} />],
}

function useWindow() {
  const read = () => ({ vh: window.innerHeight, wide: window.innerWidth >= 1024 }),
    [w, set] = useState(read)
  useEffect(() => {
    const f = () =>
      set((o) => {
        const n = read()
        return n.vh === o.vh && n.wide === o.wide ? o : n
      })
    addEventListener('resize', f)
    return () => removeEventListener('resize', f)
  }, [])
  return w
}

function Shell() {
  const r = useRoute(),
    s = useStore(),
    { vh, wide } = useWindow(),
    open = r.page in PAGES,
    key = r.page + '-' + r.id
  const y = useMotionValue(window.innerHeight + 20),
    [snap, setSnap] = useState<Snap>('half'),
    [kept, setKept] = useState<typeof r | null>(open ? r : null),
    [away, setAway] = useState(false)
  if (open && (kept?.page !== r.page || kept.id !== r.id)) setKept(r)
  // how many sheets deep we are, so Back only shows when there is somewhere to go back to
  const trail = useRef<string[]>([]),
    t = trail.current
  if (!open) trail.current = []
  else if (t[t.length - 2] === key) t.pop()
  else if (t[t.length - 1] !== key) t.push(key)
  useEffect(() => {
    if (s.preview && !open) s.setPreview(null)
  }, [open])

  // pulling a sheet all the way up pushes the map back, like a card on a table
  const up = useTransform(y, [TOP, halfOf(vh)], [1, 0], { clamp: true }),
    scale = useTransform(up, [0, 1], [1, 0.93]),
    radius = useTransform(up, [0, 1], [0, 30]),
    dim = useTransform(up, [0, 1], [0, 0.45]),
    drop = useTransform(up, [0, 1], [0, 12])
  const covered = open && !wide && snap === 'full',
    gone = useCallback(() => setKept(null), [])
  const page = kept && PAGES[kept.page]
  return (
    <div className="relative h-full overflow-hidden bg-surface-sunken">
      <motion.div
        inert={covered}
        className="absolute inset-0 origin-top overflow-hidden"
        style={wide ? undefined : { scale, borderRadius: radius, y: drop }}
      >
        <MapHome
          onBusy={setAway}
          route={open ? r : { page: 'home', id: '' }}
          sheet={open}
          snap={snap}
          wide={wide}
          vh={vh}
        />
        {!wide && (
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-0 z-50 bg-paper-ink"
            style={{ opacity: dim }}
          />
        )}
      </motion.div>
      <Nav at={open ? r.page : 'home'} wide={wide} off={away || (!wide && open && !TABS.includes(r.page))} />
      {LIVE && r.page === 'enter' ? <Enter key={r.id} token={r.id} /> : <Onboard home={r.page === 'home'} />}
      {kept && page && (
        <RouteSheet
          id={kept.page + kept.id}
          label={page[0]}
          open={open}
          tab={TABS.includes(kept.page)}
          prefer={page[1]}
          wide={wide}
          vh={vh}
          y={y}
          depth={t.length}
          onSnap={setSnap}
          onGone={gone}
        >
          <div key={kept.page + kept.id}>{page[2](kept.id)}</div>
        </RouteSheet>
      )}
    </div>
  )
}

/** The design system has a page of its own at #design, with nothing of the app behind it. */
function Root() {
  const r = useRoute()
  return r.page === 'design' ? (
    <Suspense fallback={<div className="h-full bg-background" />}>
      <Design at={r.id} />
    </Suspense>
  ) : (
    <>
      <Shell />
      <Composer />
    </>
  )
}

export default function App() {
  return (
    <IconContext.Provider value={{ weight: 'bold' }}>
      <MotionConfig reducedMotion="user">
        <StoreProvider>
          <Toasts>
            <Root />
            <Sheets />
            <Reveal />
          </Toasts>
        </StoreProvider>
      </MotionConfig>
    </IconContext.Provider>
  )
}
