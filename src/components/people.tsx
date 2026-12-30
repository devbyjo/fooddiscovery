import type { Person } from '../lib/data'
import { useStore } from '../lib/store'
import { A } from './posts'
import { LevelMark } from './progress'
import { Avatar, Button } from './ui'

export function FollowButton({ p, small, className }: { p: Person; small?: boolean; className?: string }) {
  const s = useStore(),
    on = s.following.includes(p.id)
  return (
    <Button
      small={small}
      className={className}
      look={on ? 'outline' : 'primary'}
      aria-pressed={on}
      aria-label={(on ? 'Unfollow ' : 'Follow ') + p.name}
      onClick={() => s.follow(p.id)}
    >
      {on ? 'Following' : 'Follow'}
    </Button>
  )
}
/** Places both of you have eaten at. A better reason to follow someone than a follower count. */
export function useShared(id: string) {
  const s = useStore()
  return s.places.filter((p) => {
    const b = s.beenTo(p.id)
    return b.includes('you') && b.includes(id)
  })
}
export function PersonRow({ p }: { p: Person }) {
  const both = useShared(p.id)
  return (
    <div className="flex items-center gap-3.5">
      <Avatar who={p} size={52} />
      <div className="min-w-0 flex-1">
        <A to={'person-' + p.id} className="title text-lg">
          {p.name}
        </A>{' '}
        <LevelMark id={p.id} />
        <p className="meta">{p.taste}</p>
        {both.length > 0 && (
          <p className="text-[15px]">
            You've both been to {both[0].name}
            {both.length > 1 && ` and ${both.length - 1} more`}
          </p>
        )}
      </div>
      <FollowButton p={p} small />
    </div>
  )
}
