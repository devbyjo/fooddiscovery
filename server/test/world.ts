/* A throwaway Postgres, a throwaway mail server and the real API, for tests and for trying the live app here. */
import { chmodSync, mkdtempSync } from 'node:fs'
import EmbeddedPostgres from 'embedded-postgres'
import { SMTPServer } from 'smtp-server'
import { connect } from '../db.ts'
import { mailer } from '../mail.ts'
import { build, prepare } from '../setup.ts'

export async function start(site: string, ports: { pg: number; mail: number }, clock?: () => number, perMinute = 400) {
  const dir = mkdtempSync('/tmp/tindi-pg-')
  chmodSync(dir, 0o777)
  const pg = new EmbeddedPostgres({
    databaseDir: dir + '/data',
    port: ports.pg,
    user: 'postgres',
    password: 'x',
    persistent: false,
    createPostgresUser: false,
    onLog: () => {},
    onError: () => {},
  })
  await pg.initialise()
  await pg.start()
  await pg.createDatabase('tindi')
  const db = connect(`postgres://postgres:x@localhost:${ports.pg}/tindi`)
  await prepare(db)
  await prepare(db)
  const inbox: { to: string; body: string }[] = []
  const smtp = new SMTPServer({
    authOptional: true,
    disabledCommands: ['STARTTLS'],
    onData(s, session, done) {
      let t = ''
      s.on('data', (c) => {
        t += c
      })
      s.on('end', () => {
        inbox.push({ to: session.envelope.rcptTo[0].address, body: t.replace(/=\r?\n/g, '').replace(/=3D/g, '=') })
        done()
      })
    },
  })
  await new Promise<void>((r) => smtp.listen(ports.mail, '127.0.0.1', r))
  const link = (to: string) =>
    inbox
      .filter((m) => m.to === to)
      .at(-1)
      ?.body.match(/#enter-([\w-]+)/)?.[1]
  return {
    db,
    inbox,
    link,
    handle: build(
      db,
      mailer(`smtp://127.0.0.1:${ports.mail}`, 'Tindi <hello@tindi.test>'),
      site,
      ['admin@x.test'],
      clock,
      perMinute,
    ),
    stop: async () => {
      smtp.close()
      await db.close()
      await pg.stop()
    },
  }
}
