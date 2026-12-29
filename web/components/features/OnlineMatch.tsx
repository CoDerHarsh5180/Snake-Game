"use client"

import { useCallback, useEffect, useEffectEvent, useRef } from "react"
import { GameCanvas } from "@/components/game/GameCanvas"
import { SwipeLayer } from "@/components/game/SwipeLayer"
import { DPAD_PX, TouchControls } from "@/components/game/TouchControls"
import { Button } from "@/components/ui/Button"
import { Card, CardTitle } from "@/components/ui/Card"
import { cn } from "@/components/ui/cn"
import type { Match } from "@/hooks/useMatch"
import { useCoarsePointer, useSettings } from "@/hooks/useSettings"
import { useViewportHeight } from "@/hooks/useViewportHeight"
import type { Direction, GameState } from "@/lib/engine"
import { getKeyAction } from "@/lib/input/keyboard"
import { BOARD_BACKGROUNDS, matchSkin } from "@/lib/render/skins"

// Same order as the snakes: the renderer gives snake N the color --player-N.
const PLAYER_COLORS = ["bg-player-1", "bg-player-2", "bg-player-3", "bg-player-4"]

/** What the players are playing for: the time left, or the score to reach. */
function goalText({ config, elapsedMs }: GameState): string | null {
  const win = config.winCondition
  if (win.type === "targetScore") return `First to ${win.score}`
  if (win.type !== "timeLimit") return null
  const seconds = Math.max(0, Math.ceil((win.ms - elapsedMs) / 1000))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
}

/** A running or finished match: every player's score, the shared board and this player's controls. */
export function OnlineMatch({
  match,
  userId,
  onSteer,
  onRematch,
  onClose,
  onLeave,
}: {
  match: Match
  userId: string
  onSteer: (dir: Direction) => void
  /** After the match. null = this player can't start one now (not the host, or alone in the room). */
  onRematch: (() => void) | null
  /** Back to the lobby, after the match. */
  onClose: () => void
  onLeave: () => void
}) {
  const { players, state, results } = match
  const { settings } = useSettings()
  const boardRef = useRef<HTMLDivElement>(null)
  const over = state.status === "over"
  const mine = players.findIndex((p) => p.userId === userId)
  const alive = state.snakes[mine]?.alive ?? false
  const canSteer = alive && !over

  // Focus rule: game keys are ignored while a button has focus, so the board takes it.
  useEffect(() => boardRef.current?.focus({ preventScroll: true }), [])

  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (over) return
    const action = getKeyAction(e, settings.keyBindings)
    if (!action) return
    e.preventDefault() // stop Space / arrows from scrolling the page
    // Online games can't be paused, so only turns do something.
    if (action === "pause" || action === "primary" || e.repeat || !canSteer) return
    onSteer(action)
  })
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKeyDown(e)
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [])

  const coarse = useCoarsePointer()
  const showTouch = settings.touchControls === "on" || (settings.touchControls === "auto" && coarse)
  const dpad = showTouch && settings.controlScheme === "dpad"
  const swipe = showTouch && settings.controlScheme === "swipe"
  const viewportH = useViewportHeight()
  const maxHeight = Math.max(240, viewportH - (dpad ? 290 + DPAD_PX[settings.dpadSize] : 340))

  const skinFor = useCallback(
    (snakeId: string) => {
      const i = Number(snakeId.slice(1)) - 1 // p1, p2, ... in player order
      return matchSkin(players[i]?.skin ?? "classic")
    },
    [players],
  )

  const goal = goalText(state)
  const best = results?.filter((r) => r.place === 1) ?? []
  const title = best.length !== 1 ? "Draw" : best[0].userId === userId ? "You won" : `${best[0].username} won`

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center gap-4 px-4 py-4">
      <ul aria-label="Players" className="flex w-full flex-wrap justify-center gap-x-6 gap-y-2">
        {players.map((p, i) => {
          const snake = state.snakes[i]
          return (
            <li key={p.userId} className={cn("flex items-center gap-2", !snake.alive && "opacity-50")}>
              <span aria-hidden className={cn("size-4 rounded-sm", PLAYER_COLORS[i])} />
              <span className="max-w-32 truncate font-body text-lg text-fg">
                {p.userId === userId ? "You" : p.username}
              </span>
              <span className="font-mono text-3xl leading-none text-hud-text tabular-nums">{snake.score}</span>
              {snake.alive ? null : <span className="font-body text-sm text-fg-muted">Out</span>}
            </li>
          )
        })}
      </ul>

      {goal ? <p className="font-mono text-3xl leading-none text-hud-text tabular-nums">{goal}</p> : null}

      {/* Focus holder only (not a control), like in the solo game. */}
      <div ref={boardRef} tabIndex={-1} className="relative w-full" style={{ outline: "none" }}>
        <GameCanvas
          state={state}
          running={!over}
          skinFor={skinFor}
          background={BOARD_BACKGROUNDS[settings.background]}
          maxHeight={maxHeight}
        />
        {swipe ? <SwipeLayer onDirection={onSteer} disabled={!canSteer} /> : null}
        {results ? (
          <div className="absolute inset-0 z-overlay flex items-center justify-center p-2">
            <Card role="status" className="flex max-w-full flex-col items-center gap-4 bg-surface-raised/95 text-center">
              <CardTitle className="mb-0">{title}</CardTitle>
              <ol className="flex w-56 max-w-full flex-col">
                {results.map((r) => (
                  <li key={r.userId} className="flex items-center gap-3">
                    <span className="font-mono text-2xl text-fg-muted">{r.place}.</span>
                    <span
                      aria-hidden
                      className={cn("size-3 rounded-sm", PLAYER_COLORS[players.findIndex((p) => p.userId === r.userId)])}
                    />
                    <span className="min-w-0 flex-1 truncate text-left font-body text-lg">
                      {r.userId === userId ? "You" : r.username}
                    </span>
                    <span className="font-mono text-2xl text-hud-text tabular-nums">{r.score}</span>
                  </li>
                ))}
              </ol>
              <div className="flex flex-wrap justify-center gap-3">
                {onRematch ? <Button onClick={onRematch}>Rematch</Button> : null}
                <Button variant="secondary" onClick={onClose}>
                  Back to room
                </Button>
              </div>
            </Card>
          </div>
        ) : null}
      </div>

      {dpad ? <TouchControls onDirection={onSteer} disabled={!canSteer} size={settings.dpadSize} /> : null}
      <p role="status" className="font-body text-fg-muted">
        {!alive && !over ? "You're out. Watch until the match ends." : null}
      </p>
      <Button size="sm" variant="ghost" onClick={onLeave}>
        Leave room
      </Button>
    </div>
  )
}
