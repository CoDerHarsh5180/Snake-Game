
import { db } from './db'
import { runMigrations } from './migrations'

try {
  await runMigrations(db)
} finally {
  await db.end()
}
