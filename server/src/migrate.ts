// Brings the database in DATABASE_URL up to date.
// Usage: npm run migrate
import { db } from './db'
import { runMigrations } from './migrations'

try {
  await runMigrations(db)
} finally {
  await db.end()
}
