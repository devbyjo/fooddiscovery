import { useEffect } from 'react'

/* Shows a component as it looks when hovered, pressed or focused, without anyone touching it.
   It copies the app's own :hover, :active and :focus rules to a class, so what the page shows is what the app does. */
const FOCUSABLE =
  ":is(button, a, input, textarea, [role='checkbox'], [role='radio'], [role='switch'], [role='combobox'])"
const STATES: [string, RegExp, string][] = [
  ['hover', /:hover/g, ''],
  ['active', /:active/g, ''],
  ['focus', /:focus-visible|:focus(?!-)/g, FOCUSABLE],
]

function copy(rules: CSSRuleList): string {
  let out = ''
  for (const r of rules) {
    if (r instanceof CSSStyleRule) {
      const body = r.style.cssText
      if (!body) continue
      for (const [name, find, put] of STATES)
        if (r.selectorText.match(find))
          out += `[data-as='${name}'] :is(${r.selectorText.replace(find, put)}) { ${body} }\n`
    } else if (r instanceof CSSMediaRule) {
      if (
        r.conditionText.includes('hover: hover') ||
        r.conditionText.includes('hover:hover') ||
        matchMedia(r.conditionText).matches
      )
        out += copy(r.cssRules)
    } else if ('cssRules' in r && !(r instanceof CSSKeyframesRule)) {
      if (!(r instanceof CSSSupportsRule) || CSS.supports(r.conditionText)) out += copy(r.cssRules as CSSRuleList)
    }
  }
  return out
}
export function useStates() {
  useEffect(() => {
    const el = document.createElement('style')
    let css = ''
    for (const s of document.styleSheets) {
      try {
        css += copy(s.cssRules)
      } catch {
        /* a sheet from somewhere else */
      }
    }
    el.textContent = css
    document.head.append(el)
    return () => el.remove()
  }, [])
}
