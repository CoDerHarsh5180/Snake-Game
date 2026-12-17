"use client"

import { useMemo } from "react"
import type { Cell, Direction } from "@/lib/engine"
import { previewState } from "@/lib/render/preview"
import type { BoardBackground, SnakeSkin } from "@/lib/render/skins"
import { GameCanvas } from "./GameCanvas"

/** A still picture of a snake, for style guides and the skin picker. */
export function SnakePreview({
  skin,
  background,
  body,
  dir,
  cols,
  rows,
  food,
  maxWidth = 280,
  label,
}: {
  skin: SnakeSkin
  background?: BoardBackground
  /** Head first, in cells. */
  body: Cell[]
  dir: Direction
  cols: number
  rows: number
  food?: Cell[]
  maxWidth?: number
  label?: string
}) {
  const state = useMemo(() => previewState({ cols, rows, body, dir, food }), [cols, rows, body, dir, food])
  return (
    <div className="w-full" style={{ maxWidth }}>
      <GameCanvas state={state} running={false} skin={skin} background={background} aria-label={label ?? `${skin.name} snake preview`} />
    </div>
  )
}
