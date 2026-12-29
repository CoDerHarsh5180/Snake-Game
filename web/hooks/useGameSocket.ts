import { useCallback, useEffect, useState } from "react"
import { authApi } from "@/lib/api/auth"
import { ApiError, refreshLogin } from "@/lib/api/client"
import { sessionStore } from "@/lib/api/session"
import { gameSocket, isLoginError } from "@/lib/api/socket"

export type ConnectionStatus =
  | "connecting"
  | "online"
  /** The server can't be reached. It keeps trying. */
  | "offline"
  /** This account opened the game in another tab, which took over. */
  | "replaced"

/**
 * Keeps the game socket connected while the screen is open. Use it only for logged-in players.
 * When the login has ended, the session becomes a guest, and the screen asks to log in.
 */
export function useGameSocket() {
  const [status, setStatus] = useState<ConnectionStatus>("connecting")

  useEffect(() => {
    let closed = false
    let refreshed = false // refresh the login once per failed connection, never in a loop
    let retry: ReturnType<typeof setTimeout> | undefined

    /** Socket.IO retries a lost connection by itself, but not one the server refused. */
    const offline = () => {
      setStatus("offline")
      clearTimeout(retry)
      if (!gameSocket.active) retry = setTimeout(() => gameSocket.connect(), 3000)
    }

    const onConnect = () => {
      refreshed = false
      setStatus("online")
    }
    // The server disconnects a player itself for two reasons: a newer tab took over, or this
    // account logged out somewhere (then it sends session:ended first).
    let sessionEnded = false
    const onSessionEnded = () => {
      sessionEnded = true
    }
    const onDisconnect = async (reason: string) => {
      if (reason !== "io server disconnect") return setStatus("offline")
      if (!sessionEnded) return setStatus("replaced")
      sessionEnded = false
      // Another device logged out: this one may still be logged in, and then just goes on.
      setStatus("connecting")
      const login = await refreshLogin()
      if (closed) return
      if (login === "refused") sessionStore.expire()
      else gameSocket.connect()
    }

    const onError = async (err: Error) => {
      if (!isLoginError(err)) return offline()
      if (refreshed) return sessionStore.expire()
      refreshed = true
      try {
        // The access cookie lasts 15 minutes. Any API call renews it (see client.ts).
        await authApi.me()
        if (!closed) gameSocket.connect()
      } catch (e) {
        if (closed) return
        if (e instanceof ApiError && e.status === 401) return sessionStore.expire()
        // The server went away in between: let a later try refresh again.
        refreshed = false
        offline()
      }
    }

    gameSocket.on("connect", onConnect)
    gameSocket.on("session:ended", onSessionEnded)
    gameSocket.on("disconnect", onDisconnect)
    gameSocket.on("connect_error", onError)
    gameSocket.connect()

    return () => {
      closed = true
      clearTimeout(retry)
      gameSocket.off("connect", onConnect)
      gameSocket.off("session:ended", onSessionEnded)
      gameSocket.off("disconnect", onDisconnect)
      gameSocket.off("connect_error", onError)
      gameSocket.disconnect()
    }
  }, [])

  /** After "replaced": play in this tab again (the other one then stops). */
  const takeOver = useCallback(() => {
    setStatus("connecting")
    gameSocket.connect()
  }, [])

  return { status, takeOver }
}
