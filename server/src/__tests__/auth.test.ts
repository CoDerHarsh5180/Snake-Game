import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { app } from '../app'
import { db } from '../db'

// Every test starts with no users and no tokens.
beforeEach(async () => {
  await db.query('TRUNCATE users, refresh_tokens RESTART IDENTITY CASCADE')
})
afterAll(() => db.end())

const alice = { username: 'Alice', email: 'alice@example.com', password: 'correct horse' }

/** The value of one cookie the response set, or undefined. An empty string means "cleared". */
function cookie(res: request.Response, name: string): string | undefined {
  const headers = ([] as string[]).concat(res.headers['set-cookie'] ?? [])
  const line = headers.find((h) => h.startsWith(`${name}=`))
  return line?.slice(name.length + 1).split(';')[0]
}

/** Sends a refresh request carrying exactly this refresh token. */
function refreshWith(token: string) {
  return request(app).post('/auth/refresh').set('Cookie', `refresh_token=${token}`)
}

async function signUp(body = alice) {
  return request(app).post('/auth/signup').send(body)
}

/** Marks the email verified directly (the code flow is tested in emailCodes.test.ts). */
async function markVerified(email = alice.email) {
  await db.query('UPDATE users SET email_verified = true WHERE email = $1', [email])
}

/** Signs up, verifies and logs in. Returns the login response (with its cookies). */
async function loggedIn(body = alice) {
  await signUp(body)
  await markVerified(body.email)
  return request(app).post('/auth/login').send({ login: body.email, password: body.password })
}

describe('signup', () => {
  it('creates the account without logging in, and never returns the password hash', async () => {
    const res = await signUp()
    expect(res.status).toBe(201)
    expect(res.body.data).toMatchObject({ username: 'Alice', email: 'alice@example.com', email_verified: false })
    expect(res.body.data).not.toHaveProperty('password_hash')
    expect(cookie(res, 'access_token')).toBeUndefined()
    expect(cookie(res, 'refresh_token')).toBeUndefined()
  })

  it('rejects a taken username, ignoring case', async () => {
    await signUp()
    const res = await signUp({ ...alice, username: 'aLiCe', email: 'other@example.com' })
    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('username_taken')
  })

  it('rejects a taken email, ignoring case', async () => {
    await signUp()
    const res = await signUp({ ...alice, username: 'Bob', email: 'ALICE@example.com' })
    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('email_taken')
  })

  it('rejects bad input', async () => {
    const short = await signUp({ ...alice, password: 'short' })
    expect(short.status).toBe(400)
    expect(short.body.error.code).toBe('validation_failed')

    const at = await signUp({ ...alice, username: 'al@ice' })
    expect(at.status).toBe(400)
  })
})

describe('login', () => {
  beforeEach(async () => {
    await signUp()
  })

  it('refuses an unverified account, but only once the password is right', async () => {
    const res = await request(app).post('/auth/login').send({ login: 'alice', password: alice.password })
    expect(res.status).toBe(403)
    expect(res.body.error.code).toBe('email_not_verified')
    expect(cookie(res, 'access_token')).toBeUndefined()

    const wrong = await request(app).post('/auth/login').send({ login: 'alice', password: 'nope nope' })
    expect(wrong.body.error.code).toBe('invalid_credentials')

    await markVerified()
    expect((await request(app).post('/auth/login').send({ login: 'alice', password: alice.password })).status).toBe(200)
  })

  it('works with the username or the email, in any case', async () => {
    await markVerified()
    for (const login of ['alice', 'ALICE@example.com']) {
      const res = await request(app).post('/auth/login').send({ login, password: alice.password })
      expect(res.status).toBe(200)
      expect(res.body.data.username).toBe('Alice')
      expect(cookie(res, 'access_token')).toBeTruthy()
    }
  })

  it('gives the same error for a wrong password and an unknown user', async () => {
    const wrong = await request(app).post('/auth/login').send({ login: 'alice', password: 'nope nope' })
    const unknown = await request(app).post('/auth/login').send({ login: 'nobody', password: 'nope nope' })
    for (const res of [wrong, unknown]) {
      expect(res.status).toBe(401)
      expect(res.body.error).toEqual({ code: 'invalid_credentials', message: 'Wrong login or password' })
      expect(cookie(res, 'access_token')).toBeUndefined()
    }
  })
})

describe('me', () => {
  it('needs the access token cookie', async () => {
    const res = await request(app).get('/auth/me')
    expect(res.status).toBe(401)
    expect(res.body.error.code).toBe('not_logged_in')
  })

  it('refuses a fake token', async () => {
    const res = await request(app).get('/auth/me').set('Cookie', 'access_token=fake')
    expect(res.status).toBe(401)
    expect(res.body.error.code).toBe('invalid_token')
  })

  it('returns the logged-in user', async () => {
    const access = cookie(await loggedIn(), 'access_token')
    const res = await request(app).get('/auth/me').set('Cookie', `access_token=${access}`)
    expect(res.status).toBe(200)
    expect(res.body.data).toMatchObject({ username: 'Alice', email_verified: true })
    expect(res.body.data).not.toHaveProperty('password_hash')
  })
})

describe('refresh', () => {
  it('gives new tokens, and the old refresh token works only once', async () => {
    const first = cookie(await loggedIn(), 'refresh_token')!

    const res = await refreshWith(first)
    expect(res.status).toBe(200)
    const second = cookie(res, 'refresh_token')!
    expect(second).toBeTruthy()
    expect(second).not.toBe(first)
    expect(cookie(res, 'access_token')).toBeTruthy()

    const reused = await refreshWith(first)
    expect(reused.status).toBe(401)
    expect(reused.body.error.code).toBe('invalid_token')

    // The new one still works.
    expect((await refreshWith(second)).status).toBe(200)
  })

  it('refuses an expired refresh token', async () => {
    const token = cookie(await loggedIn(), 'refresh_token')!
    await db.query(`UPDATE refresh_tokens SET expires_at = now() - interval '1 minute'`)
    expect((await refreshWith(token)).status).toBe(401)
  })

  it('needs the refresh cookie', async () => {
    const res = await request(app).post('/auth/refresh')
    expect(res.status).toBe(401)
    expect(res.body.error.code).toBe('not_logged_in')
  })
})

describe('logout', () => {
  it('ends this session and clears both cookies', async () => {
    const token = cookie(await loggedIn(), 'refresh_token')!

    const res = await request(app).post('/auth/logout').set('Cookie', `refresh_token=${token}`)
    expect(res.status).toBe(200)
    expect(cookie(res, 'access_token')).toBe('')
    expect(cookie(res, 'refresh_token')).toBe('')

    expect((await refreshWith(token)).status).toBe(401)
  })

  it('logout-all ends every session of the user, and only theirs', async () => {
    const signup = await loggedIn()
    const access = cookie(signup, 'access_token')
    const phone = cookie(signup, 'refresh_token')!
    const login = await request(app).post('/auth/login').send({ login: 'alice', password: alice.password })
    const laptop = cookie(login, 'refresh_token')!
    const bob = cookie(await loggedIn({ username: 'Bob', email: 'bob@example.com', password: alice.password }), 'refresh_token')!

    const res = await request(app).post('/auth/logout-all').set('Cookie', `access_token=${access}`)
    expect(res.status).toBe(200)

    expect((await refreshWith(phone)).status).toBe(401)
    expect((await refreshWith(laptop)).status).toBe(401)
    expect((await refreshWith(bob)).status).toBe(200)
  })

  it('logout-all needs to be logged in', async () => {
    expect((await request(app).post('/auth/logout-all')).status).toBe(401)
  })
})
