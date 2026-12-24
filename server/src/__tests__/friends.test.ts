import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { app } from '../app'
import { db } from '../db'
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
  await db.query('TRUNCATE users RESTART IDENTITY CASCADE')
  alice = await addUser('alice')
  bob = await addUser('bob')
  carol = await addUser('carol')
})
afterAll(() => db.end())

const as = (userId: string) => `access_token=${createAccessToken(userId)}`
const send = (from: string, username: string) =>
  request(app).post('/friends/friend-req').set('Cookie', as(from)).send({ username })
const cancel = (me: string, to: string) => request(app).delete(`/friends/friend-req/${to}`).set('Cookie', as(me))
const remove = (me: string, friend: string) =>
  request(app).delete(`/friends/remove-friend/${friend}`).set('Cookie', as(me))
const requests = async (me: string) => (await request(app).get('/friends/requests').set('Cookie', as(me))).body.data
const answer = (me: string, from: string, status: string) =>
  request(app).patch(`/friends/change-status/${from}/${status}`).set('Cookie', as(me))
const friendIds = async (me: string) => {
  const res = await request(app).get('/friends/get-friends').set('Cookie', as(me))
  expect(res.status).toBe(200)
  return res.body.data.Friends.map((f: { id: string }) => f.id)
}

it('needs a login', async () => {
  expect((await request(app).get('/friends/get-friends')).status).toBe(401)
})

describe('listing friends', () => {
  const page = (me: string, query = '') => request(app).get(`/friends/get-friends${query}`).set('Cookie', as(me))

  it('returns usernames, never emails', async () => {
    await send(alice, 'bob')
    await answer(bob, alice, 'accepted')
    const res = await page(alice)
    expect(res.body.data.Friends).toEqual([{ id: bob, username: 'bob', accepted_at: expect.any(String) }])
    expect(res.body.data).toMatchObject({ page: 1, has_next: false })
  })

  it('splits friends into pages of 10, newest first, without repeats', async () => {
    // 11 friends, some requested by alice and some by them.
    await db.query(`
      WITH u AS (
        INSERT INTO users (username, email)
        SELECT 'pal' || n, 'pal' || n || '@example.com' FROM generate_series(1, 11) n
        RETURNING id
      )
      INSERT INTO friendships (requester_id, addressee_id, status, accepted_at)
      SELECT CASE WHEN id % 2 = 0 THEN $1 ELSE id END, CASE WHEN id % 2 = 0 THEN id ELSE $1 END,
             'accepted', now() + id * interval '1 minute'
      FROM u`, [alice])

    const first = (await page(alice)).body.data
    const second = (await page(alice, '?page=2')).body.data
    expect(first.Friends).toHaveLength(10)
    expect(first.has_next).toBe(true)
    expect(second.Friends).toHaveLength(1)
    expect(second.has_next).toBe(false)
    const names = [...first.Friends, ...second.Friends].map((f: { username: string }) => f.username)
    expect(names).toEqual(Array.from({ length: 11 }, (_, i) => `pal${11 - i}`))
  })

  it('has no next page when exactly 10 friends fit', async () => {
    await db.query(`
      WITH u AS (
        INSERT INTO users (username, email)
        SELECT 'pal' || n, 'pal' || n || '@example.com' FROM generate_series(1, 10) n
        RETURNING id
      )
      INSERT INTO friendships (requester_id, addressee_id, status, accepted_at)
      SELECT $1, id, 'accepted', now() FROM u`, [alice])
    expect((await page(alice)).body.data.has_next).toBe(false)
  })

  it('refuses a bad page', async () => {
    for (const bad of ['0', '-1', '1.5', 'abc', '99999999999']) {
      expect((await page(alice, `?page=${bad}`)).status).toBe(400)
    }
  })
})

describe('sending a request', () => {
  it('stays pending until it is accepted', async () => {
    expect((await send(alice, 'bob')).status).toBe(201)
    expect(await friendIds(alice)).toEqual([])
  })

  it('refuses a second request in either direction', async () => {
    await send(alice, 'bob')
    for (const res of [await send(alice, 'bob'), await send(bob, 'alice')]) {
      expect(res.status).toBe(409)
      expect(res.body.error.code).toBe('request_exists')
    }
  })

  it('stores one row when both send at the same time', async () => {
    const both = await Promise.all([send(alice, 'bob'), send(bob, 'alice')])
    expect(both.map((r) => r.status).sort()).toEqual([201, 409])
  })

  it('refuses a request to an existing friend', async () => {
    await send(alice, 'bob')
    await answer(bob, alice, 'accepted')
    const res = await send(bob, 'alice')
    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('already_friends')
  })

  it('refuses yourself, a missing username and an unknown user', async () => {
    expect((await send(alice, 'ALICE')).body.error.code).toBe('self_request')
    expect((await send(alice, ' ')).status).toBe(400)
    const unknown = await send(alice, 'nobody')
    expect(unknown.status).toBe(404)
    expect(unknown.body.error.code).toBe('user_not_found')
  })
})

describe('listing requests', () => {
  it('splits received and sent, with usernames and no emails', async () => {
    await send(alice, 'BoB') // any letter case
    await send(carol, 'alice')
    const mine = await requests(alice)
    expect(mine.received).toEqual([{ id: carol, username: 'carol', created_at: expect.any(String) }])
    expect(mine.sent).toEqual([{ id: bob, username: 'bob', created_at: expect.any(String) }])
  })

  it('leaves out accepted requests', async () => {
    await send(alice, 'bob')
    await answer(bob, alice, 'accepted')
    expect(await requests(alice)).toEqual({ received: [], sent: [] })
  })
})

describe('cancelling a request', () => {
  it('can only be done by the sender, while it is pending', async () => {
    await send(alice, 'bob')
    expect((await cancel(bob, alice)).status).toBe(404)
    expect((await cancel(alice, 'abc')).status).toBe(400)
    expect((await cancel(alice, bob)).status).toBe(200)
    expect((await requests(bob)).received).toEqual([])

    await send(alice, 'bob')
    await answer(bob, alice, 'accepted')
    expect((await cancel(alice, bob)).status).toBe(404)
  })
})

describe('removing a friend', () => {
  it('works for either side and leaves other friends alone', async () => {
    await send(alice, 'bob')
    await answer(bob, alice, 'accepted')
    await send(carol, 'bob')
    await answer(bob, carol, 'accepted')

    expect((await remove(bob, alice)).status).toBe(200)
    expect(await friendIds(alice)).toEqual([])
    expect(await friendIds(bob)).toEqual([carol])
    expect((await remove(carol, bob)).status).toBe(200)
    expect(await friendIds(bob)).toEqual([])
  })

  it('does not touch a pending request', async () => {
    await send(alice, 'bob')
    expect((await remove(bob, alice)).status).toBe(404)
    expect((await requests(bob)).received).toHaveLength(1)
  })
})

describe('answering a request', () => {
  it('accepts only that request, and shows the friend to both', async () => {
    await send(alice, 'bob')
    await send(carol, 'bob')
    expect((await answer(bob, alice, 'accepted')).status).toBe(200)
    expect(await friendIds(alice)).toEqual([bob])
    expect(await friendIds(bob)).toEqual([alice])
    expect(await friendIds(carol)).toEqual([])
  })

  it('cannot be done by the sender or someone else', async () => {
    await send(alice, 'bob')
    expect((await answer(alice, bob, 'accepted')).status).toBe(404)
    expect((await answer(carol, alice, 'accepted')).status).toBe(404)
    expect(await friendIds(bob)).toEqual([])
  })

  it('can be sent again after a rejection', async () => {
    await send(alice, 'bob')
    expect((await answer(bob, alice, 'rejected')).status).toBe(200)
    expect((await send(alice, 'bob')).status).toBe(201)
  })

  it('works once, and cannot reject an existing friend', async () => {
    await send(alice, 'bob')
    await answer(bob, alice, 'accepted')
    expect((await answer(bob, alice, 'accepted')).status).toBe(404)
    expect((await answer(bob, alice, 'rejected')).status).toBe(404)
    expect(await friendIds(alice)).toEqual([bob])
  })

  it('refuses an unknown status', async () => {
    expect((await answer(bob, alice, 'maybe')).status).toBe(400)
  })
})
