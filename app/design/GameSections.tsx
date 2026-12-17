"use client"

import { useState } from "react"
import { ControlsHint } from "@/components/game/ControlsHint"
import { Countdown } from "@/components/game/Countdown"
import { DifficultyPicker } from "@/components/game/DifficultyPicker"
import { GameCanvas } from "@/components/game/GameCanvas"
import { GameOverPanel } from "@/components/game/GameOverPanel"
import { HUD } from "@/components/game/HUD"
import { PauseMenu } from "@/components/game/PauseMenu"
import { SnakePreview } from "@/components/game/SnakePreview"
import { TouchControls } from "@/components/game/TouchControls"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { SegmentedControl } from "@/components/ui/SegmentedControl"
import { Grid, Stack } from "@/components/ui/Stack"
import { Toggle } from "@/components/ui/Toggle"
import { useCountdown } from "@/hooks/useCountdown"
import type { Cell, DifficultyId, Direction } from "@/lib/engine"
import { ANATOMY_BODY } from "@/lib/render/preview"
import { BACKGROUND_LIST, BOARD_BACKGROUNDS, SKIN_LIST, SNAKE_SKINS } from "@/lib/render/skins"
import { Section, Sub } from "./Section"
import { useDemoGame } from "./useDemoGame"

const ANATOMY_FOOD: Cell[] = [{ x: 12, y: 3 }]

const HEADS: { dir: Direction; body: Cell[] }[] = [
  { dir: "right", body: [{ x: 5, y: 2 }, { x: 4, y: 2 }, { x: 3, y: 2 }] },
  { dir: "left", body: [{ x: 3, y: 2 }, { x: 4, y: 2 }, { x: 5, y: 2 }] },
  { dir: "up", body: [{ x: 4, y: 1 }, { x: 4, y: 2 }, { x: 4, y: 3 }] },
  { dir: "down", body: [{ x: 4, y: 3 }, { x: 4, y: 2 }, { x: 4, y: 1 }] },
]

const SKIN_OPTIONS = SKIN_LIST.map((s) => ({ value: s.id, label: s.name }))
const BG_OPTIONS = BACKGROUND_LIST.map((b) => ({ value: b.id, label: b.name }))

export function GameSections() {
  return (
    <>
      <SnakeDesign />
      <GameComponents />
    </>
  )
}

// ---------------------------------------------------------------------------------------------

function SnakeDesign() {
  const [skinId, setSkinId] = useState<keyof typeof SNAKE_SKINS>("classic")
  const [bgId, setBgId] = useState<keyof typeof BOARD_BACKGROUNDS>("grid")
  const [running, setRunning] = useState(true)
  const { state, restart } = useDemoGame(running)
  const skin = SNAKE_SKINS[skinId]
  const background = BOARD_BACKGROUNDS[bgId]

  return (
    <Section id="snake-design" title="Snake design: head, body, tail, movement">
      <p className="max-w-3xl font-body text-lg text-fg-muted">
        A <b className="text-fg">skin</b> (data) decides colors and parts: head, body pattern, tail, eyes. The{" "}
        <b className="text-fg">theme</b> (tokens) decides shape and movement. Switch themes at the top: the same skin
        is separate blocks that step in Arcade, and a glowing tube that glides in Neon Synthwave.
      </p>

      <Sub title="Skins in the current theme (head, body, tapered tail, eyes)">
        <Grid cols={3}>
          {SKIN_LIST.map((s) => (
            <Card key={s.id} variant="outlined" padding="sm" className="flex flex-col gap-2">
              <SnakePreview skin={s} body={ANATOMY_BODY} dir="right" cols={14} rows={5} food={ANATOMY_FOOD} />
              <span className="font-display text-[10px] uppercase">{s.name}</span>
            </Card>
          ))}
        </Grid>
      </Sub>

      <Sub title="Anatomy">
        <dl className="grid max-w-3xl grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-body text-base">
          <dt><Badge variant="accent">Head</Badge></dt>
          <dd className="text-fg-muted">Own color, drawn last so it is always on top. Two eyes on the front half, turned the way the snake is heading. A dead snake gets crossed-out eyes and fades.</dd>
          <dt><Badge>Body</Badge></dt>
          <dd className="text-fg-muted">One segment per cell. The skin pattern colors it: solid, repeating stripes, or a gradient from neck to tail.</dd>
          <dt><Badge variant="warning">Tail</Badge></dt>
          <dd className="text-fg-muted">The last few segments shrink toward a small tip (<code>taper</code>), and the tip can have its own color.</dd>
          <dt><Badge variant="success">Theme</Badge></dt>
          <dd className="text-fg-muted">Tokens <code>--snake-corner</code>, <code>--snake-gap</code>, <code>--snake-connected</code>, <code>--snake-glide</code>, <code>--snake-glow</code> set the shape, spacing, bridges, movement and glow.</dd>
        </dl>
      </Sub>

      <Sub title="Head and eyes face the direction of travel">
        <Grid cols={4}>
          {HEADS.map((h) => (
            <Card key={h.dir} variant="outlined" padding="sm" className="flex flex-col gap-2">
              <SnakePreview skin={SNAKE_SKINS.classic} body={h.body} dir={h.dir} cols={9} rows={5} maxWidth={200} />
              <span className="font-mono text-base text-fg-muted">{h.dir}</span>
            </Card>
          ))}
        </Grid>
      </Sub>

      <Sub title="Movement: step vs glide (same game, same moment)">
        <Stack direction="row" align="center" wrap gap={4}>
          <SegmentedControl
            aria-label="Skin"
            options={SKIN_OPTIONS}
            value={skinId}
            onValueChange={(v) => setSkinId(v as keyof typeof SNAKE_SKINS)}
          />
          <SegmentedControl
            aria-label="Board background"
            options={BG_OPTIONS}
            value={bgId}
            onValueChange={(v) => setBgId(v as keyof typeof BOARD_BACKGROUNDS)}
          />
          <Toggle label="Running" checked={running} onCheckedChange={setRunning} />
          <Button size="sm" variant="secondary" onClick={restart}>Restart</Button>
        </Stack>
        {state ? (
          <Grid cols={2}>
            <Stack gap={2}>
              <GameCanvas state={state} running={running} skin={skin} background={background} motion="step" aria-label="Step movement demo" />
              <span className="font-mono text-lg text-fg-muted">Step: one cell per tick (Arcade default)</span>
            </Stack>
            <Stack gap={2}>
              <GameCanvas state={state} running={running} skin={skin} background={background} motion="glide" aria-label="Glide movement demo" />
              <span className="font-mono text-lg text-fg-muted">Glide: slides between ticks (Neon default)</span>
            </Stack>
          </Grid>
        ) : (
          <div className="h-48" />
        )}
        <p className="font-body text-base text-fg-muted">
          Reduced motion forces step. Both boards use the theme&apos;s corner, gap, bridge and glow tokens.
        </p>
      </Sub>
    </Section>
  )
}

// ---------------------------------------------------------------------------------------------

function GameComponents() {
  const [difficulty, setDifficulty] = useState<DifficultyId>("normal")
  const [lastDir, setLastDir] = useState<Direction | null>(null)
  const [pauseOpen, setPauseOpen] = useState(false)
  const [overOpen, setOverOpen] = useState(false)
  const countdown = useCountdown()

  return (
    <Section id="game-components" title="Game components (solo)">
      <Sub title="HUD">
        <Stack gap={4}>
          <Card variant="outlined"><HUD score={12} best={30} speed={1.4} /></Card>
          <Card variant="outlined"><HUD score={31} best={30} newBest /></Card>
        </Stack>
      </Sub>

      <Grid cols={2}>
        <Sub title="DifficultyPicker">
          <DifficultyPicker value={difficulty} onChange={setDifficulty} />
        </Sub>
        <Sub title="ControlsHint">
          <ControlsHint />
        </Sub>
      </Grid>

      <Grid cols={2}>
        <Sub title="Countdown (3-2-1 over the board)">
          <div className="relative flex h-40 items-end justify-center border-2 border-border bg-board-bg pb-3">
            <Countdown value={countdown.value} />
            <Button size="sm" onClick={countdown.start} disabled={countdown.counting}>
              Start countdown
            </Button>
          </div>
        </Sub>
        <Sub title="TouchControls (D-pad, fires on pointerdown, slide between arrows)">
          <Stack direction="row" align="center" gap={4}>
            <TouchControls onDirection={setLastDir} />
            <span className="font-mono text-lg text-fg-muted">
              Last: {lastDir ?? "none"}
            </span>
          </Stack>
        </Sub>
      </Grid>

      <Sub title="PauseMenu and GameOverPanel">
        <Stack direction="row" wrap gap={3}>
          <Button variant="secondary" onClick={() => setPauseOpen(true)}>Open pause menu</Button>
          <Button variant="secondary" onClick={() => setOverOpen(true)}>Open game over</Button>
        </Stack>
        <PauseMenu
          open={pauseOpen}
          onResume={() => setPauseOpen(false)}
          onRestart={() => setPauseOpen(false)}
          onQuit={() => setPauseOpen(false)}
        />
        <GameOverPanel
          open={overOpen}
          score={31}
          best={30}
          onRestart={() => setOverOpen(false)}
          onQuit={() => setOverOpen(false)}
        />
      </Sub>
    </Section>
  )
}
