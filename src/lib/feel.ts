/** A tiny tap you can feel, on phones that allow it. */
export const buzz = (ms: number | number[]) => { try { navigator.vibrate?.(ms) } catch { /* not every browser has it */ } }
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Calls back when the phone is shaken. iPhones ask permission first, so this has to start from a tap. */
export async function onShake(run: () => void): Promise<() => void> {
  const M = window.DeviceMotionEvent as (typeof DeviceMotionEvent & { requestPermission?: () => Promise<string> }) | undefined
  if (!M) return () => {}
  try { if (M.requestPermission && (await M.requestPermission()) !== 'granted') return () => {} } catch { return () => {} }
  let hits: number[] = [], quiet = 0
  const f = (e: DeviceMotionEvent) => {
    const a = e.acceleration ?? { x: 0, y: 0, z: 0 }, now = Date.now()
    if (Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0) < 16 || now < quiet) return
    hits = [...hits.filter((t) => now - t < 700), now]
    if (hits.length > 3) { hits = []; quiet = now + 3000; run() }
  }
  addEventListener('devicemotion', f)
  return () => removeEventListener('devicemotion', f)
}
