import { Router } from 'express'
import { db } from '../db'
import { AppError } from '../errors'
import { sendOk } from '../response'
import { pageSchema } from '../Schema/friendSchemas'

// Mounted behind requireAuth in app.ts, so res.locals.userId is always set here.
export const matchesRouter = Router()

const MATCHES_PER_PAGE = 10

// GET /matches?page=2   My finished online matches, newest first, with everyone who played.
matchesRouter.get('/', async (req, res) => {
  const result = pageSchema.safeParse(req.query)
  if (!result.success) {
    throw new AppError(400, 'validation_failed', result.error.issues[0].message)
  }
  const { page } = result.data
  // `me` picks my matches; the inner query collects all the players of each one.
  // Asks for one row more than a page: if it comes back, there is a next page.
  const { rows } = await db.query(
    `SELECT m.id, m.rules, m.duration_ms, m.ended_at,
       (SELECT json_agg(json_build_object(
                 'user_id', p.user_id::text, 'username', u.username,
                 'place', p.place, 'score', p.score, 'length', p.length
               ) ORDER BY p.place, lower(u.username))
        FROM match_players p JOIN users u ON u.id = p.user_id
        WHERE p.match_id = m.id) AS players
     FROM match_players me
     JOIN matches m ON m.id = me.match_id
     WHERE me.user_id = $1
     ORDER BY m.id DESC
     LIMIT $2 OFFSET $3`,
    [res.locals.userId, MATCHES_PER_PAGE + 1, (page - 1) * MATCHES_PER_PAGE],
  )
  sendOk(res, { matches: rows.slice(0, MATCHES_PER_PAGE), page, has_next: rows.length > MATCHES_PER_PAGE })
})
