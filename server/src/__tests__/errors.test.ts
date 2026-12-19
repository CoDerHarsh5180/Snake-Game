import express from 'express'
import request from 'supertest'
import { afterAll, expect, it } from 'vitest'
import { app } from '../app'
import { db } from '../db'
import { AppError, errorHandler } from '../errors'

afterAll(() => db.end())

it('answers unknown routes with a 404 error', async () => {
  const res = await request(app).get('/nope')
  expect(res.status).toBe(404)
  expect(res.body).toEqual({ success: false, error: { code: 'not_found', message: 'No route for GET /nope' } })
})

it('answers bad JSON with a 400 error', async () => {
  const res = await request(app).post('/health').set('Content-Type', 'application/json').send('{bad')
  expect(res.status).toBe(400)
  expect(res.body.error.code).toBe('invalid_json')
})

// A small app just for these tests, with routes that throw.
const testApp = express()
testApp.get('/taken', () => {
  throw new AppError(409, 'username_taken', 'That username is taken')
})
testApp.get('/bug', () => {
  throw new Error('secret details')
})
testApp.use(errorHandler)

it('sends an AppError with its status, code and message', async () => {
  const res = await request(testApp).get('/taken')
  expect(res.status).toBe(409)
  expect(res.body).toEqual({ success: false, error: { code: 'username_taken', message: 'That username is taken' } })
})

it('hides the details of unexpected errors', async () => {
  const res = await request(testApp).get('/bug')
  expect(res.status).toBe(500)
  expect(res.body).toEqual({ success: false, error: { code: 'internal_error', message: 'Something went wrong' } })
})
