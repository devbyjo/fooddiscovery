import { memo, useEffect, useState } from 'react'
import { AVATARS as ART } from '#files'
import { cn } from '../lib/cn'
import { FACE, GAP, LOOKS, PLAIN, readLook, type AvatarId, type Look } from '../lib/look'

/** Back to front: the food, then its face in this mood. */
const keyOf = (l: Look) => `${l.id}.${l.mood}`
const layers = (l: Look) => ['body', l.mood].map((x) => ART[`./avatars/${l.id}.${x}.svg`])

/** Small ones are flattened into one picture the first time they are needed, so a map full of faces stays light. */
const done = new Map<string, string>(),
  busy = new Map<string, Promise<string>>()
const flatten = (l: Look) => {
  const key = keyOf(l)
  if (!busy.has(key))
    busy.set(
      key,
      Promise.all(
        layers(l).map(async (u) => {
          const i = new Image()
          i.src = u
          await i.decode()
          return i
        }),
      ).then((all) => {
        const c = document.createElement('canvas')
        c.width = c.height = 280
        const g = c.getContext('2d')!
        all.forEach((i) => g.drawImage(i, 0, 0, 280, 280))
        const u = c.toDataURL('image/webp', 0.94)
        done.set(key, u)
        return u
      }),
    )
  return busy.get(key)!
}
/** The whole character. `big` keeps the drawings themselves, for when it fills the stage. `stand` puts its feet on the bottom edge. */
export const Character = memo(function Character({
  look,
  className,
  alt = '',
  big,
  stand,
}: {
  look: Look
  className?: string
  alt?: string
  big?: boolean
  stand?: boolean
}) {
  const { id } = look,
    key = keyOf(look),
    [, tick] = useState(0)
  useEffect(() => {
    let on = true
    if (!big && !done.has(key))
      flatten(look).then(
        () => on && tick((x) => x + 1),
        () => {},
      )
    return () => {
      on = false
    }
  }, [key, big])
  const one = big ? undefined : done.get(key)
  return (
    <span
      {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })}
      className={cn('relative block aspect-square select-none', className)}
    >
      {(one ? [one] : layers(look)).map((u, i) => (
        <img
          key={one ? 'one' : i}
          src={u}
          alt=""
          draggable={false}
          style={stand && GAP[id] ? { transform: `translateY(${GAP[id]! * 100}%)` } : undefined}
          className="pointer-events-none absolute inset-0 size-full max-w-none"
        />
      ))}
    </span>
  )
})

/** The pale ground behind each one, picked so the food stands out from it. */
const BACK: Record<AvatarId, string> = {
  croissant: 'var(--pale-blue)',
  bao: 'var(--pale-blue)',
  pizza: 'var(--pale-sky)',
  avocado: 'var(--pale-peach)',
  broccoli: 'var(--pale-peach)',
  sushi: 'var(--pale-sky)',
  coffee: 'var(--pale-orange)',
  boba: 'var(--pale-blue)',
  burger: 'var(--pale-sky)',
  chilli: 'var(--pale-sand)',
  egg: 'var(--pale-blue)',
  grapes: 'var(--pale-orange)',
  fries: 'var(--pale-sky)',
  donut: 'var(--pale-peach)',
}
export const lookOf = (who: { id: string; look?: Look }) => readLook(who.look) ?? LOOKS[who.id] ?? PLAIN
/** The character in a circle. The top stands a little proud of the edge, like a cut-out stuck over it. */
export const Face = ({ look }: { look: Look }) => {
  const S = look.id === 'croissant' || look.id === 'sushi' ? 1.02 : 1.12,
    [x, y] = FACE[look.id],
    at = (f: number) => 0.5 - S * (0.5 + (f - 0.5) * 0.3)
  return (
    <span className="relative block size-full">
      <span className="absolute inset-0 rounded-full" style={{ background: BACK[look.id] }} />
      <span className="absolute inset-x-0 bottom-0 h-[120%] overflow-hidden rounded-b-full">
        <span
          className="absolute block aspect-square"
          style={{ width: `${S * 100}%`, left: `${at(x) * 100}%`, top: `${((0.2 + at(y)) / 1.2) * 100}%` }}
        >
          <Character look={look} className="size-full" />
        </span>
      </span>
    </span>
  )
}
