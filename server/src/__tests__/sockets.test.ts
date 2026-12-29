import { DEFAULT_ONLINE_RULES, type GameState } from '@web/lib/engine'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { io as connect, type Socket } from 'socket.io-client'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../db'
import type { Player, Room } from '../rooms'
import { endGameConnection, startSockets } from '../sockets'
import { createAccessToken } from '../utils/tokens'

const httpServer = createServer()
const GRACE_MS = 300 // 5 seconds in the real server
const io = startSockets(httpServer, GRACE_MS)
let url: string
let clients: Socket[] = []

beforeAll(async () => {
  await new Promise<void>((done) => httpServer.listen(0, done))
  url = `http://localhost:${(httpServer.address() as AddressInfo).port}`
})
// Ids keep counting up: the server may still hold a seat for a player of the previous test.
beforeEach(() => db.query('TRUNCATE users CASCADE'))
afterEach(() => {
  clients.forEach((c) => c.disconnect())
  clients = []
})
afterAll(async () => {
  await io.close()
  await db.end()
})

async function addUser(name: string): Promise<string> {
  const { rows } = await db.query(
    'INSERT INTO users (username, email, email_verified) VALUES ($1, $2, true) RETURNING id',
    [name, `${name}@example.com`],
  )
  return rows[0].id
}

function open(cookie?: string): Socket {
  const client = connect(url, { forceNew: true, reconnection: false, extraHeaders: cookie ? { cookie } : undefined })
  clients.push(client)
  return client
}

/** Connects with this cookie text. Gives "connected", or the reason the server refused. */
function tryConnect(cookie?: string): Promise<string> {
  const client = open(cookie)
  return new Promise((done) => {
    client.on('connect', () => done('connected'))
    client.on('connect_error', (err) => done(err.message))
  })
}

describe('socket login check', () => {
  it('refuses a guest', async () => {
    expect(await tryConnect()).toBe('not_logged_in')
  })

  it('refuses a request that has only other cookies', async () => {
    expect(await tryConnect('theme=dark')).toBe('not_logged_in')
  })

  it('refuses a bad token', async () => {
    expect(await tryConnect('access_token=nonsense')).toBe('invalid_token')
  })

  it('refuses a user that no longer exists', async () => {
    expect(await tryConnect(`access_token=${createAccessToken('9999')}`)).toBe('invalid_token')
  })

  it('lets a logged-in player in and remembers who it is', async () => {
    const id = await addUser('alice')
    expect(await tryConnect(`theme=dark; access_token=${createAccessToken(id)}`)).toBe('connected')
    const [socket] = await io.fetchSockets()
    expect(socket.data).toMatchObject({ userId: id, username: 'alice' })
  })
})

describe('rooms', () => {
  /** A connected player that remembers the last room:update it got. */
  async function player(name: string) {
    const id = await addUser(name)
    const socket = open(`access_token=${createAccessToken(id)}`)
    const me = {
      id,
      socket,
      room: undefined as Room | undefined,
      ask: (event: string, ...args: unknown[]) => socket.timeout(1000).emitWithAck(event, ...args),
      names: () => me.room?.players.map((p) => p.username),
    }
    socket.on('room:update', (room: Room) => (me.room = room))
    await new Promise<void>((done) => socket.on('connect', done))
    return me
  }
  const create = async (p: Awaited<ReturnType<typeof player>>): Promise<string> =>
    (await p.ask('room:create')).data.code

  it('creates a room with the player as host', async () => {
    const alice = await player('alice')
    const res = await alice.ask('room:create')
    expect(res).toMatchObject({
      success: true,
      data: {
        code: expect.stringMatching(/^[A-HJKMNP-Z2-9]{6}$/),
        hostId: alice.id,
        players: [{ userId: alice.id, username: 'alice', skin: 'classic' }],
        rules: DEFAULT_ONLINE_RULES,
      },
    })
  })

  it('joins by code in any letter case, and everyone sees the new list', async () => {
    const [alice, bob] = [await player('alice'), await player('bob')]
    const code = await create(alice)
    const res = await bob.ask('room:join', code.toLowerCase())
    expect(res.success).toBe(true)
    expect(res.data.code).toBe(code)
    await vi.waitFor(() => expect(alice.names()).toEqual(['alice', 'bob']))
    await vi.waitFor(() => expect(bob.names()).toEqual(['alice', 'bob']))
  })

  it('refuses a wrong code, a missing code and a full room', async () => {
    const [alice, eve] = [await player('alice'), await player('eve')]
    const code = await create(alice)
    expect((await eve.ask('room:join', 'WRONG2')).error.code).toBe('room_not_found')
    expect((await eve.ask('room:join', { not: 'text' })).error.code).toBe('validation_failed')
    for (const name of ['bob', 'carol', 'dave']) await (await player(name)).ask('room:join', code)
    expect((await eve.ask('room:join', code)).error.code).toBe('room_full')
  })

  it('leaving passes the host on, and an empty room can be joined again', async () => {
    const [alice, bob] = [await player('alice'), await player('bob')]
    const code = await create(alice)
    await bob.ask('room:join', code)
    await alice.ask('room:leave')
    await vi.waitFor(() => expect(bob.room).toMatchObject({ hostId: bob.id, players: [{ username: 'bob' }] }))
    await bob.ask('room:leave')
    // The empty room waits: whoever comes back first is the host.
    expect((await alice.ask('room:join', code)).data).toMatchObject({ hostId: alice.id, players: [{ username: 'alice' }] })
  })

  it('a player who does not come back in time leaves the room', async () => {
    const [alice, bob] = [await player('alice'), await player('bob')]
    await bob.ask('room:join', await create(alice))
    alice.socket.disconnect()
    await vi.waitFor(() => expect(bob.names()).toEqual(['bob']))
  })

  it('joining another room leaves the first one', async () => {
    const [alice, bob, carol] = [await player('alice'), await player('bob'), await player('carol')]
    const first = await create(alice)
    const second = await create(carol)
    await bob.ask('room:join', first)
    await bob.ask('room:join', second)
    await vi.waitFor(() => expect(alice.names()).toEqual(['alice']))
    await vi.waitFor(() => expect(carol.names()).toEqual(['carol', 'bob']))
  })

  it('joining your own room again keeps you in it as host', async () => {
    const alice = await player('alice')
    const code = await create(alice)
    const res = await alice.ask('room:join', code)
    expect(res.data).toMatchObject({ code, hostId: alice.id, players: [{ username: 'alice' }] })
  })

  it('a wrong code keeps you in your current room', async () => {
    const [alice, bob] = [await player('alice'), await player('bob')]
    const code = await create(alice)
    await alice.ask('room:join', 'WRONG2')
    expect((await bob.ask('room:join', code)).data.players).toHaveLength(2)
  })

  it('only the host can start, and only with 2 or more players', async () => {
    const [alice, bob] = [await player('alice'), await player('bob')]
    expect((await alice.ask('match:start')).error.code).toBe('not_in_room')
    const code = await create(alice)
    expect((await alice.ask('match:start')).error.code).toBe('not_enough_players')
    await bob.ask('room:join', code)
    expect((await bob.ask('match:start')).error.code).toBe('not_host')
    expect((await alice.ask('match:start')).success).toBe(true)
  })

  it('counts down 3, 2, 1 for everyone, and nobody can start or join meanwhile', async () => {
    const [alice, bob, carol] = [await player('alice'), await player('bob'), await player('carol')]
    const code = await create(alice)
    await bob.ask('room:join', code)
    const seen: number[] = []
    bob.socket.on('match:countdown', (seconds: number) => seen.push(seconds))

    await alice.ask('match:start')
    await vi.waitFor(() => expect(bob.room?.status).toBe('playing'))
    expect((await alice.ask('match:start')).error.code).toBe('match_running')
    expect((await carol.ask('room:join', code)).error.code).toBe('match_running')
    await vi.waitFor(() => expect(seen).toEqual([3, 2, 1]), 3000)

    // The match begins, and turns sent by a browser reach that player's snake.
    let state: GameState | undefined
    bob.socket.on('match:state', (s: GameState) => (state = s))
    await vi.waitFor(() => expect(state).toBeDefined(), 2000)
    alice.socket.emit('match:turn', 'sideways')
    alice.socket.emit('match:turn', 'down')
    await vi.waitFor(() => expect(state!.snakes.map((s) => s.dir)).toEqual(['down', 'left']))
  })

  const pause = (ms: number) => new Promise((done) => setTimeout(done, ms))

  /** The same player connecting again: a refresh, or a second tab. Remembers what the server sends. */
  async function comeBack(p: Awaited<ReturnType<typeof player>>) {
    const socket = open(`access_token=${createAccessToken(p.id)}`)
    const got: { room?: Room; players?: Player[]; state?: GameState } = {}
    socket.on('room:update', (room: Room) => (got.room = room))
    socket.on('match:players', (players: Player[]) => (got.players = players))
    socket.on('match:state', (state: GameState) => (got.state = state))
    await new Promise<void>((done) => socket.on('connect', done))
    return { socket, got }
  }

  it('coming back in time keeps the place and the host role', async () => {
    const [alice, bob] = [await player('alice'), await player('bob')]
    await bob.ask('room:join', await create(alice))
    alice.socket.disconnect()
    await pause(GRACE_MS / 3)
    const { got } = await comeBack(alice)
    await vi.waitFor(() => expect(got.room?.hostId).toBe(alice.id))
    await pause(GRACE_MS * 1.5)
    expect(bob.names()).toEqual(['alice', 'bob'])
  })

  it('a second tab takes over, and closing the first does not remove the player', async () => {
    const [alice, bob] = [await player('alice'), await player('bob')]
    const code = await create(alice)
    await bob.ask('room:join', code)
    const reason = new Promise((done) => alice.socket.on('disconnect', done))
    const { got } = await comeBack(alice)
    expect(await reason).toBe('io server disconnect')
    await vi.waitFor(() => expect(got.room?.code).toBe(code))
    await pause(GRACE_MS * 1.5)
    expect(bob.names()).toEqual(['alice', 'bob'])
  })

  it('coming back mid-match gives the same snake; staying away takes it out', async () => {
    const [alice, bob] = [await player('alice'), await player('bob')]
    await bob.ask('room:join', await create(alice))
    let state: GameState | undefined
    bob.socket.on('match:state', (s: GameState) => (state = s))
    await alice.ask('match:start')
    await vi.waitFor(() => expect(state).toBeDefined(), 5000)

    alice.socket.disconnect()
    const { socket, got } = await comeBack(alice)
    await vi.waitFor(() => expect(got.state).toBeDefined())
    expect(got.players?.map((p) => p.username)).toEqual(['alice', 'bob'])
    socket.emit('match:turn', 'down')
    await vi.waitFor(() => expect(state!.snakes[0]).toMatchObject({ dir: 'down', alive: true }))

    socket.disconnect()
    await vi.waitFor(() => expect(state).toMatchObject({ status: 'over', winners: ['p2'] }), 1500)
  }, 10_000)

  it('only the host changes the rules, and only to valid ones', async () => {
    const [alice, bob] = [await player('alice'), await player('bob')]
    const code = await create(alice)
    await bob.ask('room:join', code)
    const rules = { ...DEFAULT_ONLINE_RULES, walls: 'wrap', win: 'targetScore', winValue: 10 }
    expect((await bob.ask('room:rules', rules)).error.code).toBe('not_host')
    expect((await alice.ask('room:rules', { ...rules, cols: 5000 })).error.code).toBe('validation_failed')
    expect((await alice.ask('room:rules', 'fast')).error.code).toBe('validation_failed')
    expect((await alice.ask('room:rules', rules)).success).toBe(true)
    await vi.waitFor(() => expect(bob.room?.rules).toEqual(rules))
  })

  it('shows every player with their own skin, also after coming back', async () => {
    const [alice, bob] = [await player('alice'), await player('bob')]
    const code = await create(alice)
    expect((await bob.ask('player:skin', 'ember')).success).toBe(true)
    expect((await bob.ask('player:skin', 'invisible')).error.code).toBe('validation_failed')
    await bob.ask('room:join', code)
    const skins = () => alice.room?.players.map((p) => p.skin)
    await vi.waitFor(() => expect(skins()).toEqual(['classic', 'ember']))
    const { socket } = await comeBack(bob)
    await socket.timeout(1000).emitWithAck('player:skin', 'candy')
    await vi.waitFor(() => expect(skins()).toEqual(['classic', 'candy']))
  })

  it('a logout ends the game connection of that player only', async () => {
    const [alice, bob] = [await player('alice'), await player('bob')]
    await bob.ask('room:join', await create(alice))
    const ended = vi.fn()
    bob.socket.on('session:ended', ended)
    const reason = new Promise((done) => bob.socket.on('disconnect', done))
    endGameConnection(bob.id)
    expect(await reason).toBe('io server disconnect')
    expect(ended).toHaveBeenCalledOnce()
    expect(alice.socket.connected).toBe(true)
    await vi.waitFor(() => expect(alice.names()).toEqual(['alice']))
  })
})
