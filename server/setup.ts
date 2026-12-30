import { FOUND } from '../src/lib/buzz.ts'
import { PLACES } from '../src/lib/data.ts'
import { connect, migrate, type Db } from './db.ts'
import { fromKey, inDb, type Shots } from './google.ts'
import { api } from './http.ts'
import { mailer } from './mail.ts'
import { service } from './service.ts'
import { signin, type Send } from './signin.ts'

const need = (k: string) => {
  const v = process.env[k]
  if (!v) throw new Error(`Set ${k} first. See README.md`)
  return v
}
/** The places the app already knows, so tips can point at them. */
export async function prepare(db: Db) {
  await migrate(db)
  for (const p of [...PLACES, ...FOUND])
    await db.q(
      'insert into places (id, name, area, cats) values ($1,$2,$3,$4) on conflict (id) do update set name = excluded.name, area = excluded.area, cats = excluded.cats',
      [p.id, p.name, p.area, p.cats],
    )
}
export const build = (
  db: Db,
  send: Send,
  site: string,
  admins: string[] = [],
  now?: () => number,
  perMinute?: number,
  shots?: Shots,
) => api(db, service(db, now), signin(db, send, site, now), { site, admins, perMinute, shots })
export function fromSettings() {
  const db = connect(need('DATABASE_URL')),
    site = need('SITE_URL').replace(/\/$/, '')
  return {
    db,
    handle: build(
      db,
      mailer(need('SMTP_URL'), need('EMAIL_FROM')),
      site,
      (process.env.ADMIN_EMAILS ?? '')
        .toLowerCase()
        .split(/[\s,]+/)
        .filter(Boolean),
      undefined,
      undefined,
      fromKey(inDb(db)),
    ),
  }
}
