import type { OnlineRules } from '@web/lib/engine'
import { db } from './db'

/** How a match ended for one player. */
export type PlayerResult = { userId: string; username: string; place: number; score: number; length: number }

/** Saves a finished match and its players. One statement, so it is saved completely or not at all. */
export async function saveMatch(rules: OnlineRules, durationMs: number, results: PlayerResult[]) {
  await db.query(
    `WITH new_match AS (
       INSERT INTO matches (rules, duration_ms) VALUES ($1, $2) RETURNING id
     )
     INSERT INTO match_players (match_id, user_id, place, score, length)
     SELECT new_match.id, p.*
     FROM new_match, unnest($3::bigint[], $4::int[], $5::int[], $6::int[]) AS p`,
    [
      JSON.stringify(rules),
      Math.round(durationMs),
      results.map((r) => r.userId),
      results.map((r) => r.place),
      results.map((r) => r.score),
      results.map((r) => r.length),
    ],
  )
}
