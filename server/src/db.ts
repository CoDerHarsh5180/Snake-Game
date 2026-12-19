import pg from 'pg'

// A pool keeps a few database connections open and lends them to queries.
export const db = new pg.Pool({ connectionString: process.env.DATABASE_URL })
