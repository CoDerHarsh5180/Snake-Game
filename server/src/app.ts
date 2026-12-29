import cors from 'cors'
import express from 'express'
import { db } from './db'
import { AppError, errorHandler, notFound } from './errors'
import { sendOk } from './response'
import { authRouter } from './routes/auth'
import { emailCodesRouter } from './routes/emailCodes'
import { friendRouter } from './routes/friends'
import { matchesRouter } from './routes/matches'
import { requireAuth } from './middleware/requireAuth'
import cookieParser from 'cookie-parser'
export const app = express()

app.use(cors({ origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000', credentials: true }))

app.use(express.json())
app.use(cookieParser())

app.get('/health', async (_req, res) => {
  try {
    await db.query('SELECT 1')
  } catch {
    throw new AppError(503, 'db_down', 'Database is not reachable')
  }
  sendOk(res, { db: 'up' })
})

app.use('/auth', authRouter)
app.use('/auth', emailCodesRouter)
app.use('/friends', requireAuth, friendRouter)
app.use('/matches', requireAuth, matchesRouter)


app.use(notFound)
app.use(errorHandler)
