import { useState } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { reason } from '../lib/live'
import { go, say, useStore } from '../lib/store'
import { Art } from '../components/Art'
import { Button } from '../components/ui'

/** Where the link in the email lands. It waits for a tap, because some mail apps open links by themselves to check them. */
export function Enter({ token }: { token: string }) {
  const s = useStore(),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState(''),
    home = () => {
      history.replaceState(null, '', '#home')
      go('home')
    }
  const enter = async () => {
    if (busy) return
    setBusy(true)
    try {
      await s.enter(token)
      home()
      say("You're in. Welcome to Tindi")
    } catch (e) {
      setErr(reason(e))
      setBusy(false)
    }
  }
  return (
    <Dialog.Root open onOpenChange={(o) => !o && home()}>
      <Dialog.Portal>
        <Dialog.Popup
          data-sheet
          className="fixed inset-0 z-55 grid place-items-center overflow-y-auto bg-background p-6 text-foreground outline-none"
        >
          <div className="w-full max-w-100 text-center">
            <Art name={err ? 'plate-lost' : 'plate-hungry'} className="mx-auto mb-6 h-44 w-auto" />
            <Dialog.Title className="display text-[36px]">
              {err ? 'That link is over' : "You're one tap away"}
            </Dialog.Title>
            <p role={err ? 'alert' : undefined} className="mt-3 mb-7 text-lg text-muted-foreground">
              {err
                ? `${err}. Ask for a fresh one and it'll be with you in a moment.`
                : 'Your place at the table is ready.'}
            </p>
            {err ? (
              <Button
                className="h-13 w-full text-lg"
                onClick={() => {
                  home()
                  s.setSheet({ kind: 'join' })
                }}
              >
                Get a new link
              </Button>
            ) : (
              <Button className="h-13 w-full text-lg" aria-disabled={busy} onClick={enter}>
                {busy ? 'Opening…' : 'Sign in to Tindi'}
              </Button>
            )}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
