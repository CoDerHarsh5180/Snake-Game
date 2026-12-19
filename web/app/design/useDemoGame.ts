import { useCallback, useEffect, useState } from "react"
import { createGame, DEFAULT_CONFIG, newSeed, step, type GameState } from "@/lib/engine"
import { demoBotMove } from "./demoBot"

const DEMO_CONFIG = { ...DEFAULT_CONFIG, cols: 20, rows: 14, tickMs: 140 }

/** A bot-played game for the style guide. Restarts by itself when the snake dies. */
export function useDemoGame(running: boolean) {
  // Created after mount: the seed is random, so the server and client would disagree.
  const [state, setState] = useState<GameState | null>(null)

  useEffect(() => {
    const id = setTimeout(() => setState(createGame(DEMO_CONFIG, newSeed())), 0)
    return () => clearTimeout(id)
  }, [])

  const hasGame = state !== null
  useEffect(() => {
    if (!running || !hasGame) return
    const id = setInterval(() => {
      setState((s) => {
        if (!s) return s
        if (s.status === "over") return createGame(DEMO_CONFIG, newSeed())
        return step(s, { p1: demoBotMove(s) })
      })
    }, DEMO_CONFIG.tickMs)
    return () => clearInterval(id)
  }, [running, hasGame])

  const restart = useCallback(() => setState(createGame(DEMO_CONFIG, newSeed())), [])
  return { state, restart }
}
