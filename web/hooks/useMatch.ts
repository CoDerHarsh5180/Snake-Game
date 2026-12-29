import { useCallback, useEffect, useState } from "react"
import type { RoomPlayer } from "@/lib/api/rooms"
import { gameSocket } from "@/lib/api/socket"
import type { Direction, GameState } from "@/lib/engine"

/** How the match ended for one player. Place 1 = won; equal results share a place. */
export type PlayerResult = { userId: string; username: string; place: number; score: number; length: number }

export type Match = {
  /** players[0] steers state.snakes[0], and so on. */
  players: RoomPlayer[]
  /** The newest board. The server runs the game; we only draw it. */
  state: GameState
  /** Best first. null while the match is running. */
  results: PlayerResult[] | null
}

/** The match in this player's room (null = none). It stays after the end, until `close`. */
export function useMatch() {
  const [match, setMatch] = useState<Match | null>(null)

  useEffect(() => {
    // Sent when a match begins, and again to a player who comes back to a running one.
    let players: RoomPlayer[] = []
    const onPlayers = (list: RoomPlayer[]) => {
      players = list
    }
    const onState = (state: GameState) => setMatch({ players, state, results: null })
    const onOver = (results: PlayerResult[]) => setMatch((m) => m && { ...m, results })
    // A new countdown clears the last result.
    const clear = () => setMatch(null)

    gameSocket.on("match:players", onPlayers)
    gameSocket.on("match:state", onState)
    gameSocket.on("match:over", onOver)
    gameSocket.on("match:countdown", clear)
    gameSocket.on("disconnect", clear)
    return () => {
      gameSocket.off("match:players", onPlayers)
      gameSocket.off("match:state", onState)
      gameSocket.off("match:over", onOver)
      gameSocket.off("match:countdown", clear)
      gameSocket.off("disconnect", clear)
    }
  }, [])

  /** Sends a turn. The server queues it and ignores impossible ones, so nothing comes back. */
  const steer = useCallback((dir: Direction) => {
    gameSocket.emit("match:turn", dir)
  }, [])
  const close = useCallback(() => setMatch(null), [])

  return { match, steer, close }
}
