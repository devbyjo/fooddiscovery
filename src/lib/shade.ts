import { useSyncExternalStore } from 'react'

/** Light unless someone picks dark. Kept in this browser; the page's own choice wins over the device and the page around it. */
type Shade = 'light' | 'dark'
const KEY = 'tindi-shade',
  hear = new Set<() => void>()
let now: Shade = (() => {
  try {
    return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
})()
const paint = () => {
  document.documentElement.dataset.shade = now
}
paint()
export function setShade(v: Shade) {
  now = v
  paint()
  try {
    localStorage.setItem(KEY, v)
  } catch {
    /* it still holds until the page closes */
  }
  hear.forEach((f) => f())
}
export const useShade = () =>
  useSyncExternalStore(
    (f) => {
      hear.add(f)
      return () => {
        hear.delete(f)
      }
    },
    () => now,
  )
