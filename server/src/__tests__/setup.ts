// Runs once before all test files: brings the test database up to date.
import pg from 'pg'
import { runMigrations } from '../migrations'

export default async function setup() {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
  try {
    await runMigrations(pool)
  } finally {
    await pool.end()
  }
}
