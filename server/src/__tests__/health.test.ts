import request from 'supertest'
import { afterAll, expect, it } from 'vitest'
import { app } from '../app'
import { db } from '../db'

afterAll(() => db.end())

it('GET /health says the database is up', async () => {
  const res = await request(app).get('/health')
  expect(res.status).toBe(200)
  expect(res.body).toEqual({ success: true, data: { db: 'up' } })
})
