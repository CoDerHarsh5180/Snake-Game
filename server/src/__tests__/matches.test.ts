import { DEFAULT_ONLINE_RULES } from '@web/lib/engine'
import request from 'supertest'
import { afterAll, beforeEach, expect, it } from 'vitest'
import { app } from '../app'
import { db } from '../db'
import { saveMatch } from '../matchHistory'
import { createAccessToken } from '../utils/tokens'

let alice: string
let bob: string
let carol: string

async function addUser(name: string): Promise<string> {
  const { rows } = await db.query(
    'INSERT INTO users (username, email, email_verified) VALUES ($1, $2, true) RETURNING id',
    [name, `${name}@example.com`],
  )
  return rows[0].id
}

beforeEach(async () => {
  await db.query('TRUNCATE users, matches RESTART IDENTITY CASCADE')
  alice = await addUser('alice')
  bob = await addUser('bob')
  carol = await addUser('carol')
})
afterAll(() => db.end())

const history = (userId: string, query = '') =>
  request(app).get(`/matches${query}`).set('Cookie', `access_token=${createAccessToken(userId)}`)
const result = (userId: string, place: number, score: number) => ({ userId, username: '', place, score, length: score + 1 })

it('saves a match and shows it to everyone who played, without emails', async () => {
  await saveMatch(DEFAULT_ONLINE_RULES, 61_500, [result(bob, 1, 4), result(alice, 2, 7)])
  const res = await history(alice)
  expect(res.status).toBe(200)
  expect(res.body.data).toMatchObject({ page: 1, has_next: false })
  expect(res.body.data.matches).toEqual([
    {
      id: '1',
      rules: DEFAULT_ONLINE_RULES,
      duration_ms: 61_500,
      ended_at: expect.any(String),
      players: [
        { user_id: bob, username: 'bob', place: 1, score: 4, length: 5 },
        { user_id: alice, username: 'alice', place: 2, score: 7, length: 8 },
      ],
    },
  ])
  expect(JSON.stringify(res.body)).not.toContain('@example.com')
  expect((await history(bob)).body.data.matches).toHaveLength(1)
  expect((await history(carol)).body.data.matches).toEqual([])
})

it('gives 10 per page, newest first', async () => {
  for (let i = 0; i < 11; i++) await saveMatch(DEFAULT_ONLINE_RULES, i, [result(alice, 1, i), result(bob, 2, 0)])
  const first = (await history(alice)).body.data
  expect(first.matches.map((m: { duration_ms: number }) => m.duration_ms)).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1])
  expect(first.has_next).toBe(true)
  const second = (await history(alice, '?page=2')).body.data
  expect(second.matches).toHaveLength(1)
  expect(second.has_next).toBe(false)
})

it('saves nothing when one player is not valid', async () => {
  await expect(saveMatch(DEFAULT_ONLINE_RULES, 1, [result(alice, 1, 0), result('9999', 2, 0)])).rejects.toThrow()
  expect((await db.query('SELECT * FROM matches')).rows).toEqual([])
})

it('needs a login and a valid page', async () => {
  expect((await request(app).get('/matches')).status).toBe(401)
  expect((await history(alice, '?page=0')).status).toBe(400)
})
