import { type ReactNode } from 'react'
import { BookmarkSimpleIcon, CompassIcon, MapTrifoldIcon, PlusIcon } from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { cn } from '../lib/cn'
import { buzz } from '../lib/feel'
import { go, useStore } from '../lib/store'
import { Ring } from './progress'
import { Avatar } from './ui'

export const TABS = ['home', 'explore', 'saved', 'profile']

/** Where you can go, always in the same place. A pill at the bottom of a phone, a rail down the side of a big screen. */
export function Nav({ at, wide, off }: { at: string; wide: boolean; off: boolean }) {
  const s = useStore(),
    n = s.joined ? s.saved.place.length + s.saved.list.length + s.saved.ask.length : 0
  const to = (id: string) => {
    buzz(6)
    // pressing the tab you're on takes you back to its top
    if (id === at) {
      if (id === 'explore') s.setFilters({})
      return document.getElementById('scroller')?.scrollTo({ top: 0, behavior: 'smooth' })
    }
    if (id === 'saved' || id === 'profile') return s.gate(() => go(id))
    go(id)
  }
  const tab = (id: string, label: string, children: ReactNode) => {
    const on = at === id
    return (
      <button
        type="button"
        onClick={() => to(id)}
        aria-current={on ? 'page' : undefined}
        className={cn(
          'press relative grid h-14 flex-1 place-content-center justify-items-center gap-0.5 rounded-[24px] text-[12px] leading-none font-semibold',
          wide && 'h-17 w-19 flex-none',
          on ? 'text-foreground' : 'text-muted-foreground',
        )}
      >
        {on && (
          <motion.span
            layoutId="nav"
            aria-hidden
            className="absolute inset-0 rounded-[24px] glass-well"
            transition={{ type: 'spring', stiffness: 480, damping: 36 }}
          />
        )}
        <span className="relative grid h-7 place-items-center">{children}</span>
        <span className="relative">{label}</span>
      </button>
    )
  }
  const w = (id: string) => (at === id ? 'fill' : 'bold') as 'fill' | 'bold'
  return (
    <nav
      aria-label="Tindi"
      inert={off}
      data-off={off || undefined}
      className={cn(
        'chrome fixed z-50 flex items-center glass-frost',
        wide
          ? 'inset-y-0 left-4 my-auto h-fit w-22 flex-col gap-2 rounded-[32px] py-2.5'
          : 'inset-x-3 bottom-[max(10px,env(safe-area-inset-bottom))] mx-auto max-w-110 gap-0.5 rounded-[32px] p-1',
      )}
      style={{ '--off': wide ? '0px' : '24px' } as React.CSSProperties}
    >
      {tab('home', 'Map', <MapTrifoldIcon size={25} weight={w('home')} aria-hidden />)}
      {tab('explore', 'Discover', <CompassIcon size={25} weight={w('explore')} aria-hidden />)}
      <button
        type="button"
        aria-label="Ask, recommend or collect"
        onClick={() => {
          buzz(8)
          s.openComposer({ kind: 'pick' })
        }}
        className="press solid solid-primary mx-1 grid size-13 shrink-0 place-items-center rounded-full"
      >
        <PlusIcon size={25} aria-hidden />
      </button>
      {tab(
        'saved',
        'Saved',
        <span key={n} className={n ? 'drop' : ''}>
          <BookmarkSimpleIcon size={25} weight={w('saved')} aria-hidden />
        </span>,
      )}
      {tab(
        'profile',
        'You',
        <span className="relative grid size-8 place-items-center">
          {s.joined && s.progress.started && <Ring part={s.progress.part} />}
          <Avatar who={s.person('you')} size={s.joined && s.progress.started ? 24 : 28} />
        </span>,
      )}
    </nav>
  )
}
