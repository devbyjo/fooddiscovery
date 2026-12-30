import { useMemo } from 'react'
import { motion } from 'motion/react'
import type { DishKind } from '../lib/data'
import windows from '../art/machine.json'
import { Art, Dish } from './Art'

const KINDS: DishKind[] = [
  'dosa',
  'latte',
  'burger',
  'idli',
  'sundae',
  'filter',
  'biryani',
  'croissant',
  'pizza',
  'chaat',
  'cake',
  'iced',
  'meals',
  'beer',
  'chowchow',
  'pourover',
]
const W = 296,
  STOPS = [1.15, 1.6, 2.05]

/** Can't decide? Three reels of food that all land on the dish it picked for you. The machine is a picture with holes cut in it; the reels turn behind the holes. */
export function Machine({ dish, turn }: { dish: DishKind; turn: number }) {
  const reels = useMemo(
    () =>
      STOPS.map((_, r) => [
        ...Array.from({ length: 9 + r * 4 }, (_, i) => KINDS[(i * (r + 3) + r * 5 + turn) % KINDS.length]),
        dish,
        KINDS[(r * 7 + 2) % KINDS.length],
      ]),
    [dish, turn],
  )
  return (
    <span className="pop relative block" style={{ width: W, aspectRatio: windows.ratio }}>
      {windows.holes.map((h, r) => {
        const hole = { w: h.w * W, h: h.h * (W / windows.ratio) },
          cell = hole.h * 0.86,
          end = reels[r].length - 2
        return (
          <span
            key={r}
            className="reel absolute overflow-hidden rounded-[9px]"
            style={{ left: h.x * W - 3, top: h.y * (W / windows.ratio) - 3, width: hole.w + 6, height: hole.h + 6 }}
          >
            <motion.span
              className="block"
              initial={{ y: hole.h * 0.07 + 3 }}
              animate={{ y: hole.h * 0.07 + 3 - end * cell }}
              transition={{ delay: 0.1, duration: STOPS[r], ease: [0.2, 0.75, 0.25, 1.03] }}
            >
              {reels[r].map((k, i) => (
                <span key={i} className="block p-[7%]" style={{ height: cell }}>
                  <Dish kind={k} />
                </span>
              ))}
            </motion.span>
          </span>
        )
      })}
      <Art name="machine" className="absolute inset-0" />
    </span>
  )
}
