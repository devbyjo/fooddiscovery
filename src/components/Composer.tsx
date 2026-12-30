import { useMemo, useState, type ReactNode } from 'react'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChatCircleDotsIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  XIcon,
} from '@phosphor-icons/react'
import { cn } from '../lib/cn'
import { AREAS, CATS, PRICE, VERDICT, type Area, type Cat, type Place, type Verdict } from '../lib/data'
import { findPlaces, guess, similarAsks } from '../lib/guess'
import { siteOf } from '../lib/buzz'
import { grab } from '../lib/feel'
import { reason } from '../lib/live'
import { go, plural, say, useStore } from '../lib/store'
import { Art, Mood } from './Art'
import { Picture, PlaceMeta } from './posts'
import { worthNote } from './progress'
import { Button, Chip, Field, PhotoPicker, Sheet } from './ui'

const Group = ({ label, note, children }: { label: string; note?: string; children: ReactNode }) => (
  <fieldset className="m-0 min-w-0 border-0 p-0">
    <legend className="mb-2 p-0 font-semibold">
      {label}
      {note && <span className="ml-2 font-normal text-muted-foreground">{note}</span>}
    </legend>
    {children}
  </fieldset>
)

/** Optional answers on one line, so the thing worth writing stays the biggest thing in the form. */
const Row = ({ children }: { children: ReactNode }) => (
  <div onPointerDown={grab} className="no-bar -mx-5 flex gap-2 overflow-x-auto px-5 py-0.5">
    {children}
  </div>
)

/** The one way to name a place anywhere in Tindi. Search first, add only when nothing fits. */
export function PlacePicker({
  value,
  onPick,
  exclude = [],
  autoFocus,
  label = 'Which place?',
}: {
  value?: Place
  onPick: (p?: Place) => void
  exclude?: string[]
  autoFocus?: boolean
  label?: string
}) {
  const s = useStore(),
    [q, setQ] = useState(''),
    [adding, setAdding] = useState(false),
    [area, setArea] = useState<Area>(),
    [cat, setCat] = useState<Cat>()
  if (value)
    return (
      <div className="flex items-center gap-3 rounded-tile card p-2 pr-1">
        <Picture place={value} className="h-14 w-18 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="title truncate text-lg">{value.name}</div>
          <PlaceMeta p={value} className="block truncate" />
        </div>
        <Button look="ghost" small onClick={() => onPick(undefined)}>
          Change
        </Button>
      </div>
    )
  const found = findPlaces(
      q,
      s.places.filter((p) => !exclude.includes(p.id)),
    ),
    near = found.length > 0
  const suggest = q
    ? found
    : s.places.filter((p) => !exclude.includes(p.id) && (s.isSaved('place', p.id) || s.been.includes(p.id))).slice(0, 4)
  return (
    <div>
      <div className="relative">
        <MagnifyingGlassIcon size={20} aria-hidden className="absolute bottom-3.5 left-3.5 text-muted-foreground" />
        <div className="[&_input]:pl-11">
          <Field
            label={label}
            value={q}
            onText={(v) => {
              setQ(v)
              setAdding(false)
            }}
            placeholder="Search by name, old name or area"
            autoFocus={autoFocus}
            id="place-search"
          />
        </div>
      </div>
      {!q && suggest.length > 0 && <p className="meta mt-3">From places you saved or visited</p>}
      <ul aria-label="Matching places" className="mt-1">
        {suggest.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => {
                onPick(p)
                setQ('')
              }}
              className="flex w-full items-center gap-3 rounded-tile p-1.5 text-left hover:bg-accent"
            >
              <Picture place={p} className="h-12 w-16 shrink-0" />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{p.name}</span>
                <PlaceMeta p={p} className="block truncate" />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {q.trim().length > 2 && !adding && (
        <div className="mt-2 border-t border-border pt-2">
          <p className="meta mb-1">{near ? 'None of these?' : 'No place with that name yet.'}</p>
          <Button look="outline" small onClick={() => setAdding(true)}>
            <PlusIcon size={18} aria-hidden />
            Add “{q.trim()}”
          </Button>
        </div>
      )}
      {adding && (
        <div className="mt-3 rounded-tile card p-4">
          <Group label={`Where is ${q.trim()}?`}>
            <div className="flex flex-wrap gap-2">
              {AREAS.map((a) => (
                <Chip key={a} on={area === a} onClick={() => setArea(a)}>
                  {a}
                </Chip>
              ))}
            </div>
          </Group>
          <div className="mt-4">
            <Group label="What kind of place?" note="Optional">
              <div className="flex flex-wrap gap-2">
                {(Object.keys(CATS) as Cat[]).map((k) => (
                  <Chip key={k} on={cat === k} onClick={() => setCat(cat === k ? undefined : k)}>
                    {CATS[k]}
                  </Chip>
                ))}
              </div>
            </Group>
          </div>
          {near && (
            <p className="meta mt-3">
              Similar to{' '}
              {found
                .slice(0, 2)
                .map((p) => p.name)
                .join(' and ')}
              . Please check it isn't one of those.
            </p>
          )}
          <Button
            className="mt-3"
            aria-disabled={!area}
            onClick={() => {
              if (area)
                s.addPlace(q.trim(), area, cat).then(
                  (p) => {
                    onPick(p)
                    setQ('')
                    setAdding(false)
                  },
                  (e) => say(reason(e)),
                )
              else say('Pick an area first')
            }}
          >
            Add this place
          </Button>
        </div>
      )}
    </div>
  )
}

/** Shared submit logic: keeps the form open and filled in when posting fails. */
function usePost() {
  const s = useStore(),
    [busy, setBusy] = useState(false),
    [failed, setFailed] = useState(false)
  return {
    busy,
    failed,
    run: async (work: () => unknown) => {
      if (busy) return
      setBusy(true)
      setFailed(false)
      try {
        await s.send(work)
      } catch {
        setFailed(true)
      }
      setBusy(false)
    },
  }
}
const Foot = ({
  post,
  label,
  onSubmit,
  note,
  worth,
}: {
  post: ReturnType<typeof usePost>
  label: string
  onSubmit: () => void
  note?: string
  worth?: ReturnType<ReturnType<typeof useStore>['worth']>
}) => (
  <div>
    <p
      role="status"
      className={cn(
        'pb-2.5 text-center text-[15px] text-pretty empty:hidden',
        post.failed ? 'font-medium text-danger' : 'text-muted-foreground',
      )}
    >
      {post.failed ? "That didn't go through. Everything you wrote is still here." : (worthNote(worth) ?? note)}
    </p>
    <Button className="h-13 w-full" busy={post.busy} onClick={onSubmit}>
      {post.failed ? 'Try again' : label}
    </Button>
  </div>
)
type FormProps = { frame: (body: ReactNode, foot: ReactNode) => ReactNode; close: () => void }

function AskForm({ frame, close }: FormProps) {
  const s = useStore(),
    c = s.composer!,
    post = usePost()
  const d = (s.drafts.ask ?? {}) as {
    title?: string
    body?: string
    area?: Area
    cat?: Cat
    budget?: string
    photo?: string
  }
  const [f, setF] = useState({ ...d, title: c.text ?? d.title ?? '' }),
    [err, setErr] = useState(''),
    [more, setMore] = useState(!!(d.body || d.budget || d.photo)),
    [edit, setEdit] = useState(false)
  const g = guess(f.title),
    area = f.area ?? g.area,
    cat = f.cat ?? g.cat
  const alike = useMemo(() => similarAsks(f.title, s.asks), [f.title, s.asks])
  const up = (x: Partial<typeof f>) => {
    const n = { ...f, ...x }
    setF(n)
    setErr('')
    s.draft('ask', n)
  }
  const submit = () => {
    if (f.title.trim().length < 8) return setErr('Write your question first. One sentence is enough.')
    post.run(async () => {
      const a = await s.addAsk({ title: f.title.trim(), body: f.body, area, cat, budget: f.budget, photo: f.photo })
      s.draft('ask')
      close()
      go('ask-' + a.id)
      say('Your question is up')
    })
  }
  return frame(
    <div className="grid gap-5">
      <Field
        label="What are you looking for?"
        multiline={3}
        big
        value={f.title}
        onText={(title) => up({ title })}
        error={err}
        autoFocus
        maxLength={140}
        placeholder="Quiet place in Jayanagar for a long lunch with my parents"
        id="ask-title"
      />
      {alike.length > 0 && (
        <section className="rounded-tile card p-4 pb-1">
          <h3 className="font-semibold">Already being discussed</h3>
          <ul className="divide-y divide-border">
            {alike.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => {
                    close()
                    go('ask-' + a.id)
                  }}
                  className="w-full py-2.5 text-left hover:underline"
                >
                  {a.title}{' '}
                  <span className="text-muted-foreground">
                    {plural(new Set(s.recs.filter((r) => r.askId === a.id).map((r) => r.place)).size, 'place')}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!edit && (area || cat) ? (
        <div>
          <p className="mb-2 font-semibold">Picked up from your question</p>
          <div className="flex flex-wrap gap-2">
            {area && (
              <Chip on onClick={() => setEdit(true)}>
                {area}
              </Chip>
            )}
            {cat && (
              <Chip on onClick={() => setEdit(true)}>
                {CATS[cat]}
              </Chip>
            )}
            <Button look="ghost" small onClick={() => setEdit(true)}>
              Change
            </Button>
          </div>
        </div>
      ) : (
        <>
          <Group label="Area" note="Optional">
            <Row>
              {AREAS.map((a) => (
                <Chip
                  key={a}
                  on={area === a}
                  onClick={() => {
                    setEdit(true)
                    up({ area: a })
                  }}
                >
                  {a}
                </Chip>
              ))}
            </Row>
          </Group>
          <Group label="Kind of food or place" note="Optional">
            <Row>
              {(Object.keys(CATS) as Cat[]).map((k) => (
                <Chip
                  key={k}
                  on={cat === k}
                  onClick={() => {
                    setEdit(true)
                    up({ cat: k })
                  }}
                >
                  {CATS[k]}
                </Chip>
              ))}
            </Row>
          </Group>
        </>
      )}
      {more ? (
        <>
          <Field
            label="Anything else that helps?"
            multiline={2}
            value={f.body ?? ''}
            onText={(body) => up({ body })}
            placeholder="How many people, dietary needs, what you've already tried"
            id="ask-body"
          />
          <Group label="Budget per person" note="Optional">
            <div className="flex gap-2">
              {PRICE.slice(1).map((b) => (
                <Chip key={b} on={f.budget === b} onClick={() => up({ budget: f.budget === b ? undefined : b })}>
                  {b}
                </Chip>
              ))}
            </div>
          </Group>
          <PhotoPicker value={f.photo} onChange={(photo) => up({ photo })} />
        </>
      ) : (
        <Button look="outline" className="justify-self-start" onClick={() => setMore(true)}>
          <PlusIcon size={18} aria-hidden />
          Add details, budget or a photo
        </Button>
      )}
    </div>,
    <Foot post={post} label="Post question" onSubmit={submit} />,
  )
}

const TAGS = [
  'Quiet',
  'Work-friendly',
  'Seating',
  'Go early',
  'Share plates',
  'Outdoors',
  'Kid-friendly',
  'Vegetarian',
  'Late night',
]
function RecForm({ frame, close }: FormProps) {
  const s = useStore(),
    c = s.composer!,
    post = usePost(),
    key = 'rec' + (c.askId ?? '')
  const d = (s.drafts[key] ?? {}) as {
    place?: string
    been?: boolean
    text?: string
    tags?: string[]
    photo?: string
    askId?: string
    link?: string
  }
  const [f, setF] = useState({
    ...d,
    askId: c.askId ?? d.askId,
    place: c.placeId ?? d.place,
    text: c.text ?? d.text ?? '',
    been: c.heard ? false : (d.been ?? (c.placeId && s.been.includes(c.placeId) ? true : undefined)),
    tags: d.tags ?? [],
  })
  const [err, setErr] = useState<{ place?: string; been?: string; text?: string; link?: string }>({}),
    [linking, setLinking] = useState(false)
  const up = (x: Partial<typeof f>) => {
    const n = { ...f, ...x }
    setF(n)
    setErr({})
    s.draft(key, n)
  }
  const ask = s.asks.find((a) => a.id === f.askId),
    pl = f.place ? s.places.find((p) => p.id === f.place) : undefined
  const others = ask && pl ? s.recs.filter((r) => r.askId === ask.id && r.place === pl.id && r.by !== 'you') : []
  const submit = () => {
    const e = {
      place: pl ? undefined : 'Pick a place first.',
      been: f.been === undefined ? 'Tell people if you have been.' : undefined,
      text: f.text.trim().length < 6 ? 'Add a line on why. It is the part people trust.' : undefined,
      link:
        f.been === false && f.link?.trim() && !siteOf(f.link)
          ? 'That doesn\u2019t look like a link. It should start with https://'
          : undefined,
    }
    if (e.place || e.been || e.text || e.link) return setErr(e)
    post.run(async () => {
      const r = await s.addRec({
        place: pl!.id,
        been: f.been!,
        text: f.text.trim(),
        tags: f.tags,
        photo: f.photo,
        askId: f.askId,
        link: f.been === false && f.link?.trim() ? f.link.trim() : undefined,
      })
      s.draft(key)
      close()
      go(ask ? 'ask-' + ask.id : 'rec-' + r.id)
      say(ask ? `${pl!.name} added to the question` : 'Recommendation posted', undefined, r.win)
    })
  }
  return frame(
    <div className="grid gap-5">
      {ask && (
        <div className="flex items-start gap-3 rounded-tile field-peach p-4 text-on-field">
          <p className="title min-w-0 flex-1 text-lg">{ask.title}</p>
          {!c.askId && (
            <button
              type="button"
              aria-label="Remove from this question"
              onClick={() => up({ askId: undefined })}
              className="-m-2 grid size-10 place-items-center"
            >
              <XIcon size={18} aria-hidden />
            </button>
          )}
        </div>
      )}
      <div>
        <PlacePicker
          value={pl}
          onPick={(p) => up({ place: p?.id, been: p && !c.heard && s.been.includes(p.id) ? true : f.been })}
          autoFocus
        />
        {err.place && (
          <p role="alert" className="mt-1.5 text-[15px] text-danger">
            {err.place}
          </p>
        )}
      </div>
      {others.length > 0 && (
        <p className="rounded-tile card p-4">
          {s.person(others[0].by).name} already suggested this here. Your note will sit next to theirs, which makes the
          case stronger.
        </p>
      )}
      {pl && (
        <>
          <Group label="Have you been?">
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  [true, 'Yes, I have been'],
                  [false, 'No, I heard about it'],
                ] as const
              ).map(([v, t]) => (
                <Chip
                  key={t}
                  on={f.been === v}
                  className="h-12 justify-center max-[400px]:px-2"
                  onClick={() => up({ been: v })}
                >
                  {t}
                </Chip>
              ))}
            </div>
            {err.been && (
              <p role="alert" className="mt-1.5 text-[15px] text-danger">
                {err.been}
              </p>
            )}
          </Group>
          <Field
            label={f.been === false ? 'What did you hear?' : 'Why should they go?'}
            multiline={3}
            value={f.text}
            onText={(text) => up({ text })}
            error={err.text}
            placeholder="What to order, where to sit, when to go"
            maxLength={400}
            id="rec-text"
          />
          {f.been === false && (
            <Field
              label="Where did you see it?"
              value={f.link ?? ''}
              onText={(link) => up({ link })}
              error={err.link}
              hint={siteOf(f.link) ? `Will show as \u201cSeen on ${siteOf(f.link)}\u201d` : 'Optional'}
              placeholder="Paste an Instagram, Reddit or X link"
              id="rec-link"
            />
          )}
          <Group label="Good to know" note="Optional">
            <Row>
              {TAGS.map((t) => (
                <Chip
                  key={t}
                  on={f.tags.includes(t)}
                  onClick={() => up({ tags: f.tags.includes(t) ? f.tags.filter((x) => x !== t) : [...f.tags, t] })}
                >
                  {t}
                </Chip>
              ))}
            </Row>
          </Group>
          <PhotoPicker value={f.photo} onChange={(photo) => up({ photo })} />
          {!ask &&
            (linking ? (
              <Group label="Which question does this answer?">
                <ul className="divide-y divide-border">
                  {s.asks
                    .filter((a) => a.by !== 'you')
                    .slice(0, 5)
                    .map((a) => (
                      <li key={a.id}>
                        <button
                          type="button"
                          className="w-full py-2.5 text-left hover:underline"
                          onClick={() => {
                            up({ askId: a.id })
                            setLinking(false)
                          }}
                        >
                          {a.title}
                        </button>
                      </li>
                    ))}
                </ul>
              </Group>
            ) : (
              <Button look="outline" className="justify-self-start" onClick={() => setLinking(true)}>
                <ChatCircleDotsIcon size={20} aria-hidden />
                Attach to a question
              </Button>
            ))}
        </>
      )}
    </div>,
    pl && (
      <Foot
        post={post}
        label="Recommend"
        onSubmit={submit}
        note={pl && f.been === false ? 'Shown as “Heard about it”' : undefined}
        worth={
          pl && f.been !== undefined
            ? s.worth((x) =>
                x.rec({
                  id: 'draft',
                  at: Date.now(),
                  place: pl.id,
                  text: f.text,
                  been: f.been!,
                  link: f.link,
                  askId: f.askId,
                }),
              )
            : undefined
        }
      />
    ),
  )
}

function ListForm({ frame, close }: FormProps) {
  const s = useStore(),
    c = s.composer!,
    post = usePost(),
    old = s.lists.find((l) => l.id === c.listId),
    key = 'list' + (c.listId ?? '')
  const d = (s.drafts[key] ?? old ?? {}) as {
    title?: string
    desc?: string
    items?: { place: string; note: string }[]
    photo?: string
  }
  const [f, setF] = useState({
      title: d.title ?? '',
      desc: d.desc ?? '',
      photo: d.photo,
      items: d.items ?? (c.placeId ? [{ place: c.placeId, note: '' }] : []),
    }),
    [err, setErr] = useState<{ title?: string; items?: string }>({})
  const up = (x: Partial<typeof f>) => {
    const n = { ...f, ...x }
    setF(n)
    setErr({})
    s.draft(key, n)
  }
  const earned = old && s.history.some((e) => e.ref === old.id && e.counts)
  const move = (i: number, by: number) => {
    const it = [...f.items]
    ;[it[i], it[i + by]] = [it[i + by], it[i]]
    up({ items: it })
  }
  const submit = () => {
    const e = {
      title: f.title.trim() ? undefined : 'Give it a name.',
      items: f.items.length < 2 ? 'Add at least two places.' : undefined,
    }
    if (e.title || e.items) return setErr(e)
    post.run(async () => {
      const l = await s.putList({ title: f.title.trim(), desc: f.desc.trim(), items: f.items, photo: f.photo }, old?.id)
      s.draft(key)
      close()
      go('list-' + l.id)
      say(
        old ? 'Collection updated' : 'Collection published',
        { label: 'Share it', run: () => s.setSheet({ kind: 'share', id: 'list-' + l.id }) },
        l.win,
      )
    })
  }
  return frame(
    <div className="grid gap-5">
      <Field
        label="Name"
        big
        value={f.title}
        onText={(title) => up({ title })}
        error={err.title}
        autoFocus
        placeholder="Sunday mornings in Jayanagar"
        maxLength={60}
        id="list-title"
      />
      <Field
        label="What ties these together?"
        multiline={2}
        value={f.desc}
        onText={(desc) => up({ desc })}
        placeholder="Who it's for, or when you'd use it"
        maxLength={180}
        id="list-desc"
      />
      {f.items.length > 0 && (
        <ol className="grid gap-3">
          {f.items.map((it, i) => {
            const p = s.place(it.place)
            return (
              <li key={it.place} className="rounded-tile card p-3">
                <div className="flex items-center gap-3">
                  <Picture place={p} className="h-14 w-18 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="title truncate text-lg">{p.name}</div>
                    <PlaceMeta p={p} className="block truncate" />
                  </div>
                  <div className="flex shrink-0">
                    {i > 0 && (
                      <button
                        type="button"
                        aria-label={`Move ${p.name} up`}
                        onClick={() => move(i, -1)}
                        className="grid size-10 place-items-center rounded-ctl hover:bg-accent"
                      >
                        <ArrowUpIcon size={18} aria-hidden />
                      </button>
                    )}
                    {i < f.items.length - 1 && (
                      <button
                        type="button"
                        aria-label={`Move ${p.name} down`}
                        onClick={() => move(i, 1)}
                        className="grid size-10 place-items-center rounded-ctl hover:bg-accent"
                      >
                        <ArrowDownIcon size={18} aria-hidden />
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`Remove ${p.name}`}
                      onClick={() => up({ items: f.items.filter((_, j) => j !== i) })}
                      className="grid size-10 place-items-center rounded-ctl hover:bg-accent"
                    >
                      <XIcon size={18} aria-hidden />
                    </button>
                  </div>
                </div>
                <Field
                  className="mt-2"
                  label={'Your note on ' + p.name}
                  hideLabel
                  value={it.note}
                  onText={(note) => up({ items: f.items.map((x, j) => (j === i ? { ...x, note } : x)) })}
                  placeholder="What should they know?"
                  id={'note-' + it.place}
                />
              </li>
            )
          })}
        </ol>
      )}
      <div>
        <PlacePicker
          key={f.items.length}
          label={f.items.length ? 'Add another place' : 'Add places'}
          exclude={f.items.map((i) => i.place)}
          onPick={(p) => p && up({ items: [...f.items, { place: p.id, note: '' }] })}
        />
        {err.items && (
          <p role="alert" className="mt-1.5 text-[15px] text-danger">
            {err.items}
          </p>
        )}
      </div>
      {f.items.length > 0 && (
        <div>
          <PhotoPicker value={f.photo} onChange={(photo) => up({ photo })} label="Use my own cover" />
          {!f.photo && <p className="meta mt-2">Without one, the first places make the cover.</p>}
        </div>
      )}
    </div>,
    <Foot
      post={post}
      label={old ? 'Save changes' : 'Publish'}
      onSubmit={submit}
      note={f.items.length ? plural(f.items.length, 'place') : undefined}
      worth={earned ? undefined : s.worth((x) => x.list({ id: old?.id ?? 'draft', at: Date.now(), items: f.items }))}
    />,
  )
}

function VisitForm({ frame, close }: FormProps) {
  const s = useStore(),
    c = s.composer!,
    post = usePost(),
    pl = s.place(c.placeId!)
  const [v, setV] = useState<Verdict>(),
    [text, setText] = useState(''),
    [photo, setPhoto] = useState<string>(),
    [err, setErr] = useState('')
  const tip = s.recs.find((r) => r.id === c.via)
  return frame(
    <div className="grid gap-5">
      <div className="flex items-center gap-3 rounded-tile card p-2">
        <Picture place={pl} className="h-14 w-18 shrink-0" />
        <div className="min-w-0">
          <div className="title truncate text-lg">{pl.name}</div>
          {tip ? (
            <span className="meta">Suggested by {s.person(tip.by).name}</span>
          ) : (
            <PlaceMeta p={pl} className="block truncate" />
          )}
        </div>
      </div>
      <Group label="How was it?">
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(VERDICT) as Verdict[]).map((k) => (
            <Chip
              key={k}
              on={v === k}
              className="h-auto flex-col justify-center gap-2 rounded-tile px-1 py-3.5"
              onClick={() => {
                setV(k)
                setErr('')
              }}
            >
              <Mood v={k} className="size-16" />
              {VERDICT[k]}
            </Chip>
          ))}
        </div>
        {err && (
          <p role="alert" className="mt-1.5 text-[15px] text-danger">
            {err}
          </p>
        )}
      </Group>
      <Field
        label="Anything to pass on?"
        multiline={3}
        value={text}
        onText={setText}
        placeholder="What you ordered, what you'd do differently"
        id="visit-text"
      />
      <PhotoPicker value={photo} onChange={setPhoto} />
    </div>,
    <Foot
      post={post}
      label="Share visit"
      note={tip ? `${s.person(tip.by).name.split(' ')[0]} will see this` : undefined}
      worth={s.worth((x) => x.visit({ id: 'draft', at: Date.now(), place: pl.id, text, photo }))}
      onSubmit={() => {
        if (!v) return setErr('Pick the closest one.')
        post.run(async () => {
          const win = await s.addVisit({ place: pl.id, verdict: v, text: text.trim(), via: c.via, photo })
          close()
          say('Thanks. Your visit is shared', undefined, win)
        })
      }}
    />,
  )
}

const KINDS = [
  ['ask', 'Ask', 'Get places from people who know the area', 'ask', 'field-peach text-on-field'],
  ['rec', 'Recommend a place', 'One place and why it is worth going', 'filter', 'field-orange text-on-field'],
  ['list', 'Make a collection', 'A few places with notes, on one shareable page', 'lists', 'field-blue text-on-field'],
] as const

/** One composer for everything a person can post. */
export function Composer() {
  const s = useStore(),
    c = s.composer,
    close = () => s.openComposer(null)
  if (!c) return null
  const title = {
    pick: 'What would you like to share?',
    ask: 'Ask the community',
    rec: 'Recommend a place',
    list: c.listId ? 'Edit collection' : 'New collection',
    visit: 'Your visit',
  }[c.kind]
  const frame = (body: ReactNode, foot: ReactNode) => (
    <Sheet open onClose={close} title={title} footer={foot} wide>
      {body}
    </Sheet>
  )
  const p = { frame, close }
  if (c.kind === 'pick')
    return (
      <Sheet open onClose={close} title={title}>
        <ul className="grid gap-2.5 pb-[env(safe-area-inset-bottom)]">
          {KINDS.map(([k, t, line, art, look]) => (
            <li key={k}>
              <button
                type="button"
                onClick={() => s.openComposer({ kind: k })}
                className={cn(
                  'flex w-full items-center gap-4 rounded-tile py-3.5 pr-5 pl-3.5 text-left hover:opacity-90',
                  look,
                )}
              >
                <span className="size-17 shrink-0">
                  <Art name={art} />
                </span>
                <span>
                  <span className="title block text-xl">{t}</span>
                  <span className="block text-base opacity-80">
                    {line}
                    {s.drafts[k] ? ' · Draft saved' : ''}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    )
  return c.kind === 'ask' ? (
    <AskForm {...p} />
  ) : c.kind === 'rec' ? (
    <RecForm {...p} />
  ) : c.kind === 'list' ? (
    <ListForm {...p} />
  ) : (
    <VisitForm {...p} />
  )
}
