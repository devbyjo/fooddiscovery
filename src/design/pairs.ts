/* Every pair of colours the app relies on being able to tell apart. The design system page measures these live in the browser;
   test/contrast.test.ts works them out from the CSS files. 4.5 is WCAG AA for words, 3 for big words, icons and edges. */
/** In the dark, glass dims what comes through it. The same number is in --lens in index.css, and the test checks they agree. */
export const DIM = { light: 1, dark: 0.6 }

export type Pair = {
  what: string
  ink: string
  on: string
  min: 4.5 | 3
  /** See-through: checked with near-black and with white sliding underneath, and the worse one counts. */ glass?: boolean
}
const p = (what: string, ink: string, on: string, min: 4.5 | 3 = 4.5, glass?: boolean): Pair => ({
  what,
  ink: '--' + ink,
  on: '--' + on,
  min,
  glass,
})
export const PAIRS: Record<string, Pair[]> = {
  'Words on surfaces': [
    p('Main text on the page', 'text-primary', 'background'),
    p('Main text on a card', 'text-primary', 'surface'),
    p('Main text on a raised surface', 'text-primary', 'surface-elevated'),
    p('Main text on a sunken surface', 'text-primary', 'surface-sunken'),
    p('Secondary text on the page', 'text-secondary', 'background'),
    p('Secondary text on the sidebar', 'sidebar-foreground', 'sidebar-background'),
    p('Quiet text on the page', 'muted-foreground', 'background'),
    p('Quiet text on a card', 'muted-foreground', 'surface'),
    p('Quiet text on a muted surface', 'muted-foreground', 'muted'),
    p('Quiet text on a selected tab', 'muted-foreground', 'secondary-subtle'),
    p('Links on the page', 'text-interactive', 'background'),
    p('Links on a card', 'text-interactive', 'surface'),
    p('Links on a selected surface', 'text-interactive', 'secondary-subtle'),
    p('Brand text on the page', 'text-brand', 'background'),
    p('Text on a hovered surface', 'accent-foreground', 'accent'),
    p('Text on a pressed surface', 'accent-foreground', 'accent-hover'),
    p('Reversed text', 'text-inverse', 'foreground'),
  ],
  Buttons: [
    p('Primary', 'primary-foreground', 'primary'),
    p('Primary, hovered', 'primary-foreground', 'primary-hover'),
    p('Primary, pressed', 'primary-foreground', 'primary-active'),
    p('Secondary', 'secondary-foreground', 'secondary'),
    p('Secondary, hovered', 'secondary-foreground', 'secondary-hover'),
    p('Secondary, pressed', 'secondary-foreground', 'secondary-active'),
    p('Destructive', 'danger-foreground', 'danger'),
    p('Destructive, hovered', 'danger-foreground', 'danger-hover'),
  ],
  Feedback: [
    p('Success label', 'text-success', 'success-subtle'),
    p('Warning label', 'text-warning', 'warning-subtle'),
    p('Danger label', 'text-danger', 'danger-subtle'),
    p('Info icon', 'text-interactive', 'info-subtle'),
    p('Error under a field', 'text-danger', 'background'),
    p('Text on solid success', 'success-foreground', 'success'),
    p('Text on solid warning', 'warning-foreground', 'warning'),
    p('Text in a success note', 'foreground', 'success-subtle'),
    p('Text in a danger note', 'foreground', 'danger-subtle'),
  ],
  'Coloured cards': [
    p('On an ask', 'on-field', 'field-peach'),
    p('On a collection', 'on-field', 'field-blue'),
    p('On buzz', 'on-field', 'field-orange'),
    p('On sky', 'on-field', 'field-sky'),
    p('On sand', 'on-field', 'field-sand'),
    p('On stamp paper', 'paper-ink', 'pale-orange'),
  ],
  'Over the map': [
    p('Words and icons on glass', 'foreground', 'glass', 4.5, true),
    p('Quiet words on glass', 'glass-quiet', 'glass', 4.5, true),
    p('Words on thick glass', 'foreground', 'glass-thick', 4.5, true),
    p('Quiet words on thick glass', 'glass-quiet', 'glass-thick', 4.5, true),
    p('Street names', 'map-text', 'map-halo'),
    p('Lake names', 'map-water-text', 'map-water'),
    p('Park names', 'map-park-text', 'map-park'),
    p('Place names', 'foreground', 'map-halo'),
    p('Chosen place, ring on land', 'map-active', 'map-land', 3),
  ],
  'Edges, icons and focus': [
    p('Edge of a field on the page', 'input', 'background', 3),
    p('Edge of a tick box on a card', 'input', 'surface', 3),
    p('Ticked box on the page', 'secondary', 'background', 3),
    p('Focus ring on the page', 'focus-ring', 'background', 3),
    p('Focus ring on a card', 'focus-ring', 'surface', 3),
    p('Progress against its track', 'progress', 'progress-track', 3),
    p('Bell on the page', 'primary', 'background', 3),
  ],
}
/** Measured, and not good enough. Kept here so nobody brings them back by accident. */
export const REJECTED: (Pair & { instead: string })[] = [
  { ...p('White on Campaign Orange', '', 'orange-9'), ink: 'white', instead: 'Press Black text on orange' },
  { ...p('Neutral 9 as text on Brief Paper', 'neutral-9', 'neutral-2'), instead: 'Neutral 10 for quiet text' },
  { ...p('Campaign Orange as text on Brief Paper', 'orange-9', 'neutral-2'), instead: 'Orange 11 for words' },
  { ...p('Neutral 6 as the edge of a field', 'neutral-6', 'neutral-2', 3), instead: 'Neutral 9 for field edges' },
  { ...p('White on Blue 7, for dark hover', '', 'blue-7'), ink: 'white', instead: 'Blue 9 on hover in dark' },
]
