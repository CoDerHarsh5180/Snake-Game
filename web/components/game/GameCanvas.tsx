"use client"

import { useEffect, useEffectEvent, useRef, useState } from "react"
import type { GameState } from "@/lib/engine"
import { drawFrame } from "@/lib/render/draw"
import { RenderEnvironment } from "@/lib/render/environment"
import { fitCell } from "@/lib/render/geometry"
import { DEFAULT_BACKGROUND, DEFAULT_SKIN, type BoardBackground, type SnakeSkin } from "@/lib/render/skins"
import { cn } from "@/components/ui/cn"

export type MotionMode = "auto" | "step" | "glide"

export type GameCanvasProps = {
  state: GameState
  /** False while paused or counting down: movement and the food pulse freeze. */
  running?: boolean
  skin?: SnakeSkin
  /** A skin per snake id, when snakes look different. Keep the function stable (useCallback). */
  skinFor?: (snakeId: string) => SnakeSkin
  background?: BoardBackground
  /** auto = follow the theme (`--snake-glide`). Reduced motion always forces step. */
  motion?: MotionMode
  /** Cap the board height in px (the board still keeps its shape). */
  maxHeight?: number
  className?: string
  "aria-label"?: string
}

/**
 * Draws a game board on a <canvas>. The cell size is worked out from the width available, in
 * whole pixels. Colors, corner shape and glow come from the active theme's tokens; movement
 * glides or steps depending on the theme (or the `motion` prop).
 */
export function GameCanvas({
  state,
  running = true,
  skin = DEFAULT_SKIN,
  skinFor,
  background = DEFAULT_BACKGROUND,
  motion = "auto",
  maxHeight,
  className,
  "aria-label": ariaLabel = "Game board",
}: GameCanvasProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [cell, setCell] = useState(0)
  const { cols, rows } = state.config

  // Frame clock. Changed only inside effects / animation frames, never during render.
  const clock = useRef<{
    prev?: GameState
    last?: GameState
    progressMs: number
    lastNow: number
    dirty: boolean
  }>({ progressMs: 0, lastNow: 0, dirty: true })
  const envRef = useRef<RenderEnvironment | null>(null)

  // Measure the available width (and the height cap) and pick a whole-pixel cell size.
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const measure = () => {
      const w = el.clientWidth
      const h = maxHeight ?? Number.POSITIVE_INFINITY
      setCell(fitCell(w, h, cols, rows))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [cols, rows, maxHeight])

  // New state from the game loop: remember the one before it, restart the tick clock.
  useEffect(() => {
    const c = clock.current
    const consecutive = c.last && state.tick === c.last.tick + 1
    c.prev = consecutive ? c.last : undefined
    c.last = state
    c.progressMs = 0
    c.dirty = true
  }, [state])

  // Anything that changes the picture without a new game state.
  useEffect(() => {
    clock.current.dirty = true
  }, [skin, skinFor, background, cell, motion, running])

  // Theme / reduced-motion changes
  useEffect(() => {
    const env = new RenderEnvironment()
    envRef.current = env
    const unsubscribe = env.subscribe(() => {
      clock.current.dirty = true
    })
    clock.current.dirty = true
    return () => {
      unsubscribe()
      env.dispose()
      envRef.current = null
    }
  }, [])

  const frame = useEffectEvent((now: number) => {
    const canvas = canvasRef.current
    const env = envRef.current
    const c = clock.current
    const dt = c.lastNow ? Math.min(now - c.lastNow, 100) : 0
    c.lastNow = now
    if (!canvas || !env || cell <= 0) return

    const still = env.reducedMotion
    const glide = motion === "glide" ? !still : motion === "step" ? false : env.look.glide && !still
    const animating = running && state.status !== "over"
    if (animating) c.progressMs += dt

    // Food pulse needs a redraw every frame; everything else only when something changed.
    const pulse = animating && !still
    if (!pulse && !(animating && glide) && !c.dirty) return
    c.dirty = false

    const dpr = Math.min(window.devicePixelRatio || 1, 3)
    const cssW = cols * cell
    const cssH = rows * cell
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr)
      canvas.height = Math.round(cssH * dpr)
    }
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    drawFrame({
      ctx,
      cell,
      state,
      prev: c.prev,
      t: state.status === "over" ? 1 : Math.min(1, c.progressMs / state.tickMs),
      skin,
      skinFor,
      background,
      look: { ...env.look, glide },
      colors: env.colors,
      pulseMs: pulse ? now : null,
    })
  })

  useEffect(() => {
    let id = requestAnimationFrame(function loop(now) {
      frame(now)
      id = requestAnimationFrame(loop)
    })
    return () => cancelAnimationFrame(id)
  }, [])

  return (
    <div ref={wrapRef} className={cn("flex w-full justify-center", className)}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={ariaLabel}
        tabIndex={-1}
        // A ring (not a border) so the frame never changes the canvas size.
        className="block touch-none select-none outline-none ring-2 ring-border-strong shadow-glow"
        style={{ width: cell * cols || undefined, height: cell * rows || undefined, imageRendering: "pixelated", outline: "none" }}
      />
    </div>
  )
}
