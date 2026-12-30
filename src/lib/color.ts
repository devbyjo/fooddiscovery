/* Colour sums, shared by the map (a canvas can't read CSS variables), the design system page and the contrast test. */
export type RGB = [r: number, g: number, b: number]

/** What a CSS colour comes to on this element, theme and mixing included. Alpha comes fourth. */
export function resolve(el: HTMLElement, css: string): [...RGB, number] {
  const was = el.style.color
  el.style.color = ''
  el.style.color = css
  const c = getComputedStyle(el).color
  el.style.color = was
  const n = (c.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number),
    unit = c.startsWith('color(') ? 255 : 1
  return [n[0] * unit, n[1] * unit, n[2] * unit, n[3] ?? 1]
}
export const text = ([r, g, b]: readonly number[]) => `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`
export const hex = ([r, g, b]: readonly number[]) =>
  '#' +
  [r, g, b]
    .map((x) => Math.round(x).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()
export const over = (top: readonly number[], under: readonly number[]): RGB => {
  const a = top[3] ?? 1
  return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)) as RGB
}
const light = (c: readonly number[]) => {
  const [r, g, b] = c
    .slice(0, 3)
    .map((x) => x / 255)
    .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** WCAG 2 contrast, from 1 to 21. Cut, never rounded up, so 4.49 is not a pass. */
export const contrast = (a: readonly number[], b: readonly number[]) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p)
  return Math.floor(((x + 0.05) / (y + 0.05)) * 100) / 100
}
