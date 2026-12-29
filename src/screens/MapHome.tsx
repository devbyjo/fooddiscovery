import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Menu } from '@base-ui/react/menu'
import { BellIcon, BookmarkSimpleIcon, CaretDownIcon, CheckIcon, ForkKnifeIcon, MagnifyingGlassIcon, MinusIcon, NavigationArrowIcon, PlusIcon, XIcon } from '@phosphor-icons/react'
import { cn } from '../lib/cn'
import { AREAS, CATS, INTENTS, KIND, MAP_KINDS, type Area, type Cat, type DishKind, type Intent, type Person, type Place } from '../lib/data'
import { buzz, calm, onShake } from '../lib/feel'
import { OPENED, TALKED } from '../lib/buzz'
import { AREA_AT, areaAt, far, km, locate, pin, type XY } from '../lib/geo'
import { findPlaces } from '../lib/guess'
import { LIVE } from '../lib/live'
import { LOOKS } from '../lib/look'
import { answered, match } from '../lib/taste'
import { go, plural, useStore } from '../lib/store'
import { CityMap, type MapHandle, type Said } from '../components/CityMap'
import { Art, Dish, Plate } from '../components/Art'
import { Face } from '../components/Character'
import { Ring } from '../components/progress'
import { Machine } from '../components/Machine'
import { halfOf, type Snap } from '../components/RouteSheet'
import { Avatar, Button, Chip, Sheet } from '../components/ui'
import { strength } from './Detail'
import { useDidYouGo, useNotices } from './You'

type Route = { page: string; id: string }
const DOCK: Record<Cat, [string, DishKind]> = { breakfast: ['Breakfast', 'dosa'], cafes: ['Cafes', 'latte'], meals: ['Meals', 'biryani'], dessert: ['Dessert', 'sundae'], western: ['Burgers', 'burger'], bakery: ['Bakery', 'croissant'], street: ['Street food', 'chaat'], pubs: ['Pubs', 'beer'], south: ['South Indian', 'idli'], coffee: ['Coffee', 'pourover'] }
const float = 'press pointer-events-auto grid shrink-0 place-items-center rounded-full glass-float text-foreground'
const Round = ({ label, onClick, children, on, className }: { label: string; onClick?: () => void; children: ReactNode; on?: boolean; className?: string }) => <button type="button" aria-label={label} onClick={onClick} className={cn(float, 'size-13', on && 'border-transparent solid solid-primary', className)}>{children}</button>
const Dot = ({ n }: { n: number }) => <span className="solid solid-primary pop absolute -top-0.5 -right-0.5 grid h-5.5 min-w-5.5 place-items-center rounded-full px-1 text-[13px] leading-none font-bold tabular-nums">{n}<span className="sr-only"> new</span></span>

/** What it says when the reels stop. */
const Burst = ({ name }: { name: string }) => <span className="pointer-events-none grid -rotate-4 justify-items-center"><span className="pop strip relative z-10 text-[42px]">Go here!</span><span className="pop shout -mt-1.5 max-w-72 truncate rounded-[12px] bg-surface px-4 pt-3 pb-2 text-[20px] text-foreground shadow-float" style={{ '--i': 5 } as CSSProperties}>{name}</span></span>

export function MapHome({ route, sheet, snap, wide, vh }: { route: Route; sheet: boolean; snap: Snap; wide: boolean; vh: number }) {
  const s = useStore(), map = useRef<MapHandle>(null), f = s.filters, you = s.you
  const [people, setPeople] = useState(false), [turn, setTurn] = useState<'' | 'out' | 'in'>(''), [asking, setAsking] = useState<{ why?: string } | null>(null), [goto, setGoto] = useState(false), [tapping, setTapping] = useState(false), [busy, setBusy] = useState(false), [mid, setMid] = useState<XY & { k: number }>()
  const cat = f.cat as Cat | undefined, good = f.good as Intent | undefined, news = useNotices().fresh + useDidYouGo().length

  // ---- what stands on the map: whatever the open sheet is about, or everything that passes the filters
  const base = useMemo(() => s.places.filter((p) => pin(p) && (!f.area || p.area === f.area) && (!f.saved || s.isSaved('place', p.id)) && (!good || p.good.includes(good))), [s.places, s.saved, s.joined, f.area, f.saved, good])
  const count = (k: Cat) => base.filter((p) => p.cats.includes(k)).length
  // places that suit you get the big stickers, and the machine leans their way
  const eats = s.me.eats, tuned = s.joined && (answered(eats) || s.me.areas.length > 0), fit = useCallback((p: Place) => (tuned ? Math.max(0, match(p, eats ?? { likes: [], with: [] }, s.me.areas).score) : 0), [tuned, eats, s.me.areas])
  const { shown, active, numbered } = useMemo(() => {
    const heat = (p: Place) => s.recs.filter((r) => r.place === p.id).reduce((n, r) => n + 1 + r.upBeen / 20, 0) + fit(p) * 1.5, q = f.q?.trim()
    const hits = q ? findPlaces(q, s.places, 20) : undefined, all = (hits?.length ? hits : base).filter((p) => !cat || p.cats.includes(cat)).sort((a, b) => heat(b) - heat(a))
    const some = (ids: string[], numbered = false) => ({ shown: [...new Set(ids)].map((x) => s.place(x)).filter((p) => pin(p)), active: undefined as string | undefined, numbered })
    const { page, id } = route
    if (page === 'list') { const l = s.lists.find((x) => x.id === id); if (l) return some(l.items.map((i) => i.place), true) }
    if (page === 'buzz') return some([...TALKED, ...OPENED].map((x) => x.id))
    if (page === 'ask') { const r = some(s.recs.filter((x) => x.askId === id).map((x) => x.place)); if (r.shown.length) return r }
    if (page === 'person') { const r = some(s.places.filter((p) => s.beenTo(p.id).includes(id)).map((p) => p.id)); if (r.shown.length) return r }
    const at = page === 'place' ? id : page === 'rec' ? s.recs.find((r) => r.id === id)?.place : undefined, one = at && s.places.find((p) => p.id === at)
    return { shown: one && !all.includes(one) ? [one, ...all] : all, active: at, numbered: false }
  }, [route, base, cat, f.q, s.recs, s.lists, s.places, s.visits, s.been, fit])
  const eaten = useMemo(() => Object.fromEntries(s.places.map((p) => [p.id, s.beenTo(p.id).map((x) => s.person(x)).sort((a, b) => Number(s.following.includes(b.id)) - Number(s.following.includes(a.id)))])) as Record<string, Person[]>, [s.places, s.recs, s.visits, s.been, s.following])
  const words = useCallback((p: Place): Said | undefined => { const r = s.recs.filter((x) => x.place === p.id && x.by !== 'you').sort((a, b) => strength(b) - strength(a))[0]; return r && { who: s.person(r.by), text: r.text } }, [s.recs])

  // ---- the camera follows the sheet
  const half = sheet && !wide && snap === 'half', pad = useMemo(() => ({ t: sheet ? (wide ? 90 : 112) : 84, b: wide ? 110 : sheet ? vh - halfOf(vh) : 120, l: wide && sheet ? 448 : 0 }), [sheet, wide, vh])
  const subject = `${route.page}-${route.id}|${cat ?? ''}|${good ?? ''}|${f.area ?? ''}|${f.saved ?? ''}|${f.q ?? ''}`, last = useRef(''), settled = useRef(false)
  useEffect(() => {
    if (last.current === subject) return; const first = !last.current, was = last.current; last.current = subject
    if (first && !sheet) return
    const t = setTimeout(() => {
      const at = active && pin(s.place(active)); if (at) return map.current?.go(at, 1.25)
      if (['list', 'ask', 'person', 'buzz'].includes(route.page)) return map.current?.fit(shown.map((p) => pin(p)!))
      if (was.split('|').slice(1).join() !== subject.split('|').slice(1).join() && shown.length) map.current?.fit(shown.map((p) => pin(p)!))
    }, first ? 140 : 0)
    return () => clearTimeout(t)
  }, [subject, pad])
  useEffect(() => { settled.current = true }, [])
  const start = useMemo(() => ({ at: you ?? AREA_AT[s.me.areas[0] ?? 'Indiranagar'] ?? AREA_AT.Indiranagar, k: wide ? 1.15 : 0.95 }), [])
  const spot = useMemo(() => { if (!mid || mid.k < 0.55) return 'Bengaluru'; if (you && km(mid, you) < 2) return 'Near you'; const [n, at] = Object.entries(AREA_AT).sort((a, b) => km(mid, a[1]) - km(mid, b[1]))[0]; return km(mid, at) < 2.4 ? (n === 'Central Bengaluru' ? 'MG Road' : n) : 'Bengaluru' }, [mid, you])
  const filter = [good && INTENTS[good].label, f.area, f.saved && 'Saved', f.q?.trim() && `“${f.q.trim()}”`].filter(Boolean).join(', ')

  const flip = () => { if (turn) return; buzz([8, 60, 12]); if (calm()) return setPeople(!people); setTurn('out'); setTimeout(() => { setPeople((p) => !p); setTurn('in'); setTimeout(() => setTurn(''), 430) }, 210) }

  const here = (at: XY) => { s.setYou(at); setTapping(false); setAsking(null); setGoto(false); map.current?.fit([at, ...s.places.map((p) => pin(p)).filter((x): x is XY => !!x).sort((a, b) => km(at, a) - km(at, b)).slice(0, 4)]) }
  const find = async () => { if (busy) return; setBusy(true); const r = await locate(); setBusy(false); setGoto(false); if (r.ok) here(r.at); else setAsking({ why: r.why }) }

  // ---- can't decide? tap the machine or shake the phone, and it picks somewhere close
  const [pickup, setPickup] = useState<{ stir: number; hop?: string; wave?: boolean; burst?: boolean; win?: Place }>({ stir: 0 }), rolling = useRef(false), lastPick = useRef(''), listening = useRef(false), rollRef = useRef(() => {})
  const roll = () => {
    if (rolling.current || sheet) return
    const c = you ?? mid ?? start.at, pool = shown.filter((p) => p.id !== lastPick.current).sort((a, b) => km(c, pin(a)!) - km(c, pin(b)!)).slice(0, tuned ? 16 : 9).sort((a, b) => fit(b) - fit(a)).slice(0, tuned ? 6 : 9); if (!pool.length) return
    rolling.current = true; const win = pool[Math.floor(Math.random() * pool.length)]; lastPick.current = win.id
    if (!s.seen.includes('plate')) s.patch((p) => ({ seen: [...p.seen, 'plate'] }))
    if (calm()) { rolling.current = false; return go('place-' + win.id) }
    map.current?.fit(pool.map((p) => pin(p)!), wide ? 330 : 390); buzz([20, 40, 20, 40, 20]); setPickup((x) => ({ stir: x.stir + 1, wave: true, win }))
    let t = 700; const steps = 9
    for (let i = 0; i < steps; i++) { const to = i === steps - 1 ? win.id : pool[(i * 4 + 1) % pool.length].id; setTimeout(() => { buzz(6); setPickup((x) => ({ ...x, hop: to, wave: false })) }, t); t += 70 + i * 22 }
    setTimeout(() => { buzz([30, 30, 60]); setPickup((x) => ({ ...x, burst: true })) }, t + 60)
    setTimeout(() => { rolling.current = false; setPickup((x) => ({ stir: x.stir })); go('place-' + win.id) }, t + 1150)
  }
  rollRef.current = roll
  // introduce the machine once, then get out of the way
  const [hint, setHint] = useState(!s.seen.includes('plate') && s.joined)
  // a fresh profile: go to their side of town and point out the machine
  const was = useRef(s.onboarded); useEffect(() => { if (s.onboarded && !was.current) { const a = s.me.areas[0]; if (a && AREA_AT[a] && !you) map.current?.go(AREA_AT[a], 0.95); if (!s.seen.includes('plate')) { setHint(true); setTimeout(() => setHint(false), 9000) } } was.current = s.onboarded }, [s.onboarded])
  useEffect(() => { if (hint) { const t = setTimeout(() => setHint(false), 9000); return () => clearTimeout(t) } }, [])
  const plate = () => { setHint(false); if (!listening.current) { listening.current = true; void onShake(() => rollRef.current()) } roll() }

  const p = active ? s.places.find((x) => x.id === active) : undefined, dist = p && you && pin(p) ? far(km(you, pin(p)!)).replace('About ', '') : p?.area
  const chrome = !sheet && !tapping, top = chrome || (wide && !tapping), foot = !pickup.win && top, left: CSSProperties = { left: wide && sheet ? 448 : 0 }

  return (
    <div className="relative h-full overflow-hidden bg-(--map-land)">
      <h1 className="sr-only">Tindi, a food map of Bengaluru</h1><p role="status" className="sr-only">{plural(shown.length, 'place')} on the {people ? 'people' : 'food'} map</p>

      <span aria-hidden className="map-sky pointer-events-none absolute inset-x-0 top-0 z-20 h-34" />
      {tapping && <div role="status" className="solid solid-primary absolute inset-x-3 top-[max(12px,env(safe-area-inset-top))] z-30 mx-auto flex max-w-110 items-center gap-3 rounded-ctl py-1.5 pr-1.5 pl-5"><span className="flex-1 font-semibold">Tap where you are</span><Button look="inverse" small onClick={() => setTapping(false)}>Cancel</Button></div>}

      <div inert={!top} data-off={!top || undefined} className="chrome pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 px-4 pt-[max(14px,env(safe-area-inset-top))]" style={{ ...left, '--off': '-14px' } as CSSProperties}>
        <div className="grid justify-items-center gap-2.5">
          <span className="relative"><button type="button" onClick={plate} aria-label="Can't decide? Let the machine pick somewhere for you" className={cn(float, 'size-15')}><span className={cn('block size-15.5 -translate-y-0.5', pickup.wave && 'jiggle')}><Art name="pick" /></span></button>
          </span>
          <Menu.Root modal={false}>
            <Menu.Trigger aria-label={`${people ? 'Showing people. ' : ''}${cat ? `Showing ${CATS[cat]}. Change kind of place` : 'Pick a kind of place'}`} className={cn(float, 'relative size-13')} style={cat ? { background: KIND[cat] } : undefined}>{people && <span aria-hidden className="pop absolute -right-1.5 -bottom-1.5 size-7 rounded-full bg-surface p-0.5 shadow-float"><Face look={LOOKS.farah} /></span>}{cat ? <span className="size-11"><Dish kind={DOCK[cat][1]} /></span> : f.saved ? <BookmarkSimpleIcon size={23} weight="fill" aria-hidden /> : <ForkKnifeIcon size={24} weight="fill" aria-hidden />}</Menu.Trigger>
            <Menu.Portal><Menu.Positioner side="bottom" align="start" sideOffset={8} className="z-50"><Menu.Popup className="menu glass-frost no-bar max-h-[calc(100dvh-170px)] w-58 overflow-y-auto overscroll-contain rounded-[28px] p-1.5 text-foreground outline-none">
              <Menu.CheckboxItem checked={people} onCheckedChange={flip} closeOnClick className={cn('mb-1.5 flex h-14 w-full cursor-pointer items-center gap-3 rounded-[22px] pr-4 pl-1.5 font-semibold outline-none data-highlighted:bg-foreground/8', people && 'bg-secondary-subtle data-highlighted:bg-secondary-subtle')}>
                <span aria-hidden className="flex w-11 shrink-0 justify-center"><span className="size-7"><Face look={LOOKS.farah} /></span><span className="-ml-2.5 size-7"><Face look={LOOKS.karthik} /></span></span>
                <span className="flex-1 leading-5">Who ate where</span>{people && <CheckIcon size={18} weight="bold" aria-hidden />}
              </Menu.CheckboxItem>
              <Menu.Separator className="mx-3 mb-1.5 h-px bg-border" />
              <Menu.RadioGroup value={f.saved ? 'saved' : (cat ?? 'all')} onValueChange={(v: string) => { buzz(8); s.setFilters(v === 'saved' ? { saved: true } : { ...f, saved: undefined, cat: v === 'all' || v === cat ? undefined : v }) }}>
                {[...(cat || f.saved ? ['all'] : []), ...MAP_KINDS, 'saved'].map((k, i) => { const c = k as Cat, kind = k in DOCK, on = kind ? cat === k : k === 'saved' && !!f.saved; return (
                  <Menu.RadioItem key={k} value={k} closeOnClick className={cn('flex h-12.5 w-full cursor-pointer items-center gap-3 rounded-[22px] pr-4 pl-1.5 font-semibold outline-none data-highlighted:bg-foreground/8', on && 'bg-secondary-subtle data-highlighted:bg-secondary-subtle')}>
                    <span className="pop grid size-11 shrink-0 place-items-center" style={{ '--i': i } as CSSProperties}>{kind ? <Dish kind={DOCK[c][1]} /> : k === 'all' ? <XIcon size={22} aria-hidden /> : <BookmarkSimpleIcon size={22} weight="fill" aria-hidden />}</span>
                    <span className="flex-1">{kind ? DOCK[c][0] : k === 'all' ? 'Everything' : 'Saved'}</span>{kind && <span className="font-medium tabular-nums">{count(c)}</span>}
                  </Menu.RadioItem>) })}
              </Menu.RadioGroup></Menu.Popup></Menu.Positioner></Menu.Portal>
          </Menu.Root>
          <button type="button" onClick={() => go('buzz')} aria-label="Buzzing around town: places people are naming outside Tindi" className={cn(float, 'size-13')}><span className="block size-13"><Art name="buzz" /></span></button>
        </div>
        {filter ? <button type="button" onClick={() => s.setFilters({})} className="press solid solid-primary pointer-events-auto mt-1 inline-flex h-13 min-w-0 items-center gap-2 rounded-ctl pr-3.5 pl-5 font-semibold"><span className="truncate">{filter}</span><XIcon size={18} aria-hidden /><span className="sr-only">Clear filters</span></button>
          : hint ? <button type="button" onClick={plate} className="press pop pointer-events-auto relative mt-1 h-13 min-w-0 truncate solid solid-primary rounded-ctl px-4.5 text-[15px] font-semibold">Can't decide? Spin me</button>
          : <button type="button" aria-label={`${spot}. Go somewhere else`} onClick={() => setGoto(true)} className="press title pointer-events-auto mt-1 inline-flex h-13 min-w-0 items-center gap-1.5 rounded-ctl glass-frost pr-4 pl-5 text-[21px] max-[359px]:pr-3 max-[359px]:pl-4 max-[359px]:text-[17px]"><span className="truncate">{spot}</span><CaretDownIcon size={15} weight="bold" aria-hidden className="shrink-0" /></button>}
        {s.joined ? <div className="grid justify-items-center gap-2.5">
          <button type="button" onClick={() => go('profile')} aria-label={s.progress.started ? `Your profile. ${s.progress.name}` : 'Your profile'} className={cn(float, 'relative size-15')}><Avatar who={s.person('you')} size={s.progress.started ? 48 : 54} />{s.progress.started && <Ring part={s.progress.part} />}</button>
          <Round label={news ? `Activity, ${news} new` : 'Activity'} onClick={() => go('activity')} className="relative"><BellIcon size={25} weight="fill" aria-hidden className={news ? 'swing text-primary' : ''} />{news > 0 && <Dot n={news} />}</Round>
        </div> : <Button className="pointer-events-auto mt-1 h-13 px-5.5" onClick={() => s.setSheet({ kind: 'join' })}>Join</Button>}
      </div>

      <div className="map-blur absolute inset-0" data-on={turn === 'out' || undefined}>
        <CityMap ref={map} className="size-full" places={shown} active={active} onPick={(id) => { if (rolling.current) return; if (id) go('place-' + id); else if (sheet && !wide) go('home') }} onMove={(m, k) => setMid({ ...m, k })} you={you} onTap={tapping ? here : undefined} numbered={numbered} start={start} pad={pad}
          people={people && !numbered && !active ? eaten : undefined} words={words} quiet={sheet || tapping || !!turn || rolling.current} stir={pickup.stir} hop={pickup.hop} me={s.me.look}
          tag={p && <span className="flex w-max max-w-66 items-baseline gap-2 rounded-ctl bg-foreground px-4 py-2 text-background shadow-float"><span className="title truncate text-[17px]">{p.name}</span><span className="shrink-0 text-[14px] opacity-80">{dist}</span></span>} />
      </div>

      {pickup.win && <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-40 grid justify-items-center gap-1 pb-[max(18px,env(safe-area-inset-bottom))]" style={left}>
        {pickup.burst ? <Burst name={pickup.win.name} /> : <span className="h-25" />}
        <span className={cn('block', pickup.wave && 'jiggle')}><Machine dish={pickup.win.dish} turn={pickup.stir} /></span>
      </div>}

      {chrome && !shown.length && <div className="absolute inset-x-4 top-1/3 z-30 mx-auto max-w-90 rounded-tile bg-background p-5 text-center shadow-float"><p className="title text-xl">Nothing here matches</p><p className="meta mt-1 mb-4">Clear the filter, or ask. Someone might know.</p><div className="flex justify-center gap-2"><Button onClick={() => s.openComposer({ kind: 'ask' })}>Ask</Button><Button look="outline" onClick={() => s.setFilters({})}>Clear</Button></div></div>}

      <div inert={!foot} data-off={!foot || undefined} className="chrome map-fade pointer-events-none absolute inset-x-0 bottom-0 z-30 px-4 pt-12 pb-[max(6px,env(safe-area-inset-bottom))]" style={{ ...left, '--off': '18px' } as CSSProperties}>
        <div className="relative mx-auto max-w-120">
          <div className="flex items-center gap-2.5">
            <Round label="Ask, recommend or collect" onClick={() => s.openComposer({ kind: 'pick' })}><PlusIcon size={25} weight="bold" aria-hidden /></Round>
            <button type="button" onClick={() => go('explore')} className="press pointer-events-auto flex h-13 min-w-0 flex-1 items-center gap-2.5 rounded-ctl glass-frost px-4.5 text-left text-[17px]  font-medium text-foreground"><MagnifyingGlassIcon size={22} weight="bold" aria-hidden className="shrink-0" /><span className="truncate">Search<span className="max-[359px]:hidden"> or explore</span></span></button>
            <Round label="Use my current location" on={!!you} onClick={find}><NavigationArrowIcon size={24} weight="fill" aria-hidden className={busy ? 'skeleton' : you ? '' : 'text-interactive'} /></Round>
          </div>
          <p className="pointer-events-auto mt-2 text-center text-[12px] leading-4 text-muted-foreground">{s.joined ? <button type="button" onClick={() => s.setSheet({ kind: 'proto' })} className="underline">{LIVE ? 'About Tindi' : 'Sample people and opinions'}</button> : <button type="button" onClick={() => (s.onboarded && !LIVE ? s.patch(() => ({ joined: true })) : s.setSheet({ kind: 'join' }))} className="underline">{s.onboarded ? 'Signed out. Back to my account' : 'Just looking. Make a profile'}</button>} · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">© OpenStreetMap</a></p>
        </div>
        {wide && <div className="absolute right-4 bottom-10 grid gap-2"><Round label="Zoom in" onClick={() => map.current?.zoom(1.6)}><PlusIcon size={21} aria-hidden /></Round><Round label="Zoom out" onClick={() => map.current?.zoom(1 / 1.6)}><MinusIcon size={21} aria-hidden /></Round></div>}
      </div>
      {half && <span className="sr-only">Drag the sheet up to read more, or down to go back to the map</span>}

      {goto && <Sheet open onClose={() => setGoto(false)} title="Go to">
        <Button className="w-full" onClick={find}><NavigationArrowIcon size={19} weight="fill" aria-hidden />{busy ? 'Finding you…' : 'Where I am'}</Button>
        <ul className="mt-4 grid gap-2">{AREAS.map((a: Area) => <li key={a}><button type="button" onClick={() => { setGoto(false); map.current?.go(areaAt(a), 1) }} className="press flex h-13 w-full items-center justify-between gap-3 rounded-[20px] card px-4 text-left hover:bg-accent"><span className="title text-xl">{a}</span><span className="meta">{plural(s.places.filter((p) => p.area === a).length, 'place')}</span></button></li>)}</ul>
      </Sheet>}
      {asking && <Sheet open onClose={() => setAsking(null)} title="Where are you?">
        {asking.why && <div className="mb-5 flex items-center gap-4"><Plate mood="lost" className="w-26 shrink-0" /><p className="text-lg">{asking.why} Show Tindi yourself instead.</p></div>}
        <div className="grid gap-5"><Button onClick={() => { setAsking(null); setTapping(true) }}>Point to it on the map</Button>
          <fieldset className="m-0 min-w-0 border-0 p-0"><legend className="mb-2 p-0 font-semibold">Or start from an area</legend><div className="flex flex-wrap gap-2">{AREAS.map((a) => <Chip key={a} onClick={() => here(areaAt(a))}>{a}</Chip>)}</div></fieldset>
          <p className="meta">Your location is only used on this page. Tindi doesn't save it or send it anywhere.</p></div>
      </Sheet>}
    </div>
  )
}
