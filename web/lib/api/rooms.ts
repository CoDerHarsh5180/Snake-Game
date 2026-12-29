import type { OnlineRules } from "@/lib/engine"
import type { SkinId } from "@/lib/render/skins"
import { ApiError } from "./client"
import { gameSocket } from "./socket"

export type RoomPlayer = { userId: string; username: string; skin: SkinId }
/** A lobby, as the server sends it. Players are in join order. */
export type Room = { code: string; hostId: string; players: RoomPlayer[]; status: "lobby" | "playing"; rules: OnlineRules }

export const MIN_ROOM_PLAYERS = 2
export const MAX_ROOM_PLAYERS = 4
export const ROOM_CODE_LENGTH = 6

type Reply<T> = { success: true; data: T } | { success: false; error: { code: string; message: string } }

/** Sends an event and waits for the server's answer. Throws ApiError, like `api()` does for REST. */
async function ask<T>(event: string, ...args: unknown[]): Promise<T> {
  let reply: Reply<T>
  try {
    reply = await gameSocket.timeout(5000).emitWithAck(event, ...args)
  } catch {
    throw new ApiError(0, "network_error", "The game server didn't answer. Try again.")
  }
  if (!reply.success) throw new ApiError(400, reply.error.code, reply.error.message)
  return reply.data
}

export const roomsApi = {
  create: () => ask<Room>("room:create"),
  join: (code: string) => ask<Room>("room:join", code),
  leave: () => ask<void>("room:leave"),
  /** Host only, with 2 or more players. */
  start: () => ask<void>("match:start"),
  /** Host only, before a match. */
  setRules: (rules: OnlineRules) => ask<void>("room:rules", rules),
  /** How the others see this player's snake. */
  setSkin: (skin: SkinId) => ask<void>("player:skin", skin),
}
