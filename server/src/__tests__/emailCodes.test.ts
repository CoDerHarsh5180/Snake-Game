import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../app'
import { db } from '../db'
import { mailer } from '../mailer'

const sent = vi.mocked(mailer.send)

beforeEach(async () => {
  await db.query('TRUNCATE users, refresh_tokens, email_otps RESTART IDENTITY CASCADE')
  sent.mockClear()
})
afterAll(() => db.end())

const alice = { username: 'Alice', email: 'alice@example.com', password: 'correct horse' }

function cookie(res: request.Response, name: string): string | undefined {
  const headers = ([] as string[]).concat(res.headers['set-cookie'] ?? [])
  return headers.find((h) => h.startsWith(`${name}=`))?.slice(name.length + 1).split(';')[0]
}

/** Both cookies of a response, ready for .set('Cookie', ...). */
const cookies = (res: request.Response) =>
  `access_token=${cookie(res, 'access_token')}; refresh_token=${cookie(res, 'refresh_token')}`

/** The 6-digit code in the last email sent. */
function lastCode(): string {
  const text = sent.mock.calls.at(-1)?.[2] ?? ''
  return text.match(/\d{6}/)![0]
}

/** A code that is surely wrong. */
const wrong = (code: string) => (code === '000000' ? '111111' : '000000')

/** Moves the last code's send time back, so the one-minute cooldown is over. */
const endCooldown = () => db.query(`UPDATE email_otps SET created_at = now() - interval '2 minutes'`)

const signUp = () => request(app).post('/auth/signup').send(alice)
const verify = (code: string, email = alice.email) => request(app).post('/auth/verify').send({ email, code })
const resend = (email = alice.email) => request(app).post('/auth/verify/send').send({ email })
const login = (password = alice.password) => request(app).post('/auth/login').send({ login: 'alice', password })

describe('verify email', () => {
  it('signup emails a code; the code verifies the email once and logs in', async () => {
    await signUp()
    expect(sent).toHaveBeenCalledTimes(1)
    expect(sent.mock.calls[0][0]).toBe('alice@example.com')
    const code = lastCode()

    const res = await verify(code, 'ALICE@example.com')
    expect(res.status).toBe(200)
    expect(res.body.data).toMatchObject({ username: 'Alice', email_verified: true })
    const me = await request(app).get('/auth/me').set('Cookie', cookies(res))
    expect(me.body.data.email_verified).toBe(true)

    // Single use, and login works from now on.
    expect((await verify(code)).body.error.code).toBe('invalid_code')
    expect((await login()).status).toBe(200)
  })

  it('refuses a wrong code and an unknown email the same way', async () => {
    await signUp()
    const wrongCode = await verify(wrong(lastCode()))
    const unknown = await verify(lastCode(), 'nobody@example.com')
    for (const res of [wrongCode, unknown]) {
      expect(res.status).toBe(400)
      expect(res.body.error.code).toBe('invalid_code')
      expect(cookie(res, 'access_token')).toBeUndefined()
    }
  })

  it('locks the code after 5 wrong tries, even for the right code', async () => {
    await signUp()
    const code = lastCode()
    for (let i = 0; i < 5; i++) {
      expect((await verify(wrong(code))).body.error.code).toBe('invalid_code')
    }
    expect((await verify(code)).body.error.code).toBe('too_many_attempts')
  })

  it('refuses an expired code', async () => {
    await signUp()
    await db.query(`UPDATE email_otps SET expires_at = now() - interval '1 second'`)
    expect((await verify(lastCode())).body.error.code).toBe('code_expired')
  })

  it('resend has a one-minute cooldown, and a new code replaces the old one', async () => {
    await signUp()
    const first = lastCode()

    // Too soon: same answer, but nothing is sent.
    expect((await resend()).status).toBe(200)
    expect(sent).toHaveBeenCalledTimes(1)

    await endCooldown()
    expect((await resend()).status).toBe(200)
    expect(sent).toHaveBeenCalledTimes(2)
    const second = lastCode()

    if (first !== second) expect((await verify(first)).body.error.code).toBe('invalid_code')
    expect((await verify(second)).status).toBe(200)
  })

  it('resend answers the same for unknown and verified emails, and sends nothing', async () => {
    await signUp()
    await verify(lastCode())
    sent.mockClear()

    for (const email of ['alice@example.com', 'nobody@example.com']) {
      const res = await resend(email)
      expect(res.status).toBe(200)
      expect(res.body).toEqual({ success: true, data: { sent: true } })
    }
    expect(sent).not.toHaveBeenCalled()
  })

  it('a login attempt by an unverified user emails a fresh code', async () => {
    await signUp()
    await endCooldown()
    sent.mockClear()

    expect((await login()).body.error.code).toBe('email_not_verified')
    expect(sent).toHaveBeenCalledTimes(1)
    expect((await verify(lastCode())).status).toBe(200)
  })
})

describe('forgot and reset password', () => {
  const forgot = (email: string) => request(app).post('/auth/forgot-password').send({ email })
  const reset = (code: string, password = 'brand new pass') =>
    request(app).post('/auth/reset-password').send({ email: 'ALICE@example.com', code, password })

  /** Signs Alice up and verifies her. Returns her cookies. */
  async function verifiedAlice() {
    await signUp()
    return cookies(await verify(lastCode()))
  }

  it('answers the same for an unknown email, and sends nothing', async () => {
    await verifiedAlice()
    sent.mockClear()
    const known = await forgot('alice@example.com')
    const unknown = await forgot('nobody@example.com')
    expect(unknown.status).toBe(200)
    expect(unknown.body).toEqual(known.body)
    expect(sent).toHaveBeenCalledTimes(1)
    expect(sent.mock.calls[0][0]).toBe('alice@example.com')
  })

  it('resets the password, ends every old session and logs this device in', async () => {
    const oldCookies = await verifiedAlice()
    await forgot('alice@example.com')

    expect((await reset(wrong(lastCode()))).body.error.code).toBe('invalid_code')

    const res = await reset(lastCode())
    expect(res.status).toBe(200)
    expect(res.body.data).toMatchObject({ username: 'Alice', email_verified: true })
    expect(cookie(res, 'access_token')).toBeTruthy()

    // The old refresh token is gone.
    expect((await request(app).post('/auth/refresh').set('Cookie', oldCookies)).status).toBe(401)

    // Only the new password works.
    expect((await login()).status).toBe(401)
    expect((await login('brand new pass')).status).toBe(200)
  })

  it('a reset also verifies the email (the code proved it)', async () => {
    await signUp()
    await endCooldown()
    await forgot('alice@example.com')
    expect((await reset(lastCode())).status).toBe(200)
    expect((await login('brand new pass')).status).toBe(200)
  })

  it('a verify code does not reset the password', async () => {
    await signUp()
    const verifyCode = lastCode()
    expect((await reset(verifyCode)).body.error.code).toBe('invalid_code')
    expect((await verify(verifyCode)).status).toBe(200)
  })
})
