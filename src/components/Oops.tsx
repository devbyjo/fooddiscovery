import { Component, type ReactNode } from 'react'

/** If something breaks, people see a way out instead of an empty page. */
export class Oops extends Component<{ children: ReactNode }, { broke: boolean }> {
  state = { broke: false }
  static getDerivedStateFromError() {
    return { broke: true }
  }
  render() {
    if (!this.state.broke) return this.props.children
    return (
      <main className="grid h-full place-items-center p-6 text-center">
        <div>
          <h1 className="display text-[36px]">We dropped a plate</h1>
          <p className="mt-3 mb-6 text-muted-foreground">Something broke on our side. What you've posted is safe.</p>
          <button
            type="button"
            onClick={() => {
              location.hash = ''
              location.reload()
            }}
            className="press solid solid-primary h-13 rounded-ctl px-7 text-lg font-semibold"
          >
            Start again
          </button>
        </div>
      </main>
    )
  }
}
