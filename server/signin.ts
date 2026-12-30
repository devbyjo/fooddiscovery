/* Signing in with a link sent by email. No passwords anywhere. Only fingerprints of links and sessions are stored, so a leaked database signs nobody in. */
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import type { Db } from './db.ts'
import { Refused } from './service.ts'

export type Profile = {
  name: string
  taste: string
  areas: string[]
  look?: unknown
  eats?: unknown
  follow?: string[]
}
export type Send = (to: string, link: string) => Promise<void>
const sha = (t: string) => createHash('sha256').update(t).digest('hex'),
  secret = () => randomBytes(32).toString('base64url'),
  MIN = 60e3,
  DAYS = 90
export const SESSION_SECONDS = DAYS * 86400
const EMAIL = /^[^\s@<>"(),:;\\]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$/

export function signin(db: Db, send: Send, site: string, now: () => number = Date.now) {
  const iso = (ms = 0) => new Date(now() + ms).toISOString()
  return {
    /** Always answers the same way, whether or not the address is known. */
    async ask(raw: string, from: string, profile?: Profile) {
      const email = raw.trim().toLowerCase()
      if (!EMAIL.test(email) || email.length > 200) throw new Refused(400, 'bad_email')
      const [n] = await db.q<{ mail: number; ip: number }>(
        'select count(*) filter (where email = $1 and created_at > $3)::int as mail, count(*) filter (where from_sha256 = $2 and created_at > $4)::int as ip from sign_in_links where email = $1 or from_sha256 = $2',
        [email, sha(from), iso(-15 * MIN), iso(-60 * MIN)],
      )
      if (n.mail >= 3 || n.ip >= 20) throw new Refused(429, 'too_many_links')
      const token = secret()
      await db.q(
        'insert into sign_in_links (token_sha256, email, profile, from_sha256, created_at, expires_at) values ($1,$2,$3,$4,$5,$6)',
        [sha(token), email, profile ? JSON.stringify(profile) : null, sha(from), iso(), iso(20 * MIN)],
      )
      try {
        await send(email, `${site}/#enter-${token}`)
      } catch (e) {
        console.error('Email not sent:', (e as Error).message)
        await db.q('delete from sign_in_links where token_sha256 = $1', [sha(token)])
        throw new Refused(502, 'email_failed')
      }
      return { ok: true }
    },
    /** Works once. A new address becomes a new person, wearing whatever they set up before asking for the link. */
    enter: (token: string) =>
      db.tx(async (q) => {
        const [l] = await q<{ email: string; profile: Profile | null }>(
          'update sign_in_links set used_at = $2 where token_sha256 = $1 and used_at is null and expires_at > $2 returning email, profile',
          [sha(token), iso()],
        )
        if (!l) throw new Refused(410, 'link_over')
        await q('select pg_advisory_xact_lock(hashtextextended($1, 1))', [l.email])
        let [a] = await q<{ person: string; name: string }>(
          'select a.person, p.name from accounts a join people p on p.id = a.person where a.email = $1',
          [l.email],
        )
        if (!a) {
          a = { person: 'm' + randomUUID().replaceAll('-', '').slice(0, 16), name: '' }
          await q('insert into people (id, created_at) values ($1,$2)', [a.person, iso()])
          await q('insert into accounts (person, email) values ($1,$2)', [a.person, l.email])
        }
        const p = l.profile
        if (!a.name && p) {
          await q('update people set name = $2, taste = $3, areas = $4, look = $5, eats = $6 where id = $1', [
            a.person,
            p.name,
            p.taste,
            p.areas,
            JSON.stringify(p.look ?? null),
            JSON.stringify(p.eats ?? null),
          ])
          for (const w of p.follow ?? [])
            await q(
              'insert into follows (person, who, at) select $1, id, $3 from people where id = $2 and id <> $1 on conflict do nothing',
              [a.person, w, iso()],
            )
        }
        const session = secret()
        await q('insert into sessions (token_sha256, person, created_at, expires_at) values ($1,$2,$3,$4)', [
          sha(session),
          a.person,
          iso(),
          iso(SESSION_SECONDS * 1000),
        ])
        await q('delete from sessions where expires_at < $1', [iso()])
        await q('delete from sign_in_links where created_at < $1', [iso(-1440 * MIN)])
        return { session }
      }),
    who: async (session?: string) =>
      session
        ? (
            await db.q<{ person: string }>('select person from sessions where token_sha256 = $1 and expires_at > $2', [
              sha(session),
              iso(),
            ])
          )[0]?.person
        : undefined,
    leave: async (session?: string) => {
      if (session) await db.q('delete from sessions where token_sha256 = $1', [sha(session)])
      return { ok: true }
    },
  }
}
export type SignIn = ReturnType<typeof signin>
