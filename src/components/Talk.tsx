import { useState } from 'react'
import { ForkKnifeIcon } from '@phosphor-icons/react'
import type { Comment } from '../lib/data'
import { placeInText } from '../lib/guess'
import { reason } from '../lib/live'
import { say, useStore, when } from '../lib/store'
import { LIVE } from '../lib/live'
import { A, Helpful } from './posts'
import { LevelMark } from './progress'
import { Avatar, Button, Field } from './ui'

/** Comments, one level deep. On a question, naming a place offers to turn it into a recommendation. */
export function Talk({ on, askId, title = 'Comments' }: { on: string; askId?: string; title?: string }) {
  const s = useStore(),
    [text, setText] = useState(''),
    [reply, setReply] = useState<Comment>()
  const mine = s.comments.filter((c) => c.on === on),
    tops = mine.filter((c) => !c.parent).sort((a, b) => a.at - b.at)
  const spotted = askId && text.length > 5 ? placeInText(text, s.places) : undefined
  const post = () => {
    if (!text.trim()) return
    s.gate(() => {
      const said = text
      setText('')
      s.addComment(on, said.trim(), reply?.id).then(
        (win) => {
          setReply(undefined)
          say(reply ? 'Reply posted' : 'Comment posted', undefined, win)
        },
        (e) => {
          setText(said)
          say(reason(e))
        },
      )
    })
  }
  /** Said by enough people about what someone writes here, it becomes something worth knowing about them. */
  const often = (id: string) => s.comments.filter((c) => c.by === id).reduce((n, c) => n + (c.thanks ?? 0), 0) >= 5
  const row = (c: Comment, child?: boolean) => {
    const w = s.person(c.by),
      on = s.joined && s.thanked.includes(c.id)
    return (
      <div className="flex gap-3">
        <Avatar who={w} size={child ? 30 : 36} />
        <div className="min-w-0 flex-1">
          <div>
            <A to={'person-' + w.id} className="font-semibold">
              {w.name}
            </A>{' '}
            <LevelMark id={w.id} />{' '}
            <span className="meta">
              {often(w.id) && 'often helpful · '}
              {when(c.at)}
            </span>
          </div>
          <p className="[overflow-wrap:anywhere]">{c.text}</p>
          <div className="-mt-0.5 flex flex-wrap items-center gap-x-4">
            <Helpful
              small
              on={on}
              n={(c.thanks ?? 0) + (on ? 1 : 0)}
              mine={c.by === 'you'}
              what={`${w.name}'s comment`}
              onPress={() => s.thank(c.id)}
            />
            {!child && (
              <button
                type="button"
                onClick={() => {
                  setReply(c)
                  document.getElementById('talk-' + on)?.focus()
                }}
                className="-ml-2 h-9 rounded-ctl px-2 text-[15px] font-semibold text-muted-foreground hover:bg-accent"
              >
                Reply
              </button>
            )}
            {LIVE && c.by !== 'you' && (
              <button
                type="button"
                aria-label={`Report ${w.name}'s comment`}
                onClick={() => s.gate(() => s.setSheet({ kind: 'report', id: 'comments-' + c.id }))}
                className="h-9 rounded-ctl px-2 text-[15px] font-semibold text-muted-foreground hover:bg-accent"
              >
                Report
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }
  return (
    <section aria-label={title}>
      <h2 className="title text-xl">
        {title}
        {mine.length > 0 && <span className="ml-2 font-normal text-muted-foreground tabular-nums">{mine.length}</span>}
      </h2>
      {tops.length > 0 && (
        <ul className="mt-4 grid gap-4">
          {tops.map((c) => (
            <li key={c.id}>
              {row(c)}
              {mine.some((x) => x.parent === c.id) && (
                <ul className="mt-2 ml-12 grid gap-3">
                  {mine
                    .filter((x) => x.parent === c.id)
                    .map((x) => (
                      <li key={x.id}>{row(x, true)}</li>
                    ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
      <form
        className="mt-5"
        onSubmit={(e) => {
          e.preventDefault()
          post()
        }}
      >
        {reply && (
          <p className="meta mb-2">
            Replying to {s.person(reply.by).name}{' '}
            <button
              type="button"
              className="font-semibold text-foreground underline"
              onClick={() => setReply(undefined)}
            >
              Cancel
            </button>
          </p>
        )}
        <div className="flex items-end gap-2">
          <Field
            className="flex-1"
            id={'talk-' + on}
            label="Write a comment"
            hideLabel
            value={text}
            onText={setText}
            placeholder={askId ? 'Ask for detail, or just chat' : 'Add a comment'}
            maxLength={400}
          />
          <Button type="submit" look="outline" className="h-12" aria-disabled={!text.trim()}>
            Post
          </Button>
        </div>
        {spotted && (
          <div role="status" className="mt-2.5 flex flex-wrap items-center gap-3 rounded-tile card p-3.5">
            <ForkKnifeIcon size={22} aria-hidden />
            <p className="min-w-44 flex-1">
              Suggesting <strong className="font-semibold">{spotted.name}</strong>? Make it a recommendation so people
              can save it.
            </p>
            <Button
              small
              type="button"
              onClick={() => {
                s.openComposer({ kind: 'rec', askId, placeId: spotted.id, text })
                setText('')
              }}
            >
              Recommend it
            </Button>
          </div>
        )}
      </form>
    </section>
  )
}
