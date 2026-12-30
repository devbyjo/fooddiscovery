import { createContext, useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/* A sheet has two fixed places around the page it shows: a bar on top and a foot below. A page fills them from the inside with these. */
export type Slots = { bar: HTMLElement | null; foot: HTMLElement | null; name: HTMLElement | null }
export const SlotContext = createContext<Slots>({ bar: null, foot: null, name: null })

/** Buttons at the right end of the bar, and the name that shows there once the page's own title has scrolled away. */
export function Bar({ name, children }: { name?: string; children?: ReactNode }) {
  const s = useContext(SlotContext)
  return (
    <>
      {s.bar && children && createPortal(children, s.bar)}
      {s.name && name && createPortal(name, s.name)}
    </>
  )
}
/** The one or two things to do on this page. Always within reach of a thumb. */
export function Foot({ children }: { children: ReactNode }) {
  const s = useContext(SlotContext)
  return s.foot && createPortal(children, s.foot)
}
