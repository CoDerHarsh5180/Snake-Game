import { useCallback, useEffect, useState } from "react"
import { roomsApi, type Room } from "@/lib/api/rooms"
import { gameSocket } from "@/lib/api/socket"
import type { OnlineRules } from "@/lib/engine"

/** The room this player is in (null = none), kept up to date by the server. Actions throw ApiError. */
export function useRoom() {
  const [room, setRoom] = useState<Room | null>(null)
  /** 3, 2, 1 before a match, otherwise null. */
  const [countdown, setCountdown] = useState<number | null>(null)

  useEffect(() => {
    const onUpdate = (next: Room) => {
      setRoom(next)
      if (next.status === "lobby") setCountdown(null)
    }
    const onCountdown = (seconds: number) => setCountdown(seconds)
    // The server takes a player out of the room when the connection drops.
    const onDisconnect = () => {
      setRoom(null)
      setCountdown(null)
    }
    gameSocket.on("room:update", onUpdate)
    gameSocket.on("match:countdown", onCountdown)
    gameSocket.on("disconnect", onDisconnect)
    return () => {
      gameSocket.off("room:update", onUpdate)
      gameSocket.off("match:countdown", onCountdown)
      gameSocket.off("disconnect", onDisconnect)
    }
  }, [])

  // Creating and joining also send a room:update to this player, which sets the room.
  const create = useCallback(() => roomsApi.create(), [])
  const join = useCallback((code: string) => roomsApi.join(code), [])
  const leave = useCallback(async () => {
    await roomsApi.leave()
    setRoom(null)
    setCountdown(null)
  }, [])

  const start = useCallback(() => roomsApi.start(), [])

  const setRules = useCallback((rules: OnlineRules) => roomsApi.setRules(rules), [])

  return { room, countdown, create, join, leave, start, setRules }
}
