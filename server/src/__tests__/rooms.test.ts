import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createRoom, EMPTY_ROOM_MS, getRoom, joinRoom, leaveRoom, type Player } from '../rooms'

const player = (userId: string): Player => ({ userId, username: `user${userId}`, skin: 'classic' })

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

it('deletes an empty room after 5 minutes', () => {
  const { code } = createRoom(player('1'))
  expect(leaveRoom(code, '1')).toBeUndefined()
  vi.advanceTimersByTime(EMPTY_ROOM_MS - 1)
  expect(getRoom(code)).toBeDefined()
  vi.advanceTimersByTime(1)
  expect(getRoom(code)).toBeUndefined()
})

it('keeps the room, its rules and its code when someone comes back in time', () => {
  const room = createRoom(player('1'))
  room.rules = { ...room.rules, walls: 'wrap' }
  leaveRoom(room.code, '1')
  vi.advanceTimersByTime(EMPTY_ROOM_MS / 2)
  expect(joinRoom(player('2'), room.code)).toMatchObject({ hostId: '2', rules: { walls: 'wrap' } })
  vi.advanceTimersByTime(EMPTY_ROOM_MS * 2)
  expect(getRoom(room.code)).toBeDefined()
})

it('keeps at most one empty room per player', () => {
  const first = createRoom(player('1'))
  leaveRoom(first.code, '1')
  const second = createRoom(player('1'))
  expect(getRoom(first.code)).toBeUndefined()
  expect(getRoom(second.code)).toBeDefined()
})
