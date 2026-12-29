import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { CheckIcon, LockSimpleIcon, XIcon } from '@phosphor-icons/react'
import { cn } from '../lib/cn'
import type { Person } from '../lib/data'
import { call, LIVE, type Shown } from '../lib/live'
import { go, plural, useStore, when, type Win as Earned } from '../lib/store'
import { read, type Entry, type Progress } from '../game/engine'
import { fromPosts, type Win } from '../game/play'
import { BADGES, DAY_LIMIT, LEVELS, PER_DAY, QUESTS, QUEST_XP, RUN, WHY, XP, type BadgeId, type QuestId, type Why } from '../game/rules'
import { Art } from './Art'
import { Button, Chip, Sheet, Tabs } from './ui'

/* The quiet layer: XP, levels, runs, quests, badges and who you helped. Built from these few parts, everywhere. */

export const Xp = ({ n, className }: { n: number; className?: string }) => <span className={cn('inline-flex h-7 shrink-0 items-center rounded-ctl bg-[#9addb9] px-2.5 text-[14px] leading-none font-bold whitespace-nowrap text-[#20202b] tabular-nums', className)}>{n < 0 ? '\u2212' : '+'}{Math.abs(n)} XP</span>
export const Bar = ({ part, label, className }: { part: number; label: string; className?: string }) => (
  <span role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)} className={cn('block h-2 overflow-hidden rounded-ctl bg-line', className)}><span className="fill block size-full rounded-ctl bg-(--fill)" style={{ transform: `scaleX(${part > 0 ? Math.max(0.03, part) : 0})` }} /></span>
)
/** Goes round your face on the map. The only sign of progress there. */
export const Ring = ({ part }: { part: number }) => <svg viewBox="0 0 60 60" aria-hidden className="pointer-events-none absolute inset-0 size-full -rotate-90"><circle cx="30" cy="30" r="28" fill="none" stroke="var(--line)" strokeWidth="3.5" /><circle cx="30" cy="30" r="28" fill="none" stroke="var(--fill)" strokeWidth="3.5" strokeLinecap="round" pathLength={100} strokeDasharray={`${Math.max(2, part * 100)} 100`} /></svg>
export const useLevel = () => { const { progress: p } = useStore(); return p.next ? `${p.next.left} XP to ${p.next.name}` : "That's the top level" }

/** Next to the button while posting: what it earns, or what would make it earn. */
export function Worth({ w }: { w?: { xp: number; why?: Why } }) { return w && w.xp > 0 ? <Xp n={w.xp} /> : null }
export const worthNote = (w?: { xp: number; why?: Why }) => (w && !w.xp && w.why ? WHY[w.why] : undefined)

/** Said once, where the new thing is, then gone. */
function Intro({ id, children }: { id: string; children: ReactNode }) {
  const s = useStore(); const key = `${s.show ?? ''}intro-${id}`; if (s.seen.includes(key)) return null
  return <p className="mb-3 flex items-start gap-2 text-[15px] text-soft"><span className="flex-1">{children}</span><button type="button" onClick={() => s.patch((p) => ({ seen: [...p.seen, key] }))} className="-my-2 -mr-2 h-10 shrink-0 rounded-ctl px-2.5 font-semibold text-leaf hover:underline">Got it</button></p>
}

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'], FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const SAY = { done: 'found something', rest: 'rest day', spare: 'spare day used', missed: 'nothing', today: 'today', ahead: 'still to come', none: 'nothing' }
function Week({ run }: { run: Progress['run'] }) {
  return <ol className="flex justify-between gap-1" aria-label="This week">{run.days.map((d, i) => <li key={d.day} className="grid justify-items-center gap-1 text-[13px] leading-none font-semibold text-soft"><span className="sr-only">{FULL[i]}, {SAY[d.mark]}</span><span aria-hidden>{DAYS[i]}</span>
    <span aria-hidden className={cn('grid size-8 place-items-center rounded-full', d.mark === 'done' ? 'gloss teal' : d.mark === 'today' ? 'border-[2.5px] border-[#58c6d5]' : d.mark === 'rest' || d.mark === 'spare' ? 'bg-line' : 'border-2 border-line')}>{d.mark === 'done' ? <CheckIcon size={16} /> : d.mark === 'rest' || d.mark === 'spare' ? <span className="h-0.75 w-3 rounded-full bg-soft" /> : null}</span></li>)}</ol>
}
function runLine(r: Progress['run']) {
  if (!r.run) return r.last ? `Your last streak was ${plural(r.last, 'day')}. A new one starts whenever you do.` : 'One find or tip a day keeps it going.'
  if (r.today) return r.next ? `${plural(r.next - r.run, 'more day')} to ${r.next}` : `Your best is ${r.best}`
  return r.lastCall ? 'One small thing today keeps it going' : r.restLeft ? `${plural(r.restLeft, 'rest day')} left this week` : `${plural(r.spare, 'spare day')} saved up`
}

export function QuestRow({ q, on }: { q: Progress['quests'][number]; on?: boolean }) {
  const k = QUESTS[q.id]
  return <div className="flex items-center gap-3.5"><div className="min-w-0 flex-1"><p className={cn('title', on ? 'text-xl' : 'text-lg')}>{k.name}</p><p className="mt-0.5 text-[15px]">{k.line(q.goal)}</p>{!q.done && <div className="mt-2 flex items-center gap-2.5"><Bar part={q.n / q.goal} label={`${k.name}: ${q.n} of ${q.goal}`} className="flex-1" /><span className="text-[14px] font-semibold tabular-nums">{q.n} of {q.goal}</span></div>}</div>{q.done ? <span className="gloss teal inline-flex h-8 items-center gap-1 rounded-ctl px-3 text-[15px] font-semibold"><CheckIcon size={16} aria-hidden />Done</span> : <Xp n={QUEST_XP} />}</div>
}
const ends = (n: number) => (n === 1 ? 'Ends tonight' : `${n} days left`)
/** Where to go to get on with a quest. */
function useStart() {
  const s = useStore()
  return (id: QuestId) => {
    const open = s.asks.find((a) => a.by !== 'you' && !s.recs.some((r) => r.askId === a.id && r.by === 'you'))
    if (id === 'guru' || id === 'gem' || id === 'morning') return s.openComposer({ kind: 'rec' })
    if (id === 'curator') return s.openComposer({ kind: 'list' })
    if ((id === 'helper' || id === 'talker') && open) return go('ask-' + open.id)
    if (id === 'hood') { const a = [...new Set(s.places.map((p) => p.area))].find((x) => !s.progress.areas.includes(x)); s.setFilters({ area: a, tab: 'places' }) } else s.setFilters({})
    go('explore')
  }
}
/** One quest, tucked between posts. It can be hidden for the week. */
export function QuestPeek({ among, className }: { among?: QuestId[]; className?: string }) {
  const s = useStore(), start = useStart(), p = s.progress, key = `${s.show ?? ''}quest-off-${p.run.days[0].day}`
  const q = p.quests.filter((x) => !x.done && (!among || among.includes(x.id))).sort((a, b) => b.n / b.goal - a.n / a.goal)[0]
  if (!q || !s.joined || s.seen.includes(key)) return null
  return (
    <section aria-label="This week's quest" className={cn('rounded-tile bg-panel p-4', className)}>
      <div className="-mt-2 mb-1 flex items-center justify-between"><p className="meta">This week · {ends(p.questEnds)}</p><button type="button" aria-label="Hide quests until Monday" onClick={() => s.patch((x) => ({ seen: [...x.seen, key] }))} className="-mr-2 grid size-10 place-items-center rounded-ctl text-soft hover:bg-line"><XIcon size={17} aria-hidden /></button></div>
      <QuestRow q={q} on /><Button look="light" small className="mt-3.5 bg-bg text-ink hover:bg-line" onClick={() => start(q.id)}>{q.n ? 'Carry on' : 'Have a go'}</Button>
    </section>
  )
}
export function Quests() {
  const s = useStore(), p = s.progress; if (!s.joined || !p.quests.length) return null
  return <section className="mt-7" aria-labelledby="quests"><div className="mb-3 flex items-baseline justify-between"><h2 id="quests" className="title text-xl">This week's quests</h2><span className="meta">{ends(p.questEnds)}</span></div><Intro id="quests">Three small ideas every Monday. Do them, or don't. Nothing is lost.</Intro><ul className="grid gap-4 rounded-tile bg-panel p-4">{p.quests.map((q) => <li key={q.id}><QuestRow q={q} /></li>)}</ul></section>
}

type B = { id: BadgeId; n: number; goal: number; at?: number }
export function Badge({ b, size = 72, i = 0 }: { b: B; size?: number; i?: number }) {
  return <span className="relative block shrink-0" style={{ width: size, height: size, '--i': i * 2 } as CSSProperties}><Art name={`badge-${b.id}`} alt="" className={b.at ? 'pop' : 'opacity-35 grayscale'} />{!b.at && <span className="absolute inset-x-0 -bottom-1 mx-auto flex h-6 w-fit items-center gap-1 rounded-ctl bg-bg px-2 text-[13px] font-semibold tabular-nums"><LockSimpleIcon size={12} weight="fill" aria-hidden />{b.n}/{b.goal}</span>}</span>
}
/** Earned first, then whatever is closest. */
const order = (a: B, b: B) => Number(!!b.at) - Number(!!a.at) || b.n / b.goal - a.n / a.goal
const open = (s: ReturnType<typeof useStore>, id: string) => s.setSheet({ kind: 'progress', id })

/** One slim line at the top of the feed. */
export function FeedLine() {
  const s = useStore(), p = s.progress; if (!s.joined || !p.stage) return null
  return <button type="button" onClick={() => open(s, 'level')} aria-label={`${p.name}, ${p.xp} XP. See your progress`} className="press mt-4 flex w-full items-center gap-3 rounded-ctl py-1 pr-1 text-left"><Art name={`level-${p.level}`} className="h-9 w-11 shrink-0" /><span className="shrink-0 font-semibold tabular-nums">{p.xp} XP</span><Bar part={p.part} label="Progress to the next level" className="flex-1" />{p.stage >= 3 && p.run.run > 0 && <span className="flex shrink-0 items-center gap-1.5 font-semibold tabular-nums"><span aria-hidden className="gloss teal grid size-6 place-items-center rounded-full"><CheckIcon size={13} /></span>{plural(p.run.run, 'day')}</span>}</button>
}

/** Before the first XP: what this is, and what starts it. */
function NotYet() {
  const s = useStore()
  return (
    <section aria-label="Your progress" className="mt-6 rounded-tile bg-panel p-4">
      <button type="button" onClick={() => open(s, 'level')} className="press flex w-full items-center gap-4 text-left"><Art name="level-1" className="h-16 w-21 shrink-0" /><span className="min-w-0 flex-1"><span className="title block text-[21px]">{LEVELS[0].name}</span><Bar part={0} label="Progress to the next level" className="mt-2" /><span className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-[15px] tabular-nums"><span className="font-semibold">0 XP</span><span className="text-soft">{LEVELS[1].at} to {LEVELS[1].name}</span></span></span></button>
      <p className="mt-3 text-[15px]">Recommend a place, or share a visit with a photo, to earn your first {XP.rec} XP. Streaks, weekly quests and badges open up as you go.</p>
      {!LIVE && <Button small look="light" className="mt-3 bg-bg text-ink hover:bg-line" onClick={() => s.setShow('seasoned')}>See it after two months</Button>}
    </section>
  )
}
/** On your own profile. Grows as you do. */
export function MyProgress() {
  const s = useStore(), p = s.progress, next = useLevel(); if (!s.joined) return null
  if (!p.stage) return <NotYet />
  const i = p.impact, help = [[i.people, i.people === 1 ? 'person helped' : 'people helped'], [i.visits, i.visits === 1 ? 'visit inspired' : 'visits inspired'], [i.calls, i.calls === 1 ? 'good call' : 'good calls']] as const, got = p.badges.filter((b) => b.at).length
  return (
    <section aria-label="Your progress" className="mt-6">
      {s.show && <p className="mb-3 flex items-center gap-3 rounded-tile border-2 border-dashed border-line py-2 pr-2 pl-4 text-[15px]"><span className="flex-1">Sample progress, not yours.</span><Button small look="quiet" onClick={() => s.setShow(null)}>Back to mine</Button></p>}
      <div className="rounded-tile bg-panel p-4">
        <button type="button" onClick={() => open(s, 'level')} className="press flex w-full items-center gap-4 text-left"><Art name={`level-${p.level}`} className="h-16 w-21 shrink-0" /><span className="min-w-0 flex-1"><span className="title block text-[21px]">{p.name}</span><Bar part={p.part} label="Progress to the next level" className="mt-2" /><span className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-[15px] tabular-nums"><span className="font-semibold">{p.xp} XP</span><span className="text-soft">{p.next ? `${p.next.left} to ${p.next.name}` : next}</span></span></span></button>
        {p.stage < 2 && <p className="mt-3 text-[15px] text-soft">You earn a little for helping people eat well. Nothing for scrolling.</p>}
        {p.stage >= 3 && <div className="mt-4 border-t border-line pt-4"><Intro id="run">A streak counts the days you find or share something. Rest days are built in, so real life doesn't break it.</Intro><button type="button" onClick={() => open(s, 'week')} className="press mb-3 flex w-full items-baseline justify-between gap-3 text-left"><span className="title text-lg tabular-nums">{p.run.run ? `${p.run.run}-day streak` : 'Your week'}</span><span className="meta text-right">{runLine(p.run)}</span></button><Week run={p.run} /></div>}
      </div>
      {p.stage >= 5 && <><div className="mt-6 mb-1 flex items-baseline justify-between"><h2 className="title text-xl">Badges <span className="font-normal text-soft tabular-nums">{got}</span></h2><button type="button" onClick={() => open(s, 'badges')} className="press rounded-ctl font-semibold text-leaf hover:underline">See all</button></div>
        <ul className="no-bar -mx-5 flex gap-4 overflow-x-auto px-5 pt-2 pb-3">{[...p.badges].sort(order).map((b, i) => <li key={b.id} className="shrink-0"><button type="button" onClick={() => open(s, 'badges')} aria-label={`${BADGES[b.id].name}, ${b.at ? 'earned' : `${b.n} of ${b.goal}`}`} className="press block rounded-full"><Badge b={b} i={i} /></button></li>)}</ul>
        {i.people + i.visits + i.calls > 0 ? <dl className="mt-3 flex gap-6">{help.map(([n, t]) => <div key={t} className="flex flex-col-reverse"><dt className="meta">{t}</dt><dd className="m-0 display text-[26px] tabular-nums">{n}</dd></div>)}</dl> : <p className="meta mt-3">When someone goes somewhere on your tip, you'll see it here.</p>}</>}
    </section>
  )
}
/** On other people's profiles: only what they've earned, worked out from their posts by the same rules. */
export function TheirProgress({ p }: { p: Person }) {
  const s = useStore(), [r, set] = useState<Shown | undefined>(() => { if (LIVE) return; const x = read(fromPosts(s.world, p.id), Date.now()); return { ...x, badges: x.badges.filter((b) => b.at).map((b) => ({ id: b.id, at: b.at! })) } })
  useEffect(() => { if (LIVE) call<Shown>('GET', `people/${p.id}/progress`).then(set, () => {}) }, [p.id])
  if (!r) return null; const got = r.badges.map((b) => ({ ...b, n: 1, goal: 1 }))
  return <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2"><span className="flex items-center gap-2"><Art name={`level-${r.level}`} className="h-8 w-10" /><span className="font-semibold">{r.name}</span></span>{got.map((b) => <span key={b.id} className="flex items-center gap-1.5 text-[15px]"><Badge b={b} size={34} />{BADGES[b.id].name}</span>)}</p>
}

// ---- Activity
const winLook = (w: Win): [ReactNode, string, string] => {
  if (w.kind === 'level') return [<Art name={`level-${w.level}`} />, `You're a ${LEVELS[w.level - 1].name} now`, LEVELS[w.level] ? `Next is ${LEVELS[w.level].name}, at ${LEVELS[w.level].at} XP` : 'The top level. Thank you for feeding the city']
  if (w.kind === 'badge') return [<Art name={`badge-${w.badge}`} />, `${BADGES[w.badge].name}, earned`, BADGES[w.badge].line]
  if (w.kind === 'quest') return [<span className="gloss teal grid size-full place-items-center rounded-full"><CheckIcon size={20} aria-hidden /></span>, `${QUESTS[w.quest].name}, done`, `Weekly quest, +${QUEST_XP} XP`]
  if (w.kind === 'run') return [<span className="gloss teal grid size-full place-items-center rounded-full text-[17px] font-bold tabular-nums">{w.days}</span>, `${w.days} days of finding good food`, 'Rest days included']
  return [<Art name={w.stage === 5 ? 'badge-first' : 'level-1'} />, { 3: 'Your week now has a page', 4: 'Weekly quests are open', 5: 'Your badges have a shelf' }[w.stage as 3], { 3: 'See your streak on your profile', 4: 'Three small ideas every Monday, at the top of Activity', 5: 'On your profile, with the people you have helped' }[w.stage as 3]]
}
export function WinRow({ w, isNew, onOpen }: { w: Win; isNew: boolean; onOpen: () => void }) {
  const [art, title, line] = winLook(w)
  return <button type="button" onClick={onOpen} className="flex w-full items-center gap-3.5 rounded-tile p-3 text-left hover:bg-panel"><span className="size-11 shrink-0">{art}</span><span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span><span className="block text-[15px] text-soft">{line}</span><span className="meta">{when(w.at)}</span></span>{isNew && <span className="size-2.5 shrink-0 rounded-full bg-sun ring-[1.75px] ring-ink"><span className="sr-only">New</span></span>}</button>
}
/** Every line that earned, didn't, or was taken back. */
export function History() {
  const s = useStore(), [n, setN] = useState(20), at = (e: Entry) => (e.place && s.places.find((p) => p.id === e.place)?.name) || 'a place', who = (id?: string) => s.people.find((p) => p.id === id)?.name.split(' ')[0] ?? 'Someone'
  const rows = s.history.filter((e) => e.kind !== 'badge' && !(e.kind === 'off' && !e.xp)), line = (e: Entry): string => ({ rec: `Recommended ${at(e)}`, answer: `Answered a question with ${at(e)}`, list: 'Published a collection', visit: `Went to ${at(e)}`, save: `Saved ${at(e)}`, comment: 'Joined a conversation', endorsed: `Good call from ${who(e.by)}`, followed: `${who(e.by)} says they went on your tip`, quest: `Quest: ${QUESTS[e.ref as QuestId]?.name}`, off: 'Post deleted', on: 'Post restored', badge: '' })[e.kind]
  if (!rows.length) return <p className="py-6 text-soft">Recommend a place, answer someone or save a tip, and it will be listed here.</p>
  return <><div className="mb-2 flex items-baseline justify-between"><p className="font-semibold tabular-nums">{s.progress.today} XP today</p><button type="button" onClick={() => open(s, 'level')} className="press rounded-ctl font-semibold text-leaf hover:underline">How XP works</button></div><ul className="divide-y divide-line">{[...rows].reverse().slice(0, n).map((e) => <li key={e.id} className="flex items-center gap-3 py-3"><span className="min-w-0 flex-1"><span className="block">{line(e)}</span><span className="meta">{when(e.at)}{!e.xp && e.why ? ` · ${WHY[e.why]}` : ''}</span></span>{e.xp ? <Xp n={e.xp} className={e.xp < 0 ? 'bg-panel text-soft' : ''} /> : null}</li>)}</ul>{rows.length > n && <Button look="quiet" className="mt-3 w-full" onClick={() => setN(n + 40)}>Show earlier</Button>}</>
}

// ---- the one place that explains it all
const EARN: [keyof typeof XP, string][] = [['list', 'Publish a collection of three or more'], ['rec', 'Recommend a place'], ['visit', 'Share a visit with a photo'], ['answer', "Answer someone's question"], ['endorsed', 'Someone marks your tip a good call'], ['comment', 'Add something useful to a conversation'], ['save', 'Save a recommendation']]
export function ProgressSheet({ tab: first, close }: { tab?: string; close: () => void }) {
  const s = useStore(), p = s.progress, next = useLevel(), [tab, setTab] = useState<'level' | 'week' | 'badges'>((first as 'level') ?? 'level'), at = (t: number) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
  return (
    <Sheet open onClose={close} title="Your progress">
      {p.stage >= 3 && <Tabs className="-mt-1 mb-4" label="Progress" value={tab} onChange={setTab} items={[['level', 'Level'], ['week', 'Your week'], ...(p.stage >= 5 ? [['badges', 'Badges'] as ['badges', string]] : [])]} />}
      {tab === 'level' && <div className="grid gap-7">
        <div className="text-center"><Art name={`level-${p.level}`} className="pop mx-auto h-28 w-auto" /><p className="display mt-3 text-[28px]">{p.name}</p><p className="mt-1 tabular-nums">{p.xp} XP</p><Bar part={p.part} label="Progress to the next level" className="mx-auto mt-3 max-w-70" /><p className="meta mt-2 tabular-nums">{next}</p></div>
        <ol className="grid gap-1">{LEVELS.map((l, i) => <li key={l.name} aria-current={i + 1 === p.level ? 'step' : undefined} className={cn('flex items-center gap-3.5 rounded-tile px-3 py-1.5', i + 1 === p.level && 'bg-panel')}><Art name={`level-${i + 1}`} className={cn('h-10 w-13 shrink-0', i + 1 > p.level && 'opacity-40 grayscale')} /><span className="title flex-1 text-lg">{l.name}</span><span className="meta tabular-nums">{l.at ? `${l.at} XP` : 'Start'}</span></li>)}</ol>
        <section><h3 className="title mb-1 text-xl">What earns XP</h3><ul className="divide-y divide-line">{EARN.map(([k, t]) => <li key={k} className="flex items-center gap-3 py-2.5"><span className="flex-1">{t}<span className="meta block">Up to {PER_DAY[k]} a day</span></span><Xp n={XP[k]} /></li>)}{p.stage >= 4 && <li className="flex items-center gap-3 py-2.5"><span className="flex-1">Finish a weekly quest</span><Xp n={QUEST_XP} /></li>}</ul>
          <p className="meta mt-3">Never for scrolling, and never twice for the same thing. Up to {DAY_LIMIT} XP a day, plus quests. XP doesn't change who sees your tips.</p></section>
      </div>}
      {tab === 'week' && <div className="grid gap-6">
        <div className="text-center"><p className="display text-[56px] tabular-nums">{p.run.run}</p><p className="font-semibold">{p.run.run === 1 ? 'day in this streak' : 'days in this streak'}</p><p className="meta mt-1">{runLine(p.run)}</p></div>
        <div className="rounded-tile bg-panel p-4"><Week run={p.run} /></div>
        <dl className="grid grid-cols-3 gap-2 text-center">{([[p.run.best, 'Longest streak'], [p.run.restLeft, 'Rest days left'], [p.run.spare, 'Spare days']] as const).map(([n, t]) => <div key={t} className="flex flex-col-reverse rounded-tile bg-panel py-3"><dt className="text-[14px] text-soft">{t}</dt><dd className="m-0 display text-[26px] tabular-nums">{n}</dd></div>)}</dl>
        <fieldset className="m-0 min-w-0 border-0 p-0"><legend className="mb-2 p-0 font-semibold">Your pace</legend><div className="flex flex-wrap gap-2">{RUN.paces.map((n) => <Chip key={n} on={p.run.nextPace === n} onClick={() => s.setPace(n)}>{n === 7 ? 'Every day' : `${n} days a week`}</Chip>)}</div><p className="meta mt-2">{p.run.nextPace !== p.run.pace ? 'Starts on Monday.' : 7 - p.run.pace ? `Leaves you ${7 - p.run.pace} rest days a week.` : 'No rest days, only spares.'}</p></fieldset>
        <section><h3 className="title text-xl">What counts as a day</h3><p className="mt-1">One recommendation, answer, visit, collection, saved tip or useful comment, before midnight. Every {RUN.spareEvery} days you earn a spare, up to {RUN.maxSpare}, used for you when rest days run out.</p></section>
      </div>}
      {tab === 'badges' && <ul className="grid gap-2">{[...p.badges].sort(order).map((b, i) => <li key={b.id} className="flex items-center gap-4 py-1.5"><Badge b={b} size={76} i={i} /><span className="min-w-0 flex-1"><span className="title block text-lg">{BADGES[b.id].name}</span><span className="block text-[15px]">{BADGES[b.id].line}</span>{b.at ? <span className="meta">Earned {at(b.at)}</span> : <Bar part={b.n / b.goal} label={`${b.n} of ${b.goal}`} className="mt-2" />}</span></li>)}<li className="meta mt-2">Visits and help are what people tell us. We don't check that anyone was there.</li></ul>}
    </Sheet>
  )
}

/** The second line of a message, for the rare moments that deserve one. */
export function Moment({ win }: { win: Earned }) {
  const m = win.moments[0]; if (!m && !win.first) return null
  const [art, a, b] = m ? winLook(m.kind === 'level' ? { id: '', at: 0, ...m } : m.kind === 'badge' ? { id: '', at: 0, kind: 'badge', badge: m.id } : m.kind === 'quest' ? { id: '', at: 0, kind: 'quest', quest: m.id } : { id: '', at: 0, ...m }) : [null, 'Your first XP', 'You get a little for helping people eat well']
  return <span className="flex items-center gap-3 pt-1 pr-3 pb-2">{art && <span className="pop size-13 shrink-0">{art}</span>}<span className="min-w-0"><span className="title block text-lg">{a}</span><span className="block text-[15px] opacity-80">{b}</span></span></span>
}
