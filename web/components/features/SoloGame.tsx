"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Pause } from "lucide-react"
import { ControlsHint } from "@/components/game/ControlsHint"
import { Countdown } from "@/components/game/Countdown"
import { DifficultyPicker } from "@/components/game/DifficultyPicker"
import { GameCanvas } from "@/components/game/GameCanvas"
import { GameOverPanel } from "@/components/game/GameOverPanel"
import { HUD } from "@/components/game/HUD"
import { PauseMenu } from "@/components/game/PauseMenu"
import { SwipeLayer } from "@/components/game/SwipeLayer"
import { TouchControls } from "@/components/game/TouchControls"
import { Button } from "@/components/ui/Button"
import { Card, CardTitle } from "@/components/ui/Card"
import { IconButton } from "@/components/ui/IconButton"
import { Kbd } from "@/components/ui/Kbd"
import { cn } from "@/components/ui/cn"
import { useFeedback } from "@/hooks/useFeedback"
import { useBestScore, useCoarsePointer, useSettings } from "@/hooks/useSettings"
import { useSoloGame } from "@/hooks/useSoloGame"
import { useViewportHeight } from "@/hooks/useViewportHeight"
import {
  customToConfig,
  DIFFICULTY_PRESETS,
  soloOutcome,
  type Direction,
  type GameConfig,
  type GameState,
  type SoloOutcome,
} from "@/lib/engine"
import { BOARD_BACKGROUNDS, SNAKE_SKINS } from "@/lib/render/skins"
import { scoreRepository, type Difficulty, type SubmitResult } from "@/lib/storage"

const DPAD_PX = { sm: 176, md: 200, lg: 248 } as const

/** m:ss */
function clock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

function goalFor(config: GameConfig, game: GameState, score: number) {
  const win = config.winCondition
  if (win.type === "targetScore") return { label: "Goal", value: `${score}/${win.score}` }
  if (win.type === "timeLimit") return { label: "Time", value: clock(win.ms - game.elapsedMs) }
  return undefined
}

/** The solo game screen: HUD, board, start / pause / game-over overlays, keyboard, D-pad and swipe controls. */
export function SoloGame() {
  const { settings } = useSettings()
  // New difficulty (or new custom rules) = new game instance.
  const key = settings.difficulty === "custom" ? `custom:${JSON.stringify(settings.customRules)}` : settings.difficulty
  return <SoloBoard key={key} />
}

function SoloBoard() {
  const router = useRouter()
  const { settings, update } = useSettings()
  const { sound, vibrate } = useFeedback()
  const difficulty: Difficulty = settings.difficulty
  const preset = difficulty === "custom" ? null : difficulty
  const config = useMemo(
    () => (preset ? DIFFICULTY_PRESETS[preset].config : customToConfig(settings.customRules)),
    [preset, settings.customRules],
  )
  // Custom rules aren't comparable with the presets, so they keep no best score.
  const savedBest = useBestScore(preset ?? "normal")
  const best = preset ? savedBest : null
  const [result, setResult] = useState<SubmitResult | null>(null)
  const [outcome, setOutcome] = useState<SoloOutcome>("lost")
  const boardRef = useRef<HTMLDivElement>(null)

  const { game, phase, countdown, start, restart, pause, resume, steer } = useSoloGame(config, {
    bindings: settings.keyBindings,
    onGameOver: (final, recording) => {
      const score = final.snakes[0].score
      const o = soloOutcome(final)
      setOutcome(o)
      sound(o === "lost" ? "die" : "win")
      vibrate(o === "lost" ? [60, 40, 90] : 30)
      // A score of 0 isn't worth saving.
      // The recording and clientId let the server check and store it later (Phase 4E).
      if (preset && score > 0) {
        setResult(
          scoreRepository.submit({
            score,
            difficulty: preset,
            at: Date.now(),
            clientId: crypto.randomUUID(),
            recording,
          }),
        )
      }
    },
  })

  const playAgain = () => {
    setResult(null)
    restart()
  }

  // Focus rule: game keys are ignored while a button or dialog has focus, so put focus back on
  // the board when a game starts or resumes (a closing dialog returns it to the button).
  useEffect(() => {
    if (phase === "countdown" || phase === "running") boardRef.current?.focus({ preventScroll: true })
  }, [phase])

  // Sound: countdown ticks, go, eating, turning.
  const prev = useRef({ food: game.foodEaten, dir: game.snakes[0].dir, phase })
  useEffect(() => {
    if (countdown !== null) sound("tick")
  }, [countdown, sound])
  useEffect(() => {
    const p = prev.current
    if (p.phase === "countdown" && phase === "running") sound("go")
    if (phase === "running") {
      if (game.foodEaten > p.food) sound("eat")
      else if (game.snakes[0].dir !== p.dir) sound("turn")
    }
    prev.current = { food: game.foodEaten, dir: game.snakes[0].dir, phase }
  }, [game, phase, sound])

  const coarse = useCoarsePointer()
  const showTouch = settings.touchControls === "on" || (settings.touchControls === "auto" && coarse)
  const swipe = showTouch && settings.controlScheme === "swipe"
  const dpad = showTouch && settings.controlScheme === "dpad"
  const viewportH = useViewportHeight()
  const maxHeight = Math.max(240, viewportH - (dpad ? 270 + DPAD_PX[settings.dpadSize] : 340))

  const touchSteer = (dir: Direction) => {
    // Buzz only for a turn the game accepted, not for repeats or reversals.
    if (steer(dir)) vibrate(8)
  }

  const score = game.snakes[0].score
  const playing = phase === "running" || phase === "countdown"

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center gap-4 px-4 py-4">
      <HUD
        score={score}
        best={best}
        speed={config.tickMs / game.tickMs}
        extra={goalFor(config, game, score)}
        newBest={best !== null && best > 0 && score > best}
      />

      {/* Focus holder only (not a control): the global :focus-visible ring would outline the whole row. */}
      <div ref={boardRef} tabIndex={-1} className="relative w-full" style={{ outline: "none" }}>
        <GameCanvas
          state={game}
          running={phase === "running"}
          skin={SNAKE_SKINS[settings.skin]}
          background={BOARD_BACKGROUNDS[settings.background]}
          maxHeight={maxHeight}
        />
        {swipe ? <SwipeLayer onDirection={touchSteer} disabled={phase !== "running"} /> : null}
        <Countdown value={countdown} />
        {phase === "ready" ? (
          <div className="absolute inset-0 z-overlay flex items-center justify-center p-2">
            <Card className="flex max-w-full flex-col items-center gap-4 bg-surface-raised/95 text-center">
              <CardTitle className="mb-0">Ready?</CardTitle>
              <DifficultyPicker
                value={difficulty}
                customRules={settings.customRules}
                onChange={(id) => update({ difficulty: id })}
              />
              {difficulty === "custom" ? (
                <Link href="/settings" className="font-body text-base text-accent underline">
                  Edit custom rules
                </Link>
              ) : null}
              <Button size="lg" onClick={start}>
                Start
              </Button>
              <span className="font-body text-base text-fg-muted">
                or press <Kbd>Space</Kbd>
              </span>
            </Card>
          </div>
        ) : null}
      </div>

      <div
        className={cn(
          "flex w-full items-end justify-between gap-4",
          showTouch && settings.handedness === "left" && "flex-row-reverse",
        )}
      >
        <IconButton
          aria-label="Pause"
          variant="secondary"
          icon={<Pause className="size-4" />}
          disabled={!playing}
          onClick={pause}
        />
        {dpad ? (
          <TouchControls onDirection={touchSteer} disabled={phase !== "running"} size={settings.dpadSize} />
        ) : swipe ? (
          <span className="font-body text-base text-fg-muted">Swipe on the board to steer</span>
        ) : (
          <ControlsHint bindings={settings.keyBindings} className="hidden sm:flex" />
        )}
      </div>

      <PauseMenu
        open={phase === "paused"}
        bindings={settings.keyBindings}
        onResume={resume}
        onRestart={playAgain}
        onQuit={() => router.push("/")}
      />
      <GameOverPanel
        open={phase === "over"}
        score={score}
        best={result?.previousBest ?? best}
        result={outcome}
        onRestart={playAgain}
        onQuit={() => router.push("/")}
      />
    </div>
  )
}
