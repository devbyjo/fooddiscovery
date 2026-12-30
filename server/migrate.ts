import { connect } from './db.ts'
import { prepare } from './setup.ts'

// Runs on every deploy, before the new version goes live. Skips itself where there is no database, such as a preview.
if (process.env.DATABASE_URL) {
  const db = connect(process.env.DATABASE_URL)
  await prepare(db)
  await db.close()
  console.log('Database ready')
} else console.log('No DATABASE_URL, so the database was left alone')
