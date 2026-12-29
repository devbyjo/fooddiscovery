import { memo, useEffect, useState } from 'react'
import { CHARS } from '#files'
import { cn } from '../lib/cn'
import { EYE, layers, LOOKS, PLAIN, type Look } from '../lib/look'

const src = (n: string) => CHARS[`./chars/${n}.webp`]

/** Looks are flattened into one picture the first time they are needed, so a map full of faces stays light. */
const done = new Map<string, string>(), busy = new Map<string, Promise<string>>()
const flatten = (l: Look) => {
  const key = layers(l).join()
  if (!busy.has(key)) busy.set(key, Promise.all(layers(l).map(async (n) => { const i = new Image(); i.src = src(n); await i.decode(); return i })).then((all) => {
    const c = document.createElement('canvas'); c.width = c.height = 280; const g = c.getContext('2d')!; all.forEach((i) => g.drawImage(i, 0, 0, 280, 280)); const u = c.toDataURL('image/webp', 0.92); done.set(key, u); return u
  }))
  return busy.get(key)!
}
/** The whole character, standing. `big` keeps the full-size layers, for when it fills the stage. */
export const Character = memo(function Character({ look, className, alt = '', big }: { look: Look; className?: string; alt?: string; big?: boolean }) {
  const key = layers(look).join(), [, tick] = useState(0)
  useEffect(() => { let on = true; if (!big && !done.has(key)) flatten(look).then(() => on && tick((x) => x + 1), () => {}); return () => { on = false } }, [key, big])
  const one = big ? undefined : done.get(key)
  return <span {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })} className={cn('relative block aspect-square select-none', className)}>{(one ? [one] : layers(look).map(src)).map((u, i) => <img key={one ? 'one' : i} src={u} alt="" draggable={false} className="pointer-events-none absolute inset-0 size-full max-w-none" />)}</span>
})

const BACK: Record<Look['color'], string> = { lime: 'var(--pale-blue)', coral: 'var(--pale-sand)', sky: 'var(--pale-peach)', grape: 'var(--pale-orange)', rose: 'var(--pale-sand)', cream: 'var(--pale-sky)' }
export const lookOf = (who: { id: string; look?: Look }) => who.look ?? LOOKS[who.id] ?? PLAIN
/** Just the face, in a circle. Hats stand a little proud of the edge, like a cut-out stuck over it. */
export const Face = ({ look }: { look: Look }) => {
  const S = 1.5
  return (
    <span className="relative block size-full">
      <span className="absolute inset-0 rounded-full" style={{ background: BACK[look.color] }} />
      <span className="absolute inset-x-0 bottom-0 h-[134%] overflow-hidden rounded-b-full"><span className="absolute left-1/2 block aspect-square" style={{ width: `${S * 100}%`, transform: 'translateX(-48.5%)', top: `${((0.34 + 0.52 - S * EYE[look.shape]) / 1.34) * 100}%` }}><Character look={look} className="size-full" /></span></span>
    </span>
  )
}
