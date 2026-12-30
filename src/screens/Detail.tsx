import { Fragment, useState, type ReactNode } from 'react'
import {
  ArrowsDownUpIcon,
  BookmarkSimpleIcon,
  CaretRightIcon,
  CheckCircleIcon,
  NavigationArrowIcon,
  PencilSimpleIcon,
  PlusIcon,
  ShareFatIcon,
} from '@phosphor-icons/react'
import { INTENTS, PRICE, VERDICT, type Rec } from '../lib/data'
import { go, plural, useStore, when } from '../lib/store'
import {
  A,
  AskRow,
  DeleteAct,
  SeenOn,
  ListCover,
  ListTile,
  Picture,
  PlaceRow,
  SaveAct,
  strength,
  VoteAct,
} from '../components/posts'
import { FollowButton } from '../components/people'
import { pin } from '../lib/geo'
import { Art, Dish, Mood } from '../components/Art'
import { Around, away, Keep, Like, Shelf } from '../components/cards'
import { Bar as Top, Foot } from '../components/Slots'
import { onGoogle, Photos } from '../components/Photos'
import { Talk } from '../components/Talk'
import { Bar, LastOne, LevelMark } from '../components/progress'
import { because, match } from '../lib/taste'
import { mentions } from '../lib/buzz'
import { Outside } from './Buzz'
import { Avatar, Been, Button, Chip, Empty } from '../components/ui'

const Page = ({ children }: { children: ReactNode }) => <div className="px-5 pt-1 pb-34">{children}</div>
/** Sharing sits in the same corner of every page. */
const ShareIt = ({ to }: { to: string }) => {
  const s = useStore()
  return (
    <button
      type="button"
      aria-label="Share"
      onClick={() => s.setSheet({ kind: 'share', id: to })}
      className="press grid size-11 place-items-center rounded-full hover:bg-accent"
    >
      <ShareFatIcon size={23} aria-hidden />
    </button>
  )
}
const Main = 'h-13 flex-1 text-[17px]'
const Gone = ({ what }: { what: string }) => (
  <Page>
    <Empty
      mood="lost"
      title={`This ${what} isn't here any more`}
      text="It may have been deleted by the person who posted it."
      action={<Button onClick={() => go('home')}>Back to the map</Button>}
    />
  </Page>
)

export function Voice({ r }: { r: Rec }) {
  const s = useStore(),
    w = s.person(r.by)
  return (
    <div className="flex gap-3">
      <a href={'#person-' + w.id} aria-label={w.name} className="self-start rounded-full">
        <Avatar who={w} size={36} />
      </a>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3">
          <A to={'person-' + w.id} className="font-semibold">
            {w.name}
          </A>
          <LevelMark id={w.id} className="-ml-1.5" />
          <Been been={r.been} />
        </div>
        {r.photo && <img src={r.photo} alt={'Photo from ' + w.name} className="mt-2 max-h-72 rounded-tile" />}
        <p className="voice mt-0.5 text-lg">{r.text}</p>
        <SeenOn link={r.link} />
        {r.tags.length > 0 && <p className="meta mt-1">{r.tags.join(' · ')}</p>}
        <div className="flex items-center gap-3">
          <VoteAct rec={r} />
          {r.upBeen > 0 && <span className="meta">{r.upBeen} of them have been</span>}
          <span className="ml-auto">
            <DeleteAct p={r} />
          </span>
        </div>
      </div>
    </div>
  )
}

export function AskPage({ id }: { id: string }) {
  const s = useStore(),
    a = s.asks.find((x) => x.id === id),
    [sort, setSort] = useState<'best' | 'new'>('best')
  if (!a) return <Gone what="question" />
  const recs = s.recs.filter((r) => r.askId === id),
    who = s.person(a.by)
  const groups = [...new Set(recs.map((r) => r.place))]
    .map((p) => {
      const rs = recs.filter((r) => r.place === p).sort((x, y) => strength(y) - strength(x))
      return {
        p: s.place(p),
        rs,
        best: rs.reduce((n, r) => n + strength(r), 0),
        last: Math.max(...rs.map((r) => r.at)),
      }
    })
    .sort((x, y) => (sort === 'best' ? y.best - x.best : y.last - x.last))
  const related = s.lists
    .filter((l) =>
      l.items.some((i) => {
        const p = s.place(i.place)
        return (!a.area || p.area === a.area) && (!a.cat || p.cats.includes(a.cat))
      }),
    )
    .slice(0, 2)
  const others = s.asks
    .filter((x) => x.id !== id && x.by !== 'you')
    .sort((x, y) => Number(y.area === a.area) - Number(x.area === a.area) || y.at - x.at)
    .slice(0, 3)
  return (
    <Page>
      <Top name={a.title}>
        <SaveAct kind="ask" id={id} name="question" tone="mx-0 text-foreground" />
        <ShareIt to={'ask-' + id} />
      </Top>
      <article className="rounded-tile field-peach p-5 text-on-field">
        <div className="mb-4 flex items-center gap-3">
          <Avatar who={who} />
          <div className="flex-1 leading-tight">
            <A to={'person-' + who.id} className="font-semibold">
              {who.name}
            </A>{' '}
            asks
            <div className="mt-0.5 text-[15px] opacity-75">
              {[when(a.at), a.area, a.budget && a.budget + ' per person'].filter(Boolean).join(' · ')}
            </div>
          </div>
          <DeleteAct p={a} tone="text-on-field hover:bg-on-field/8" />
        </div>
        <h1 className="display text-[31px] @xl:text-[36px]">{a.title}</h1>
        {a.body && <p className="mt-3 text-lg leading-normal">{a.body}</p>}
        {a.photo && <img src={a.photo} alt="Added to the question" className="mt-4 max-h-80 rounded-tile" />}
      </article>
      <section className="mt-9" aria-label="Recommended places">
        <div className="flex items-center justify-between gap-3">
          <h2 className="display text-[26px]">
            {groups.length ? plural(groups.length, 'place') + ' recommended' : 'No places yet'}
          </h2>
          {groups.length > 1 && (
            <Button look="outline" small onClick={() => setSort(sort === 'best' ? 'new' : 'best')}>
              <ArrowsDownUpIcon size={17} aria-hidden />
              {sort === 'best' ? 'Most agreed' : 'Newest'}
            </Button>
          )}
        </div>
        {groups.length ? (
          <ol className="mt-5 grid gap-10">
            {groups.map(({ p, rs }) => (
              <li key={p.id}>
                <PlaceRow p={p} right={<Keep p={p} via={rs[0].id} className="-mt-1.5 -mr-2.5 hover:bg-accent" />} />
                <div className="mt-4 grid gap-4 @xl:ml-36">
                  {rs.map((r) => (
                    <Voice key={r.id} r={r} />
                  ))}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <div className="mt-3">
            <p className="text-lg">
              {a.by === 'you'
                ? "We'll put answers in Activity as they come in."
                : 'Know somewhere that fits? You would be the first to answer.'}
            </p>
            {related.length > 0 && (
              <>
                <h3 className="mt-6 mb-3 font-semibold">These collections might help meanwhile</h3>
                <div className="grid gap-3 @xl:grid-cols-2">
                  {related.map((l) => (
                    <ListTile key={l.id} l={l} />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </section>
      <div className="mt-12 border-t border-border pt-7">
        <Talk on={id} askId={id} title="Talk" />
      </div>
      {others.length > 0 && (
        <section className="mt-12">
          <h2 className="display text-[26px]">Others are asking</h2>
          <div className="mt-1 divide-y divide-border">
            {others.map((x) => (
              <AskRow key={x.id} a={x} />
            ))}
          </div>
        </section>
      )}
      <Foot>
        {a.by === 'you' ? (
          <Button className={Main} onClick={() => s.setSheet({ kind: 'share', id: 'ask-' + id })}>
            <ShareFatIcon size={21} aria-hidden />
            Send it to someone who knows
          </Button>
        ) : (
          <Button className={Main} onClick={() => s.openComposer({ kind: 'rec', askId: id })}>
            <PlusIcon size={20} aria-hidden />
            Recommend a place
          </Button>
        )}
      </Foot>
    </Page>
  )
}

export function RecPage({ id }: { id: string }) {
  const s = useStore(),
    r = s.recs.find((x) => x.id === id),
    ask = r?.askId && s.asks.find((a) => a.id === r.askId)
  if (!r) return <Gone what="recommendation" />
  const p = s.place(r.place),
    kept = s.isSaved('place', p.id),
    who = s.person(r.by),
    more = s.recs.filter((x) => x.by === r.by && x.id !== id)
  return (
    <Page>
      <Top name={p.name}>
        <ShareIt to={'rec-' + id} />
      </Top>
      <article>
        <div className="flex items-center gap-3">
          <a href={'#person-' + who.id} aria-label={who.name} className="rounded-full">
            <Avatar who={who} size={46} />
          </a>
          <div className="flex-1 leading-tight">
            <A to={'person-' + who.id} className="font-semibold">
              {who.name}
            </A>{' '}
            <LevelMark id={who.id} />
            <div className="mt-0.5 flex flex-wrap gap-x-2.5 text-[15px]">
              <Been been={r.been} />
              <span className="text-muted-foreground">{when(r.at)}</span>
            </div>
          </div>
          <DeleteAct p={r} />
        </div>
        <h1 className="voice mt-4 text-[24px] leading-[1.27] font-semibold text-pretty">{r.text}</h1>
        <SeenOn link={r.link} />
        {r.photo && <Picture photo={r.photo} place={p} className="mt-4 aspect-[3/2]" />}
        <a
          href={'#place-' + p.id}
          className="press group mt-5 flex items-center gap-4 overflow-hidden rounded-tile card pr-4"
        >
          <Picture place={p} className="size-26 shrink-0 rounded-none" />
          <span className="flex-1">
            <span className="title block text-[21px] group-hover:underline">{p.name}</span>
            <span className="meta block">
              {[p.cuisine, p.price && PRICE[p.price]].filter(Boolean).join(' · ')}
              <br />
              {p.area}
            </span>
          </span>
          <CaretRightIcon size={19} aria-hidden className="shrink-0 text-muted-foreground" />
        </a>
        {r.tags.length > 0 && (
          <p className="mt-4 text-[15px]">
            <span className="text-muted-foreground">Good to know: </span>
            {r.tags.join(', ')}
          </p>
        )}
        <div className="mt-3">
          <VoteAct rec={r} />
        </div>
      </article>
      {ask && (
        <a href={'#ask-' + ask.id} className="mt-5 block rounded-tile field-peach p-4 text-on-field hover:underline">
          <span className="block text-[15px] opacity-75">In answer to</span>
          <span className="title text-lg">{ask.title}</span>
        </a>
      )}
      <div className="mt-8 border-t border-border pt-7">
        <Talk on={id} />
      </div>
      {more.length > 0 && (
        <Shelf title={`More from ${who.name.split(' ')[0]}`}>
          {more.slice(0, 7).map((x) => (
            <PlaceTip key={x.id} r={x} />
          ))}
        </Shelf>
      )}
      <Around p={p} title="Close by" />
      <Foot>
        <Button className={Main} onClick={() => go('place-' + p.id)}>
          See the place
        </Button>
        <Button look="outline" className="h-13 px-5" aria-pressed={kept} onClick={() => s.save('place', p.id, id)}>
          <BookmarkSimpleIcon size={21} weight={kept ? 'fill' : 'bold'} aria-hidden />
          {kept ? 'Saved' : 'Save'}
        </Button>
      </Foot>
    </Page>
  )
}
const PlaceTip = ({ r }: { r: Rec }) => {
  const s = useStore(),
    p = s.place(r.place)
  return (
    <li className="w-52 shrink-0 snap-start">
      <a href={'#rec-' + r.id} className="press group block">
        <Picture photo={r.photo} place={p} className="aspect-[4/3]" />
        <span className="title mt-2.5 block truncate text-[17px] group-hover:underline">{p.name}</span>
        <span className="voice line-clamp-2 text-[15px] leading-snug text-muted-foreground">{r.text}</span>
      </a>
    </li>
  )
}

export function PlacePage({ id }: { id: string }) {
  const s = useStore(),
    p = s.places.find((x) => x.id === id),
    [all, setAll] = useState(false)
  if (!p) return <Gone what="place" />
  const recs = s.recs.filter((r) => r.place === id).sort((a, b) => strength(b) - strength(a)),
    visits = s.visits.filter((v) => v.place === id),
    lists = s.lists.filter((l) => l.items.some((i) => i.place === id)),
    asks = s.asks.filter((a) => s.recs.some((r) => r.askId === a.id && r.place === id))
  const been = s.beenTo(id),
    me = been.includes('you'),
    via = s.saved.place.find((x) => x.id === id)?.via
  const why = s.joined && s.me.eats ? match(p, s.me.eats, s.me.areas) : undefined,
    top = recs[0],
    rest = recs.slice(1),
    few = all ? rest : rest.slice(0, 2)
  const spot = pin(p),
    dist = spot && s.you && away(s.you, spot),
    shot = recs.find((r) => r.photo)?.photo ?? visits.find((v) => v.photo)?.photo,
    name = (x: string) => (x === 'you' ? 'You' : s.person(x).name.split(' ')[0])
  const add = () => s.openComposer({ kind: 'rec', placeId: id })
  return (
    <Page>
      <Top name={p.name}>
        <ShareIt to={'place-' + id} />
        <Keep p={p} className="hover:bg-accent" />
      </Top>
      <span aria-hidden className="ambient absolute inset-x-0 top-0 -z-10 h-80">
        <Dish kind={p.dish} />
      </span>
      <header className="flex items-center gap-3">
        <div className="flex-1">
          <h1 className="display text-[34px]">{p.name}</h1>
          <p className="mt-1.5 text-[16px] leading-snug text-(--glass-quiet)">
            {[p.added ? 'New on Tindi' : p.cuisine, p.price && PRICE[p.price], dist || p.area]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <span className="size-26 shrink-0">
          <Art name={`s-${p.dish}`} />
        </span>
      </header>
      {top ? (
        <a href={'#rec-' + top.id} className="press mt-4 block rounded-tile field-peach p-4 text-on-field">
          <span className="voice block text-[19px] leading-[1.32] font-semibold">{top.text}</span>
          <span className="mt-3 flex items-center gap-2 text-[15px]">
            <Avatar who={s.person(top.by)} size={28} />
            <span className="font-semibold">{s.person(top.by).name}</span>
            {top.been && (
              <span className="inline-flex items-center gap-1">
                <CheckCircleIcon size={16} weight="fill" aria-hidden />
                Been there
              </span>
            )}
          </span>
        </a>
      ) : (
        !mentions(id).length && (
          <button
            type="button"
            onClick={add}
            className="press mt-4 block w-full rounded-tile field-peach p-4 text-left text-on-field"
          >
            <span className="title block text-xl">Nobody has written about it yet</span>
            <span className="mt-1 block">Eaten here? Tell people what to order.</span>
          </button>
        )
      )}
      {why && why.score > 2.5 && why.why.length > 0 && (
        <p className="mt-4 flex items-center gap-2.5 font-semibold text-interactive">
          <Avatar who={s.person('you')} size={30} />
          {because(why.why)}
        </p>
      )}
      {been.length > 0 && (
        <p className="mt-3 flex items-center gap-2.5">
          <span className="flex -space-x-2.5">
            {been.slice(0, 4).map((x) => (
              <a
                key={x}
                href={'#' + (x === 'you' ? 'profile' : 'person-' + x)}
                aria-label={name(x)}
                className="rounded-full"
              >
                <Avatar who={s.person(x)} size={34} className="ring-2 ring-background" />
              </a>
            ))}
          </span>
          <span className="font-semibold">
            {been.length === 1
              ? `${name(been[0])} ate here`
              : been.length === 2
                ? `${name(been[0])} and ${name(been[1])} ate here`
                : `${name(been[0])}, ${name(been[1])} and ${plural(been.length - 2, 'other')} ate here`}
          </span>
        </p>
      )}
      <Photos p={p} />
      <LastOne p={p} />
      {p.good.length > 0 && (
        <ul aria-label="Good for" className="mt-4 flex flex-wrap gap-2">
          {p.good.map((g) => (
            <li key={g}>
              <Chip
                onClick={() => {
                  s.setFilters({ good: g })
                  go('explore')
                }}
              >
                {INTENTS[g].label}
              </Chip>
            </li>
          ))}
        </ul>
      )}
      {shot && <Picture photo={shot} place={p} className="mt-5 aspect-[16/10]" />}
      {(rest.length > 0 || visits.length > 0) && (
        <section className="mt-10" aria-labelledby="say">
          <div className="flex items-end justify-between gap-3">
            <h2 id="say" className="display text-[26px]">
              What people say
            </h2>
            <Button look="ghost" small className="-mr-2 -mb-1.5 text-interactive" onClick={add}>
              Add yours
            </Button>
          </div>
          <div className="mt-5 grid gap-6">
            {few.map((r) => (
              <Voice key={r.id} r={r} />
            ))}
            {visits.map((v) => {
              const w = s.person(v.by)
              return (
                <div key={v.id} className="flex gap-3">
                  <Avatar who={w} size={36} />
                  <div>
                    <A to={'person-' + w.id} className="font-semibold">
                      {w.name}
                    </A>{' '}
                    <span className="meta">went {when(v.at)}</span>
                    <p className="mt-1 flex items-center gap-2 font-semibold">
                      <Mood v={v.verdict} className="size-8 shrink-0" />
                      {VERDICT[v.verdict]}
                    </p>
                    {v.text && <p className="voice text-lg">{v.text}</p>}
                  </div>
                </div>
              )
            })}
          </div>
          {rest.length > few.length && (
            <Button look="outline" className="mt-5 w-full" onClick={() => setAll(true)}>
              Show {plural(rest.length - few.length, 'more tip')}
            </Button>
          )}
        </section>
      )}
      <Outside id={id} />
      <Around p={p} />
      {lists.length > 0 && (
        <Shelf title={lists.length === 1 ? 'In this collection' : `In ${lists.length} collections`}>
          {lists.map((l) => (
            <li key={l.id} className="flex w-62 shrink-0 snap-start">
              <ListTile l={l} className="w-full" />
            </li>
          ))}
        </Shelf>
      )}
      {asks.length > 0 && (
        <section className="mt-11">
          <h2 className="display text-[26px]">People asked</h2>
          <div className="mt-1 divide-y divide-border">
            {asks.map((a) => (
              <AskRow key={a.id} a={a} />
            ))}
          </div>
        </section>
      )}
      <Like p={p} />
      <Foot>
        <Button className={Main} onClick={() => s.openComposer({ kind: 'visit', placeId: id, via })}>
          <CheckCircleIcon size={22} weight={me ? 'fill' : 'bold'} aria-hidden />
          {me ? 'Add a visit' : 'I went'}
        </Button>
        <a
          href={onGoogle(p)}
          target="_blank"
          rel="noreferrer"
          className="press inline-flex h-13 items-center gap-2 rounded-ctl bg-surface px-5 text-[17px] font-semibold inset-ring inset-ring-border hover:bg-accent"
        >
          <NavigationArrowIcon size={21} aria-hidden />
          Directions
        </a>
      </Foot>
    </Page>
  )
}

/** Someone else's collection doubles as a trail: go to all of it and it's yours to keep. */
function Trail({ items, mine, been }: { items: string[]; mine: boolean; been: number }) {
  const s = useStore(),
    finds = new Set(s.progress.finds.map((f) => f.place)),
    n = s.joined ? items.filter((p) => finds.has(p)).length : 0,
    all = items.length
  const others = s.people.filter((p) => p.id !== 'you' && items.every((x) => s.beenTo(x).includes(p.id))).length,
    them = others > 0 && `${plural(others, 'person has', 'people have')} been to all of it.`
  if (mine || all < 3)
    return been > 0 ? (
      <p className="mt-6">
        You've been to {been} of these {all}.
      </p>
    ) : null
  return (
    <section aria-label="Your way through it" className="mt-6 rounded-tile card p-4">
      <p className="flex items-baseline justify-between gap-3">
        <span className="title text-lg">
          {n >= all ? 'Trail finished' : n ? `${plural(all - n, 'place')} to go` : 'Make it a trail'}
        </span>
        <span className="font-semibold tabular-nums">
          {n} of {all}
        </span>
      </p>
      <Bar part={n / all} label={`${n} of ${all} places visited`} className="mt-2.5" />
      <p className="mt-2.5 text-[15px] text-muted-foreground">
        {n >= all
          ? "You've been to every place here."
          : been > n
            ? 'Add a few words to a visit and it counts here.'
            : "Say how each visit went and you'll earn a stamp at the end."}{' '}
        {them}
      </p>
    </section>
  )
}
export function ListPage({ id }: { id: string }) {
  const s = useStore(),
    l = s.lists.find((x) => x.id === id)
  if (!l) return <Gone what="collection" />
  const who = s.person(l.by),
    mine = s.joined && l.by === 'you',
    done = l.items.filter((i) => s.beenTo(i.place).includes('you')).length,
    saves = l.saves + (s.isSaved('list', id) && id !== 'l3' ? 1 : 0)
  const kept = s.isSaved('list', id),
    others = s.lists
      .filter((x) => x.id !== id)
      .sort(
        (a, b) =>
          b.items.filter((i) => l.items.some((j) => j.place === i.place)).length -
            a.items.filter((i) => l.items.some((j) => j.place === i.place)).length || b.saves - a.saves,
      )
  return (
    <Page>
      <Top name={l.title}>
        {mine && (
          <button
            type="button"
            aria-label="Edit collection"
            onClick={() => s.openComposer({ kind: 'list', listId: id })}
            className="press grid size-11 place-items-center rounded-full hover:bg-accent"
          >
            <PencilSimpleIcon size={22} aria-hidden />
          </button>
        )}
        <DeleteAct p={l} tone="mx-0 text-foreground" />
        <ShareIt to={'list-' + id} />
      </Top>
      <header className="overflow-hidden rounded-tile field-blue text-on-field">
        <ListCover l={l} className="h-32" />
        <div className="px-5 pt-4 pb-5 ">
          <h1 className="display text-[33px]">{l.title}</h1>
          {l.desc && <p className="mt-3 max-w-140 text-lg opacity-90">{l.desc}</p>}
          <div className="mt-5 flex items-center gap-3">
            <Avatar who={who} className="" />
            <div className="min-w-0 leading-tight">
              <A to={'person-' + who.id} className="font-semibold">
                {who.name}
              </A>
              <div className="mt-0.5 text-[15px] opacity-75">
                {plural(l.items.length, 'place')}
                {saves > 0 && ` · saved by ${saves}`} · updated {when(l.at)}
              </div>
            </div>
          </div>
        </div>
      </header>
      <Trail items={l.items.map((i) => i.place)} mine={mine} been={done} />
      <ol className="mt-8">
        {l.items.map((i, n) => {
          const p = s.place(i.place),
            next = l.items[n + 1] && s.place(l.items[n + 1].place),
            a = pin(p),
            b = next && pin(next),
            went = s.joined && s.beenTo(p.id).includes('you')
          return (
            <Fragment key={i.place}>
              <li className="relative">
                <PlaceRow
                  as="h2"
                  p={p}
                  n={n + 1}
                  done={went}
                  line={
                    <>
                      {i.note && <p className="voice text-[17px]">{i.note}</p>}
                      {went && <p className="mt-1 text-[15px] font-semibold text-interactive">You've been</p>}
                    </>
                  }
                  right={<Keep p={p} className="-mt-1.5 -mr-2.5 hover:bg-accent" />}
                />
                {next && (
                  <span
                    aria-hidden
                    className="absolute top-20 -bottom-14 left-13 border-l-2 border-dashed border-border-strong @xl:top-24 @xl:left-16"
                  />
                )}
              </li>
              {next && (
                <li
                  aria-hidden
                  className="flex h-14 items-center pl-30 text-[14px] font-medium text-muted-foreground @xl:pl-36"
                >
                  {a && b ? (away(a, b) === 'Next door' ? 'Next door' : `Then ${away(a, b)}`) : ''}
                </li>
              )}
            </Fragment>
          )
        })}
      </ol>
      {!mine && s.joined && !s.following.includes(who.id) && (
        <div className="mt-10 flex items-center gap-4 rounded-tile card p-4">
          <p className="flex-1">Like {who.name.split(' ')[0]}'s taste?</p>
          <FollowButton p={who} />
        </div>
      )}
      <div className="mt-12 border-t border-border pt-7">
        <Talk on={id} />
      </div>
      {others.length > 0 && (
        <Shelf title="More like this" more={['See all', () => go('lists')]}>
          {others.slice(0, 6).map((x) => (
            <li key={x.id} className="flex w-62 shrink-0 snap-start">
              <ListTile l={x} className="w-full" />
            </li>
          ))}
        </Shelf>
      )}
      <Foot>
        {mine ? (
          <Button className={Main} onClick={() => s.setSheet({ kind: 'share', id: 'list-' + id })}>
            <ShareFatIcon size={21} aria-hidden />
            Send it to a friend
          </Button>
        ) : (
          <Button
            className={Main}
            look={kept ? 'outline' : 'primary'}
            aria-pressed={kept}
            onClick={() => s.save('list', id)}
          >
            <BookmarkSimpleIcon size={21} weight={kept ? 'fill' : 'bold'} aria-hidden />
            {kept ? 'Saved' : 'Save collection'}
          </Button>
        )}
      </Foot>
    </Page>
  )
}
