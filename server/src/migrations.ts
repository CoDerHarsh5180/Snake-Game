import { readdir, readFile } from 'node:fs/promises'
import type pg from 'pg'

// Runs every .sql file in server/migrations that has not run yet, in name order.
// Used by `npm run migrate` (dev database) and by the tests (test database).
export async function runMigrations(pool: pg.Pool) {
  const client = await pool.connect()

  try {
    // This table remembers which files already ran.
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name       text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      )`)
    const { rows } = await client.query('SELECT name FROM schema_migrations')
    const done = rows.map((row) => row.name)

    const files = (await readdir('migrations')).filter((f) => f.endsWith('.sql')).sort()

    for (const file of files) {
      if (done.includes(file)) continue

      const sql = await readFile(`migrations/${file}`, 'utf8')
      // A transaction: the SQL and its record are saved together, or not at all.
      try {
        await client.query('BEGIN')
        await client.query(sql)
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file])
        await client.query('COMMIT')
        console.log(`applied ${file}`)
      } catch (err) {
        await client.query('ROLLBACK')
        throw err
      }
    }
    console.log('migrations up to date')
  } finally {
    client.release()
  }
}
