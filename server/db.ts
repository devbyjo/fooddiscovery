import { SCHEMA } from './schema.ts'
import pg from 'pg'

export type Q = <T = Record<string, never>>(sql: string, args?: unknown[]) => Promise<T[]>
export type Db = { tx: <T>(work: (q: Q) => Promise<T>) => Promise<T>; q: Q; close: () => Promise<void> }

export function connect(url: string): Db {
  const pool = new pg.Pool({ connectionString: url, max: 4 })
  pool.on('error', (e) => console.error('An idle database connection dropped:', e.message)) // without this, one dropped connection stops the server
  return {
    q: async (sql, args) => (await pool.query(sql, args)).rows,
    close: () => pool.end(),
    async tx(work) {
      const c = await pool.connect()
      try {
        await c.query('begin')
        const out = await work(async (sql, args) => (await c.query(sql, args)).rows)
        await c.query('commit')
        return out
      } catch (e) {
        await c.query('rollback').catch(() => {})
        throw e
      } finally {
        c.release()
      }
    },
  }
}
export const migrate = async (db: Db) => {
  await db.q(SCHEMA)
}
