import { memo } from 'react'
import type { DishKind, Verdict } from '../lib/data'
import { ART } from '#files'
import { cn } from '../lib/cn'

/* Every picture in Tindi: original 3D objects, modelled and rendered for this app, covered in made-up labels.
   The models live in /art. Files here are cut out on a clear background; the ones starting with s- are small and have a white die-cut edge for the map. */

export type ArtName =
  | DishKind
  | `s-${DishKind}`
  | `plate-${'hungry' | 'lonely' | 'lost'}`
  | `m-${Verdict}`
  | 'ask'
  | 'lists'
  | 'pick'
  | 'machine'
  | 'logo'
  | 'tree'
  | 'buzz'
  | `level-${number}`
  | `st-${string}`
export const Art = memo(function Art({
  name,
  alt = '',
  className,
  floor,
}: {
  name: ArtName
  alt?: string
  className?: string
  floor?: boolean
}) {
  return (
    <img
      src={ART[`./${name}.webp`]}
      alt={alt}
      draggable={false}
      decoding="async"
      className={cn(
        'pointer-events-none block size-full object-contain select-none',
        floor && 'object-bottom',
        className,
      )}
    />
  )
})

export const Dish = ({
  kind,
  title,
  className,
  floor,
}: {
  kind: DishKind
  title?: string
  className?: string
  floor?: boolean
}) => <Art name={kind} alt={title} floor={floor} className={className} />

/** The field behind each dish: one of the five in styles/themes.css, so the object's own colours stand out. */
export const TINT: Record<DishKind, string> = {
  dosa: 'var(--field-blue)',
  idli: 'var(--field-orange)',
  filter: 'var(--field-peach)',
  latte: 'var(--field-sand)',
  biryani: 'var(--field-blue)',
  meals: 'var(--field-orange)',
  croissant: 'var(--field-sky)',
  cake: 'var(--field-sand)',
  sundae: 'var(--field-blue)',
  burger: 'var(--field-sky)',
  pizza: 'var(--field-blue)',
  beer: 'var(--field-sky)',
  chowchow: 'var(--field-blue)',
  chaat: 'var(--field-peach)',
  pourover: 'var(--field-sand)',
  iced: 'var(--field-peach)',
  flight: 'var(--field-orange)',
}

/** The Tindi plate: turns up when there is nothing else to show. */
export const Plate = ({ mood = 'hungry', className }: { mood?: 'hungry' | 'lonely' | 'lost'; className?: string }) => (
  <Art name={`plate-${mood}`} className={cn('h-auto', className)} />
)
export const Mood = ({ v, className }: { v: Verdict; className?: string }) => (
  <Art name={`m-${v}`} className={className} />
)
