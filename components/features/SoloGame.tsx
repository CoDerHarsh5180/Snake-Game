"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Pause } from "lucide-react"
import { ControlsHint } from "@/components/game/ControlsHint"
import { Countdown } from "@/components/game/Countdown"
import { DifficultyPicker } from "@/components/game/DifficultyPicker"
import { GameCanvas } from "@/components/game/GameCanvas"
import { GameOverPanel } from "@/components/game/GameOverPanel"
import { HUD } from "@/components/game/HUD"
import { PauseMenu } from "@/components/game/PauseMenu"
import { TouchControls } from "@/components/game/TouchControls"
import { Button } from "@/components/ui/Button"
import { Card, CardTitle } from "@/components/ui/Card"
import { IconButton } from "@/components/ui/IconButton"
import { Kbd } from "@/components/ui/Kbd"
import { useBestScore, useCoarsePointer, useSettings } from "@/hooks/useSettings"
import { useSoloGame } from "@/hooks/useSoloGame"
import { useViewportHeight } from "@/hooks/useViewportHeight"
import { DIFFICULTY_PRESETS, type DifficultyId } from "@/lib/engine"
import { BOARD_BACKGROUNDS, SNAKE_SKINS } from "@/lib/render/skins"
import { scoreRepository, type SubmitResult } from "@/lib/storage"

/** The solo game screen: HUD, board, start / pause / game-over overlays, keyboard and touch controls. */
export function SoloGame() {
  const { settings } = useSettings()
  // New difficulty = new game instance (the rules come from the preset).
  return <SoloBoard key={settings.difficulty} />
}

function SoloBoard() {
  const router = useRouter()
  const { settings, update } = useSettings()
  const difficulty = settings.difficulty
  const config = DIFFICULTY_PRESETS[difficulty].config
  const best = useBestScore(difficulty)
  const [result, setResult] = useState<SubmitResult | null>(null)
  const boardRef = useRef<HTMLDivElement>(null)

  const { game, phase, countdown, start, restart, pause, resume, steer } = useSoloGame(config, {
    // A score of 0 isn't worth saving.
    onGameOver: (final) => {
      const score = final.snakes[0].score
      if (score > 0) setResult(scoreRepository.submit({ score, difficulty, at: Date.now() }))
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

  const coarse = useCoarsePointer()
  const showTouch = settings.touchControls === "on" || (settings.touchControls === "auto" && coarse)
  const viewportH = useViewportHeight()
  const maxHeight = Math.max(240, viewportH - (showTouch ? 470 : 340))

  const score = game.snakes[0].score
  const playing = phase === "running" || phase === "countdown"

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center gap-4 px-4 py-4">
      <HUD
        score={score}
        best={best}
        speed={config.tickMs / game.tickMs}
        newBest={best > 0 && score > best}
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
        <Countdown value={countdown} />
        {phase === "ready" ? (
          <div className="absolute inset-0 z-overlay flex items-center justify-center p-2">
            <Card className="flex max-w-full flex-col items-center gap-4 bg-surface-raised/95 text-center">
              <CardTitle className="mb-0">Ready?</CardTitle>
              <DifficultyPicker
                value={difficulty}
                onChange={(id: DifficultyId) => update({ difficulty: id })}
              />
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

      <div className="flex w-full items-center justify-between gap-4">
        <IconButton
          aria-label="Pause"
          variant="secondary"
          icon={<Pause className="size-4" />}
          disabled={!playing}
          onClick={pause}
        />
        {showTouch ? null : <ControlsHint className="hidden sm:flex" />}
      </div>

      {showTouch ? <TouchControls onDirection={steer} disabled={phase !== "running"} /> : null}

      <PauseMenu open={phase === "paused"} onResume={resume} onRestart={playAgain} onQuit={() => router.push("/")} />
      <GameOverPanel
        open={phase === "over"}
        score={score}
        best={result?.previousBest ?? best}
        onRestart={playAgain}
        onQuit={() => router.push("/")}
      />
    </div>
  )
}
