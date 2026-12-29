import { setTimeout as wait } from 'node:timers/promises'
import type { Server } from 'socket.io'
import type { Player, Room } from './rooms'
import { createGame, eliminate, newSeed, onlineToConfig, rankSnakes, step, type Direction, type GameState, type PlayerInputs } from '@web/lib/engine'
import { DirectionQueue } from '@web/lib/input/directionQueue'
import { saveMatch, type PlayerResult } from './matchHistory'

type Match = {
  state: GameState,
  players: Player[],
  queues: DirectionQueue[]
}

const matches = new Map<string, Match>()


export function addTurn(code:string, userId:string, dir:Direction){
  const match = matches.get(code)
  if(!match) return 
  const i = match.players.findIndex((p)=>p.userId===userId)
  const snake = match.state.snakes[i]
  if(!snake?.alive) return
  match.queues[i].push(dir, snake.dir)
}

async function playMatch(io:Server, room:Room) {
  // Copies, so leaving the room or changing skin can't change a running match.
  const players = room.players.map((p) => ({ ...p }))
  const match:Match = {
    state: createGame(onlineToConfig(room.rules, players.length), newSeed()),
    players, 
    queues:players.map(()=>new DirectionQueue())
  }
  matches.set(room.code, match)
  io.to(room.code).emit('match:players', players)
  io.to(room.code).emit('match:state', match.state)

  // Counts rounds, not ticks: a player who leaves is out between two ticks.
  const diedAt: Record<string, number> = {}
  let round = 0

  while(match.state.status === 'running'){
    await wait(match.state.tickMs)
    const inputs:PlayerInputs={}
    match.state.snakes.forEach((snake, i)=>{
      inputs[snake.id] = match.queues[i].shift()
    })
    match.state = step(match.state, inputs)
    round++
    for (const snake of match.state.snakes) {
      if (!snake.alive) diedAt[snake.id] ??= round
    }
    io.to(room.code).emit('match:state', match.state)
  }

  matches.delete(room.code)
  const places = rankSnakes(match.state, diedAt)
  const results: PlayerResult[] = match.state.snakes
    .map((snake, i) => ({
      userId: players[i].userId,
      username: players[i].username,
      place: places[i],
      score: snake.score,
      length: snake.body.length,
    }))
    .sort((a, b) => a.place - b.place)
  io.to(room.code).emit('match:over', results)

  // The players don't wait for the database, and a failure must not stop the room.
  saveMatch(room.rules, match.state.elapsedMs, results).catch((err) => console.error('Match not saved', err))
}


export async function startMatch(io: Server, room: Room) {
  room.status = 'playing'
  io.to(room.code).emit('room:update', room)

  for (const seconds of [3, 2, 1]) {
    io.to(room.code).emit('match:countdown', seconds)
    await wait(1000)
  }

  // Someone may have left during the countdown.
  if (room.players.length >= 2) await playMatch(io, room)

  room.status = 'lobby'
  io.to(room.code).emit('room:update', room)
}


export function removePlayer(code: string, userId: string) {
  const match = matches.get(code)
  if (!match) return
  const i = match.players.findIndex((p) => p.userId === userId)
  if (i === -1) return
  match.state = eliminate(match.state, match.state.snakes[i].id)
}

export function getMatchPlayers(code: string): Player[] | undefined {
  return matches.get(code)?.players
}
