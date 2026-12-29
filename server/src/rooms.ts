import {randomInt} from 'node:crypto'
import { DEFAULT_ONLINE_RULES, type OnlineRules } from '@web/lib/engine'
import type { SkinId } from '@web/lib/render/skins'
import { AppError } from './errors';

export type Player = { userId: string; username: string; skin: SkinId }
export type Room = {
  code: string
  hostId: string
  /** In join order. */
  players: Player[]
  status: 'lobby' | 'playing'
  /** Picked by the host. */
  rules: OnlineRules
}

const rooms = new Map<string, Room>() 
const emptyTimers = new Map<string, NodeJS.Timeout>() // room code -> timer that deletes the empty room


const MAX_PLAYERS = 4
export const EMPTY_ROOM_MS = 5 * 60 * 1000
const CODE_LENGTH = 6
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

function newCode(): string {
  let code: string
  do {
    code = ''
    for (let i = 0; i < CODE_LENGTH; i++) {
      code += CODE_LETTERS[randomInt(CODE_LETTERS.length)]
    }
  } while (rooms.has(code))
  return code
}

function deleteRoom(code: string) {
  clearTimeout(emptyTimers.get(code))
  emptyTimers.delete(code)
  rooms.delete(code)
}

export const createRoom = (player:Player):Room=>{
    // At most one empty room waits per player, so creating rooms again and again can't fill the memory.
    for (const old of rooms.values()) {
        if (old.players.length === 0 && old.hostId === player.userId) deleteRoom(old.code)
    }

    const code = newCode()
    const room:Room = {code, hostId:player.userId, players:[player], status:'lobby', rules:DEFAULT_ONLINE_RULES}
    rooms.set(code, room)
    return room
}

export const joinRoom = (player:Player, code:string)=>{
    const room = rooms.get(code.toUpperCase())
    if(!room) throw new AppError(404, 'room_not_found', "No room exists with this code")
    const alreadyIn = room.players.some((p) => p.userId === player.userId)
    if (alreadyIn) return room

    if (room.status === 'playing') throw new AppError(409, 'match_running', 'This match has already started')

    if (room.players.length >= MAX_PLAYERS) throw new AppError(409, 'room_full', 'This room is full')

    // First one back in an empty room: keep the room, and they are the host now.
    if (room.players.length === 0) {
        clearTimeout(emptyTimers.get(room.code))
        emptyTimers.delete(room.code)
        room.hostId = player.userId
    }

    room.players.push(player)
    return room
}

/** Returns the room if someone is still in it. An empty room stays for a while, so players can come back. */
export function leaveRoom(code: string, userId: string): Room | undefined {
  const room = rooms.get(code.toUpperCase())
  if (!room) return undefined

  if (!room.players.some((p) => p.userId === userId)) return room
  room.players = room.players.filter((p) => p.userId !== userId)

  if (room.players.length === 0) {
    emptyTimers.set(room.code, setTimeout(() => deleteRoom(room.code), EMPTY_ROOM_MS).unref())
    return undefined
  }

  if (room.hostId === userId) room.hostId = room.players[0].userId
  return room
}

export function getRoom(code: string): Room | undefined {
  return rooms.get(code)
}

export function findRoom(userId: string): Room | undefined {
  for (const room of rooms.values()) {
    if (room.players.some((p) => p.userId === userId)) return room
  }
}
