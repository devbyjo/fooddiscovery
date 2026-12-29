import { memo } from 'react'
import type { DishKind, Verdict } from '../lib/data'
import type { BadgeId } from '../game/rules'
import { ART } from '#files'
import { cn } from '../lib/cn'

/* Every picture in Tindi: original 3D objects, modelled and rendered for this app, covered in made-up labels.
   The models live in /art. Files here are cut out on a clear background; the ones starting with s- are small and have a white die-cut edge for the map. */

export type ArtName = DishKind | `s-${DishKind}` | `plate-${'hungry' | 'lonely' | 'lost'}` | `m-${Verdict}` | 'ask' | 'lists' | 'pick' | 'machine' | 'logo' | 'tree' | 'buzz' | `level-${number}` | `badge-${BadgeId}`
export const Art = memo(function Art({ name, alt = '', className, floor }: { name: ArtName; alt?: string; className?: string; floor?: boolean }) {
  return <img src={ART[`./${name}.webp`]} alt={alt} draggable={false} decoding="async" className={cn('pointer-events-none block size-full object-contain select-none', floor && 'object-bottom', className)} />
})

export const Dish = ({ kind, title, className, floor }: { kind: DishKind; title?: string; className?: string; floor?: boolean }) => <Art name={kind} alt={title} floor={floor} className={className} />

/** The field behind each dish: a soft blend from the palette that lets the object's own colours stand out. */
export const TINT: Record<DishKind, string> = { dosa: 'var(--sky)', idli: 'var(--pink)', filter: 'var(--peach)', latte: 'var(--lime)', biryani: 'var(--sky)', meals: 'var(--pink)', croissant: 'var(--lilac)', cake: 'var(--lime)', sundae: 'var(--sky)', burger: 'var(--lilac)', pizza: 'var(--sky)', beer: 'var(--lilac)', chowchow: 'var(--sky)', chaat: 'var(--peach)', pourover: 'var(--lime)', iced: 'var(--peach)', flight: 'var(--pink)' }

/** The Tindi plate: turns up when there is nothing else to show. */
export const Plate = ({ mood = 'hungry', className }: { mood?: 'hungry' | 'lonely' | 'lost'; className?: string }) => <Art name={`plate-${mood}`} className={cn('h-auto', className)} />
export const Mood = ({ v, className }: { v: Verdict; className?: string }) => <Art name={`m-${v}`} className={className} />
