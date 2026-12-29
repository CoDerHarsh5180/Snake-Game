import { DEFAULT_ONLINE_RULES, type GameState } from '@web/lib/engine'
import type { Server } from 'socket.io'
import { beforeEach, expect, it, vi } from 'vitest'
import { addTurn, removePlayer, startMatch } from '../match'
import { saveMatch } from '../matchHistory'
import type { Room } from '../rooms'

// No real waiting: a whole match takes a few milliseconds.
const onWait = vi.hoisted(() => vi.fn())
vi.mock('node:timers/promises', () => ({ setTimeout: async (ms: number) => onWait(ms) }))

// Saving is tested with the real database in matches.test.ts.
vi.mock('../matchHistory', () => ({ saveMatch: vi.fn(async () => {}) }))

let room: Room
let sent: [event: string, data: unknown][]
const io = {
  to: () => ({ emit: (event: string, data: unknown) => sent.push([event, structuredClone(data)]) }),
} as unknown as Server
const all = (event: string) => sent.filter(([e]) => e === event).map(([, data]) => data)

beforeEach(() => {
  onWait.mockReset()
  vi.mocked(saveMatch).mockClear()
  sent = []
  const players = ['alice', 'bob'].map((username, i) => ({ userId: String(i + 1), username, skin: 'classic' as const }))
  room = { code: 'ABCDEF', hostId: '1', players, status: 'lobby', rules: DEFAULT_ONLINE_RULES }
})

it('counts down, sends every tick in order, then the winners, then opens the lobby again', async () => {
  await startMatch(io, room)
  expect(all('match:countdown')).toEqual([3, 2, 1])

  const states = all('match:state') as GameState[]
  expect(states[0].snakes).toHaveLength(2)
  expect(states.map((s) => s.tick)).toEqual(states.map((_, i) => i))
  expect(states.at(-1)!.status).toBe('over')
  // Going straight, alice hits her wall one tick before bob.
  const results = [
    { userId: '2', username: 'bob', place: 1, score: 0, length: 1 },
    { userId: '1', username: 'alice', place: 2, score: 0, length: 1 },
  ]
  expect(all('match:over')).toEqual([results])
  expect(all('match:players')).toEqual([room.players])
  expect(saveMatch).toHaveBeenCalledExactlyOnceWith(room.rules, states.at(-1)!.elapsedMs, results)

  expect(sent.at(-1)).toEqual(['room:update', expect.objectContaining({ status: 'lobby' })])
})

it('uses one queued turn per tick, only for the player who sent it', async () => {
  // Waits 1-3 are the countdown, wait 4 is the first tick.
  let waits = 0
  onWait.mockImplementation(() => {
    waits++
    if (waits === 2) addTurn(room.code, '1', 'down') // no match yet: ignored
    if (waits !== 4) return
    addTurn(room.code, '1', 'left') // alice goes right, so this would be a reverse: ignored
    addTurn(room.code, '1', 'down')
    addTurn(room.code, '1', 'left')
    addTurn(room.code, '99', 'up') // not in this match
    addTurn('OTHER2', '1', 'up') // no such room
  })
  await startMatch(io, room)
  const dirs = (all('match:state') as GameState[]).slice(0, 4).map((s) => s.snakes.map((snake) => snake.dir))
  expect(dirs).toEqual([
    ['right', 'left'],
    ['down', 'left'],
    ['left', 'left'],
    ['left', 'left'],
  ])
})

it('keeps every player on their own snake when someone leaves', async () => {
  room.players.push({ userId: '3', username: 'carol', skin: 'ember' })
  let waits = 0
  onWait.mockImplementation(() => {
    waits++
    if (waits !== 4) return
    room.players.shift() // alice leaves
    addTurn(room.code, '3', 'left') // carol starts going down
  })
  await startMatch(io, room)
  const second = (all('match:state') as GameState[])[1]
  expect(second.snakes.map((s) => s.dir)).toEqual(['right', 'left', 'left'])
})

it('a player who leaves mid-match is out at once, and the last one left wins', async () => {
  let waits = 0
  onWait.mockImplementation(() => {
    waits++
    if (waits !== 6) return
    removePlayer(room.code, '99') // not in this match: ignored
    removePlayer(room.code, '1')
  })
  await startMatch(io, room)
  const states = all('match:state') as GameState[]
  expect(states).toHaveLength(4) // the start, two ticks, and the end
  expect(states.at(-1)!.snakes.map((s) => s.alive)).toEqual([false, true])
  expect(all('match:over')).toMatchObject([[{ username: 'bob', place: 1 }, { username: 'alice', place: 2 }]])
})

it('ranks a player who left after the one who died before them', async () => {
  room.players.push({ userId: '3', username: 'carol', skin: 'classic' })
  // Carol turns to the nearest wall and crashes first; bob leaves right after.
  let waits = 0
  onWait.mockImplementation(() => {
    if (++waits === 4) addTurn(room.code, '3', 'right')
    const last = all('match:state').at(-1) as GameState | undefined
    if (last?.snakes.some((s) => !s.alive)) removePlayer(room.code, '2')
  })
  await startMatch(io, room)
  const [results] = all('match:over') as { username: string; place: number }[][]
  expect(results.map((r) => [r.place, r.username])).toEqual([[1, 'alice'], [2, 'bob'], [3, 'carol']])
})

it("plays by the host's rules, and a failed save does not stop the room", async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.mocked(saveMatch).mockRejectedValueOnce(new Error('db down'))
  room.rules = { ...DEFAULT_ONLINE_RULES, walls: 'wrap', cols: 20, rows: 20, win: 'timeLimit', winValue: 30, tickMs: 250 }
  await startMatch(io, room)
  const states = all('match:state') as GameState[]
  expect(states).toHaveLength(30_000 / 250 + 1)
  expect(states[0].config).toMatchObject({ cols: 20, walls: 'wrap', winCondition: { type: 'timeLimit', ms: 30_000 } })
  expect(room.status).toBe('lobby')
  expect(log).toHaveBeenCalled()
  log.mockRestore()
})

it('goes back to the lobby when only one player is left after the countdown', async () => {
  onWait.mockImplementationOnce(() => room.players.pop())
  await startMatch(io, room)
  expect(all('match:state')).toEqual([])
  expect(room.status).toBe('lobby')
})
