/** A tiny tap you can feel, on phones that allow it. */
export const buzz = (ms: number | number[]) => {
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* not every browser has it */
  }
}
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Lets a mouse push a sideways row along, the way a finger does. Put it on the row as `onPointerDown`. */
export function grab(e: { pointerType: string; button: number; clientX: number; currentTarget: HTMLElement }) {
  if (e.pointerType !== 'mouse' || e.button) return
  const el = e.currentTarget,
    x0 = e.clientX,
    from = el.scrollLeft
  let far = 0
  const move = (m: PointerEvent) => {
    const d = m.clientX - x0
    far = Math.max(far, Math.abs(d))
    if (far > 4) {
      el.style.scrollSnapType = 'none'
      el.scrollLeft = from - d
    }
  }
  const up = () => {
    removeEventListener('pointermove', move)
    removeEventListener('pointerup', up)
    el.style.scrollSnapType = ''
    if (far > 4) addEventListener('click', stop, { capture: true, once: true })
    setTimeout(() => removeEventListener('click', stop, true), 50)
  }
  const stop = (c: Event) => {
    c.preventDefault()
    c.stopPropagation()
  }
  addEventListener('pointermove', move)
  addEventListener('pointerup', up)
}

/** Calls back when the phone is shaken. iPhones ask permission first, so this has to start from a tap. */
export async function onShake(run: () => void): Promise<() => void> {
  const M = window.DeviceMotionEvent as
    (typeof DeviceMotionEvent & { requestPermission?: () => Promise<string> }) | undefined
  if (!M) return () => {}
  try {
    if (M.requestPermission && (await M.requestPermission()) !== 'granted') return () => {}
  } catch {
    return () => {}
  }
  let hits: number[] = [],
    quiet = 0
  const f = (e: DeviceMotionEvent) => {
    const a = e.acceleration ?? { x: 0, y: 0, z: 0 },
      now = Date.now()
    if (Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0) < 16 || now < quiet) return
    hits = [...hits.filter((t) => now - t < 700), now]
    if (hits.length > 3) {
      hits = []
      quiet = now + 3000
      run()
    }
  }
  addEventListener('devicemotion', f)
  return () => removeEventListener('devicemotion', f)
}
