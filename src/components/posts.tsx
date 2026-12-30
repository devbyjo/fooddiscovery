import type { ReactNode } from 'react'
import {
  ArrowSquareOutIcon,
  BookmarkSimpleIcon,
  ChatCircleIcon,
  ShareFatIcon,
  FlagIcon,
  ThumbsUpIcon,
  TrashIcon,
} from '@phosphor-icons/react'
import { cn } from '../lib/cn'
import { PRICE, VERDICT, type Ask, type List, type Place, type Post, type Rec, type Visit } from '../lib/data'
import { siteOf } from '../lib/buzz'
import { LIVE } from '../lib/live'
import { buzz } from '../lib/feel'
import { go, plural, useStore, when } from '../lib/store'
import { Dish, Mood, TINT } from './Art'
import { LevelMark } from './progress'
import { Act, Avatar, Been, Button } from './ui'

/** A member's photo when there is one, a drawing of the dish when there isn't. */
export const Picture = ({
  photo,
  place,
  className,
  tint,
}: {
  photo?: string
  place: Place
  className?: string
  tint?: string
}) => (
  <div
    className={cn('overflow-hidden rounded-tile', className)}
    style={photo ? undefined : { background: tint ?? TINT[place.dish] }}
  >
    {photo ? (
      <img src={photo} alt={`Photo from ${place.name}`} className="size-full object-cover" />
    ) : (
      <Dish kind={place.dish} className="p-[5%]" />
    )}
  </div>
)
/** How much a tip is worth reading first: from someone who's been, and backed by others who have. */
export const strength = (r: Rec) => (r.been ? 4 : 0) + r.upBeen + r.up * 0.4
export const A = ({
  to,
  className,
  children,
  label,
}: {
  to: string
  className?: string
  children: ReactNode
  label?: string
}) => (
  <a href={'#' + to} aria-label={label} className={cn('rounded-xs underline-offset-3 hover:underline', className)}>
    {children}
  </a>
)
export const PlaceMeta = ({ p, className }: { p: Place; className?: string }) => (
  <span className={cn('meta', className)}>
    {p.spot === p.area ? p.area : `${p.spot}, ${p.area}`} ·{' '}
    {p.added ? (
      'New on Tindi'
    ) : (
      <>
        {p.cuisine}
        {p.price && `\u00a0·\u00a0${PRICE[p.price]}`}
      </>
    )}
  </span>
)

/** Where a second-hand tip came from. */
export const SeenOn = ({ link }: { link?: string }) => {
  const site = siteOf(link)
  return site ? (
    <a
      href={link!.trim()}
      target="_blank"
      rel="noreferrer nofollow"
      className="inline-flex items-center gap-1 py-1 text-[15px] font-semibold text-interactive underline-offset-3 hover:underline"
    >
      Seen on {site}
      <ArrowSquareOutIcon size={15} aria-hidden />
    </a>
  ) : null
}

/** Why is this in my feed? Every post answers that in plain words. */
export function useReason() {
  const s = useStore()
  return (p: Post) => {
    if (p.by === 'you') return 'Your post'
    if (s.following.includes(p.by)) return 'You follow ' + s.person(p.by).name.split(' ')[0]
    const area = p.kind === 'ask' ? p.area : p.kind === 'list' ? undefined : s.place(p.place).area
    if (area && s.me.areas.includes(area)) return 'In ' + area + ', one of your areas'
    return 'From the community'
  }
}
const Byline = ({
  p,
  children,
  className,
  why,
}: {
  p: Post
  children: ReactNode
  className?: string
  why?: string
}) => {
  const s = useStore(),
    who = s.person(p.by)
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <a href={'#person-' + who.id} aria-label={who.name} className="rounded-full">
        <Avatar who={who} />
      </a>
      <div className="min-w-0 leading-tight">
        <div className="truncate">
          <A to={'person-' + who.id} className="font-semibold">
            {who.name}
          </A>{' '}
          <LevelMark id={who.id} /> {children}
        </div>
        <div className="mt-0.5 truncate text-[15px] opacity-70">
          {when(p.at)}
          {why && ' · ' + why}
        </div>
      </div>
    </div>
  )
}

export function SaveAct({
  kind,
  id,
  name,
  via,
  tone,
}: {
  kind: 'place' | 'list' | 'ask'
  id: string
  name: string
  via?: string
  tone?: string
}) {
  const s = useStore(),
    on = s.isSaved(kind, id)
  return (
    <Act
      label={(on ? 'Remove from saved: ' : 'Save ') + name}
      on={on}
      onClick={() => s.save(kind, id, via)}
      className={tone}
    >
      <span key={String(on)} className={on ? 'drop' : ''}>
        <BookmarkSimpleIcon size={22} weight={on ? 'fill' : 'bold'} aria-hidden />
      </span>
      <span className="max-[380px]:hidden">{on ? 'Saved' : 'Save'}</span>
    </Act>
  )
}
/** One kind of thanks, for tips and comments alike. It says how many people meant it. */
export function Helpful({
  on,
  n,
  mine,
  what,
  onPress,
  small,
}: {
  on: boolean
  n: number
  mine: boolean
  what: string
  onPress: () => void
  small?: boolean
}) {
  if (mine)
    return n > 0 ? (
      <span className="inline-flex h-11 items-center gap-1.5 text-[15px] font-medium text-muted-foreground tabular-nums">
        <ThumbsUpIcon size={small ? 18 : 22} aria-hidden />
        {plural(n, 'person', 'people')} found this helpful
      </span>
    ) : null
  return (
    <Act
      label={`Helpful: ${what}${n > 0 ? `. ${plural(n, 'person', 'people')} so far` : ''}`}
      on={on}
      onClick={() => {
        if (!on) buzz(12)
        onPress()
      }}
      className={cn('press', on && 'text-interactive', small && 'h-9')}
    >
      <span key={String(on)} className={cn('relative', on && 'thumb')}>
        <ThumbsUpIcon size={small ? 18 : 22} weight={on ? 'fill' : 'bold'} aria-hidden />
      </span>
      Helpful
      {n > 0 && (
        <span className="inline-block overflow-hidden">
          <span key={n} className={cn('inline-block', on && 'roll')}>
            {n}
          </span>
        </span>
      )}
    </Act>
  )
}
export function VoteAct({ rec }: { rec: Rec }) {
  const s = useStore(),
    on = s.joined && s.up.includes(rec.id)
  return (
    <Helpful
      on={on}
      n={rec.up + (on ? 1 : 0)}
      mine={rec.by === 'you'}
      what={s.place(rec.place).name}
      onPress={() => s.vote(rec.id)}
    />
  )
}
const ShareAct = ({ to, tone }: { to: string; tone?: string }) => {
  const s = useStore()
  return (
    <Act label="Share" onClick={() => s.setSheet({ kind: 'share', id: to })} className={tone}>
      <ShareFatIcon size={22} aria-hidden />
    </Act>
  )
}
export const DeleteAct = ({ p, tone }: { p: Post; tone?: string }) => {
  const s = useStore()
  if (LIVE && p.by !== 'you')
    return (
      <Act
        label="Report post"
        className={tone}
        onClick={() => s.gate(() => s.setSheet({ kind: 'report', id: `${p.kind}s-${p.id}` }))}
      >
        <FlagIcon size={21} aria-hidden />
      </Act>
    ) // everyone else's can be flagged instead
  if (p.by !== 'you' || !s.joined) return null
  return (
    <Act label="Delete post" className={tone} onClick={() => s.removePost(p)}>
      <TrashIcon size={21} aria-hidden />
    </Act>
  )
}
const TalkAct = ({ id, to, tone }: { id: string; to: string; tone?: string }) => {
  const s = useStore(),
    n = s.comments.filter((c) => c.on === id).length
  return (
    <Act label={plural(n, 'comment')} onClick={() => go(to)} className={tone}>
      <ChatCircleIcon size={22} aria-hidden />
      {n > 0 && n}
    </Act>
  )
}

function AskPost({ p }: { p: Ask }) {
  const s = useStore(),
    why = useReason()(p)
  const ids = [...new Set(s.recs.filter((r) => r.askId === p.id).map((r) => r.place))]
  return (
    <div className="rounded-tile field-peach p-5 pb-3 text-on-field @xl:p-6 @xl:pb-3.5">
      <Byline p={p} why={why}>
        asks
      </Byline>
      <h2 className="display mt-4 text-[30px] @xl:text-[38px]">
        <a href={'#ask-' + p.id} className="hover:underline hover:decoration-2 hover:underline-offset-4">
          {p.title}
        </a>
      </h2>
      {ids.length > 0 ? (
        <ul className="mt-5 grid gap-2">
          {ids.slice(0, 2).map((id) => {
            const pl = s.place(id),
              n = s.recs.filter((r) => r.askId === p.id && r.place === id).length
            return (
              <li key={id}>
                <a
                  href={'#ask-' + p.id}
                  className="flex items-center gap-3 rounded-tile bg-on-field/6 p-1.5 pr-3 hover:bg-on-field/10"
                >
                  <Picture place={pl} className="h-12 w-16 shrink-0" />
                  <span className="min-w-0 flex-1 truncate font-semibold">{pl.name}</span>
                  <span className="shrink-0 text-[15px] opacity-75">
                    {n > 1
                      ? `${n} people agree`
                      : 'by ' + s.person(s.recs.find((r) => r.askId === p.id && r.place === id)!.by).name.split(' ')[0]}
                  </span>
                </a>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="mt-3 text-lg">No answers yet. Know a place?</p>
      )}
      <div className="mt-3 flex items-center gap-3">
        <Button look="inverse" small onClick={() => s.openComposer({ kind: 'rec', askId: p.id })}>
          Recommend a place
        </Button>
        {ids.length > 2 && (
          <A to={'ask-' + p.id} className="px-1 text-[15px] font-semibold @max-xl:hidden">
            See all {ids.length} places
          </A>
        )}
        <span className="ml-auto flex gap-4">
          <TalkAct id={p.id} to={'ask-' + p.id} tone="text-on-field hover:bg-on-field/8" />
          <ShareAct to={'ask-' + p.id} tone="text-on-field hover:bg-on-field/8" />
          <DeleteAct p={p} tone="text-on-field hover:bg-on-field/8" />
        </span>
      </div>
    </div>
  )
}

function RecPost({ p }: { p: Rec }) {
  const s = useStore(),
    pl = s.place(p.place),
    why = useReason()(p)
  return (
    <div>
      <Byline p={p} why={why}>
        recommends
      </Byline>
      <a href={'#rec-' + p.id} aria-label={'Open recommendation for ' + pl.name} className="mt-3 block rounded-tile">
        <Picture photo={p.photo} place={pl} className="aspect-[3/2]" />
      </a>
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
        <h2 className="display text-[32px]">
          <A to={'place-' + pl.id}>{pl.name}</A>
        </h2>
        <Been been={p.been} />
      </div>
      <PlaceMeta p={pl} />
      <p className="voice mt-2.5 text-lg">{p.text}</p>
      <SeenOn link={p.link} />
      <div className="mt-2 flex items-center gap-5">
        <VoteAct rec={p} />
        <TalkAct id={p.id} to={'rec-' + p.id} />
        <SaveAct kind="place" id={pl.id} name={pl.name} via={p.id} />
        <span className="ml-auto flex gap-4">
          <DeleteAct p={p} />
          <ShareAct to={'rec-' + p.id} />
        </span>
      </div>
    </div>
  )
}

/** The first places in the list, cropped side by side: the list is its own cover. */
export function ListCover({ l, className }: { l: List; className?: string }) {
  const s = useStore()
  if (l.photo) return <img src={l.photo} alt="" className={cn('w-full object-cover', className)} />
  const kinds = [...new Set(l.items.map((i) => s.place(i.place).dish))].slice(0, 3)
  return (
    <div className={cn('flex w-full items-end justify-center px-[4%] pt-6', className)}>
      {kinds.map((k) => (
        <div key={k} className="h-full max-w-[40%] flex-1 px-[2%]">
          <Dish kind={k} floor />
        </div>
      ))}
    </div>
  )
}
export function ListTile({ l, className }: { l: List; className?: string }) {
  const s = useStore()
  return (
    <a
      href={'#list-' + l.id}
      className={cn('group flex flex-col overflow-hidden rounded-tile field-blue text-on-field', className)}
    >
      <ListCover l={l} className="h-32" />
      <span className="flex flex-1 flex-col p-4">
        <span className="title text-xl text-balance group-hover:underline">{l.title}</span>
        <span className="mt-auto pt-3 text-[15px] opacity-80">
          {s.person(l.by).name} · {plural(l.items.length, 'place')}
        </span>
      </span>
    </a>
  )
}
function ListPost({ p }: { p: List }) {
  const s = useStore(),
    why = useReason()(p),
    tone = 'text-on-field hover:bg-on-field/8'
  return (
    <div className="overflow-hidden rounded-tile field-blue text-on-field">
      <a href={'#list-' + p.id} aria-label={'Open ' + p.title} className="block focus-visible:-outline-offset-4">
        <ListCover l={p} className="h-44 @xl:h-52" />
      </a>
      <div className="p-5 pb-2 @xl:p-6 @xl:pb-3">
        <h2 className="display text-[30px] @xl:text-[38px]">
          <a href={'#list-' + p.id} className="hover:underline hover:decoration-2 hover:underline-offset-4">
            {p.title}
          </a>
        </h2>
        <p className="mt-2 text-lg leading-normal opacity-90">{p.desc}</p>
        <Byline p={p} why={why} className="mt-4">
          collected {plural(p.items.length, 'place')}
        </Byline>
        <div className="mt-2 flex items-center gap-5">
          <SaveAct kind="list" id={p.id} name={p.title} tone={tone} />
          <TalkAct id={p.id} to={'list-' + p.id} tone={tone} />
          <span className="ml-auto flex gap-4">
            <DeleteAct p={p} tone={tone} />
            <ShareAct to={'list-' + p.id} tone={tone} />
          </span>
        </div>
      </div>
      <span className="sr-only">{s.isSaved('list', p.id) ? 'Saved' : ''}</span>
    </div>
  )
}

function VisitPost({ p }: { p: Visit }) {
  const s = useStore(),
    pl = s.place(p.place),
    tip = p.via && s.recs.find((r) => r.id === p.via)
  return (
    <div className="flex gap-4">
      <div className="min-w-0 flex-1">
        <Byline p={p}>went to</Byline>
        <h2 className="title mt-3 text-[22px]">
          <A to={'place-' + pl.id}>{pl.name}</A>
        </h2>
        <p className="mt-1.5 flex items-center gap-2 font-semibold">
          <Mood v={p.verdict} className="size-8 shrink-0" />
          {VERDICT[p.verdict]}
        </p>
        {p.text && <p className="voice mt-1 text-lg">{p.text}</p>}
        {tip && tip.by !== p.by && (
          <p className="meta mt-1.5">
            On{' '}
            <A to={'rec-' + tip.id} className="font-semibold text-foreground">
              {tip.by === 'you' ? 'your' : s.person(tip.by).name.split(' ')[0] + "'s"} tip
            </A>
          </p>
        )}
        <div className="mt-1 flex gap-5">
          <SaveAct kind="place" id={pl.id} name={pl.name} via={p.via} />
          <DeleteAct p={p} />
        </div>
      </div>
      <a href={'#place-' + pl.id} tabIndex={-1} aria-hidden className="mt-1 shrink-0">
        <Picture photo={p.photo} place={pl} className="size-26 @xl:size-32" />
      </a>
    </div>
  )
}

/** One post component, four shapes. The shape tells you what it is before you read it. */
export function PostCard({ post }: { post: Post }) {
  return (
    <article>
      {post.kind === 'ask' ? (
        <AskPost p={post} />
      ) : post.kind === 'rec' ? (
        <RecPost p={post} />
      ) : post.kind === 'list' ? (
        <ListPost p={post} />
      ) : (
        <VisitPost p={post} />
      )}
    </article>
  )
}

/** `n` numbers it as a stop on the way through a collection, and `done` marks the ones you've been to. */
export function PlaceRow({
  p,
  line,
  right,
  as = 'h3',
  n,
  done,
}: {
  p: Place
  line?: ReactNode
  right?: ReactNode
  as?: 'h2' | 'h3'
  n?: number
  done?: boolean
}) {
  const H = as
  return (
    <div className="flex items-start gap-4">
      <a href={'#place-' + p.id} tabIndex={-1} aria-hidden className="relative z-10">
        <Picture place={p} className="h-20 w-26 @xl:h-24 @xl:w-32" />
        {n && (
          <span
            className={cn(
              'title absolute -top-2 -left-2 grid size-7.5 place-items-center rounded-full text-[15px] ring-3 ring-background',
              done ? 'bg-secondary text-secondary-foreground' : 'bg-foreground text-background',
            )}
          >
            {n}
          </span>
        )}
      </a>
      <div className="min-w-0 flex-1">
        <H className="title text-xl">
          <A to={'place-' + p.id}>{p.name}</A>
        </H>
        <PlaceMeta p={p} className="block" />
        {line && <div className="mt-1.5">{line}</div>}
      </div>
      {right}
    </div>
  )
}
export function AskRow({ a }: { a: Ask }) {
  const s = useStore(),
    n = new Set(s.recs.filter((r) => r.askId === a.id).map((r) => r.place)).size
  return (
    <a href={'#ask-' + a.id} className="group block py-3.5">
      <span className="title block text-lg text-pretty group-hover:underline">{a.title}</span>
      <span className="meta mt-1 block">
        {s.person(a.by).name.split(' ')[0]} · {a.area ?? 'Anywhere'} · {n ? plural(n, 'place') : 'No answers yet'}
      </span>
    </a>
  )
}
