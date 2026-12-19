import cors from 'cors'
import express from 'express'
import { db } from './db'
import { AppError, errorHandler, notFound } from './errors'
import { sendOk } from './response'

export const app = express()

// Let the web app (another port) call this server, with cookies.
app.use(cors({ origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000', credentials: true }))
// Read JSON request bodies into req.body.
app.use(express.json())

// Is the server running, and can it reach the database?
app.get('/health', async (_req, res) => {
  try {
    await db.query('SELECT 1')
  } catch {
    throw new AppError(503, 'db_down', 'Database is not reachable')
  }
  sendOk(res, { db: 'up' })
})

// These two go last: they only run when nothing above answered.
app.use(notFound)
app.use(errorHandler)
