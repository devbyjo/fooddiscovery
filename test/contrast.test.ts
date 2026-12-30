import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { DIM, PAIRS, REJECTED } from '../src/design/pairs.ts'
import { contrast, over } from '../src/lib/color.ts'

/** A source file without its comments, on one line, so these checks don't depend on how it is laid out. */
const file = (p: string) =>
  readFileSync(new URL('../' + p, import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\( /g, '(')
    .replace(/ \)/g, ')')
const tokens = file('src/styles/tokens.css'),
  themes = file('src/styles/themes.css').split('@supports')[0]
const block = (css: string, want: (sel: string) => boolean) =>
  Object.fromEntries(
    [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter((m) => want(m[1].trim()))
      .flatMap((m) => [...m[2].matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((x) => [x[1], x[2]])),
  )
const raw = block(tokens, () => true),
  shared = block(themes, (s) => s === ':root' || s === ':root, [data-shade]')
const light = block(themes, (s) => s === ":root, [data-shade='light']"),
  dark = block(themes, (s) => s === "[data-shade='dark']")
const THEMES = { light: { ...raw, ...shared, ...light }, dark: { ...raw, ...shared, ...light, ...dark } } as Record<
  string,
  Record<string, string>
>
/** Enough CSS to work out var(), hex and color-mix(in srgb). Red, green, blue, alpha. */
function value(css: string, t: Record<string, string>): number[] {
  css = css.trim()
  if (css === 'white') return [255, 255, 255, 1]
  if (css === 'transparent') return [0, 0, 0, 0]
  if (css.startsWith('#')) return [1, 3, 5].map((i) => parseInt(css.slice(i, i + 2), 16)).concat(1)
  const v = css.match(/^var\((--[\w-]+)\)$/)
  if (v) {
    assert.ok(t[v[1]], `${v[1]} is not defined`)
    return value(t[v[1]], t)
  }
  const m = css.match(/^color-mix\(in srgb, (.+?) (\d+)%, (.+)\)$/)
  assert.ok(m, 'cannot read ' + css)
  const a = value(m[1], t),
    b = value(m[3], t),
    w = +m[2] / 100,
    al = a[3] * w + b[3] * (1 - w)
  return [0, 1, 2].map((i) => (a[i] * a[3] * w + b[i] * b[3] * (1 - w)) / al).concat(al)
}
const measure = (ink: string, on: string, t: Record<string, string>, glass?: boolean) => {
  const a = value(ink.startsWith('--') ? `var(${ink})` : ink, t),
    b = value(`var(${on})`, t)
  const dim = t === THEMES.dark ? DIM.dark : DIM.light
  return glass
    ? Math.min(
        ...[17, 255].map((u) => {
          const under = over(
            b,
            [u, u, u].map((x) => x * dim),
          )
          return contrast(over(a, under), under)
        }),
      )
    : contrast(a, b)
}

test('the five brand colours and seven scales are exactly as briefed', () => {
  assert.deepEqual(
    ['brief-paper', 'peach-brief', 'campaign-orange', 'electric-blue', 'press-black'].map((x) =>
      raw['--brand-' + x].toUpperCase(),
    ),
    ['#FDF9F3', '#FFE2CC', '#FF4F00', '#0047FF', '#111111'],
  )
  for (const s of ['orange', 'blue', 'peach', 'neutral', 'success', 'warning', 'danger'])
    assert.equal(Object.keys(raw).filter((k) => k.startsWith(`--${s}-`)).length, 12, s)
  assert.equal(raw['--orange-9'], raw['--brand-campaign-orange'])
  assert.equal(raw['--blue-9'], raw['--brand-electric-blue'])
  assert.equal(raw['--peach-4'], raw['--brand-peach-brief'])
  assert.equal(raw['--neutral-2'], raw['--brand-brief-paper'])
})
test('both themes define the same names, and nothing is defined twice', () => {
  assert.deepEqual(Object.keys(dark).sort(), Object.keys(light).sort())
  for (const s of [":root, [data-shade='light']", "[data-shade='dark']"]) {
    const names = [
      ...themes
        .slice(themes.indexOf(s))
        .split('}')[0]
        .matchAll(/(--[\w-]+):/g),
    ].map((x) => x[1])
    assert.equal(new Set(names).size, names.length)
  }
  for (const k of [...Object.keys(shared), ...Object.keys(light)]) assert.ok(!(k in raw), k)
  for (const k of Object.keys(shared)) assert.ok(!(k in light), k)
  for (const t of Object.values(THEMES)) for (const k of Object.keys(t)) value(`var(${k})`, t)
})
for (const [name, t] of Object.entries(THEMES))
  test(`every pair the app relies on is readable in ${name}`, () => {
    const bad = Object.values(PAIRS)
      .flat()
      .map((p) => ({ ...p, got: measure(p.ink, p.on, t, p.glass) }))
      .filter((p) => p.got < p.min)
      .map((p) => `${p.what}: ${p.got}, needs ${p.min}`)
    assert.deepEqual(bad, [])
  })
test('the glass dims what is under it by as much as the sums assume', () => {
  const lens = (at: string) =>
    file('src/index.css')
      .split(at + ' { --lens: ')[1]
      .split('}')[0]
  assert.equal(+(lens("[data-shade='dark']").match(/brightness\(([\d.]+)\)/)?.[1] ?? 1), DIM.dark)
  assert.ok(!lens("[data-shade='light']").includes('brightness'))
})
test('what was turned down really does fall short', () => {
  for (const p of REJECTED) assert.ok(measure(p.ink, p.on, THEMES.light) < p.min, p.what)
})
test('raw colour lives in tokens.css and nowhere else', () => {
  const root = new URL('..', import.meta.url).pathname
  for (const f of globSync('src/**/*.{ts,tsx,css}', { cwd: root })) {
    if (f.endsWith('tokens.css')) continue
    const s = file(f)
    assert.deepEqual(
      [...s.matchAll(/['"\s(:[]#[0-9a-fA-F]{6}\b|\brgba?\(\s*\d|\b(?:bg|text|border|ring)-(?:white|black)\b/g)].map(
        (m) => m[0].trim(),
      ),
      [],
      f,
    )
    if (/\.tsx?$/.test(f) && !f.includes('design/'))
      assert.deepEqual(
        [...s.matchAll(/--(?:orange|blue|peach|neutral|success|warning|danger|brand)-(?:\d+|[a-z]+-[a-z]+)\b/g)].map(
          (m) => m[0],
        ),
        [],
        f + ' reads the raw scales',
      )
  }
})
