// Draws one frame of the game on a canvas. Reads engine state (cells) and turns it into pixels.
// Knows nothing about rules and nothing about React.
//
// SNAKE DESIGN, in short (details in docs/PLAN.md, "Snake design"):
//  - HEAD:  its own color, drawn last (on top). Two eyes on the front half, turned toward the
//           direction of travel. Dead snakes get crossed-out eyes.
//  - BODY:  one square per cell, colored by the skin pattern (solid / repeat / gradient).
//  - TAIL:  the last few segments shrink toward the tip (skin.taper); the tip can have its own color.
//  - LOOK:  corner rounding, gaps, bridges and glow come from the THEME tokens, not the skin.
//  - MOVE:  glide themes slide every segment between its old and new cell using `t` (0-1 into the
//           tick); step themes (and reduced motion) jump one cell per tick.

import type { Cell, GameState, SnakeState } from '../engine'
import { ColorResolver, type SnakeLook } from './environment'
import { eyeLayout, gradientStep, isLinked, segmentScale, snakePlacements, type Point } from './geometry'
import type { BoardBackground, SnakeSkin } from './skins'

export interface DrawParams {
    ctx: CanvasRenderingContext2D
    /** Cell size in CSS px (whole number). */
    cell: number
    state: GameState
    /** The state one tick ago, used for gliding. */
    prev?: GameState
    /** Progress into the current tick, 0-1. */
    t: number
    skin: SnakeSkin
    /** Skin per snake id; falls back to `skin`. Lets each player look different later. */
    skinFor?: (snakeId: string) => SnakeSkin
    background: BoardBackground
    look: SnakeLook
    colors: ColorResolver
    /** Milliseconds, for the food pulse. Pass null to keep food still. */
    pulseMs: number | null
}

export function drawFrame(p: DrawParams): void {
    const { ctx, cell, state } = p
    const w = state.config.cols * cell
    const h = state.config.rows * cell
    ctx.clearRect(0, 0, w, h)
    ctx.shadowBlur = 0
    ctx.globalAlpha = 1

    drawBackground(p, w, h)
    p.state.food.forEach((f) => drawFood(p, f))

    const glideT = p.look.glide ? p.t : 1
    state.snakes.forEach((snake, index) => {
        const prev = p.prev?.snakes.find((s) => s.id === snake.id)
        drawSnake(p, snake, prev, glideT, index)
    })
    ctx.shadowBlur = 0
    ctx.globalAlpha = 1
}

// ---------- background ----------

function drawBackground(p: DrawParams, w: number, h: number) {
    const { ctx, cell, background: bg, colors } = p
    const { cols, rows } = p.state.config
    ctx.fillStyle = colors.resolve(bg.base)
    ctx.fillRect(0, 0, w, h)

    if (bg.type === 'checker' && bg.alt) {
        ctx.fillStyle = colors.resolve(bg.alt)
        for (let y = 0; y < rows; y++) {
            for (let x = (y % 2); x < cols; x += 2) ctx.fillRect(x * cell, y * cell, cell, cell)
        }
    }

    if (bg.type === 'rows' && bg.alt) {
        ctx.fillStyle = colors.resolve(bg.alt)
        for (let y = 1; y < rows; y += 2) ctx.fillRect(0, y * cell, w, cell)
    }

    if (bg.type === 'dots' && bg.line && cell >= 6) {
        ctx.fillStyle = colors.resolve(bg.line)
        const r = Math.max(1, cell * 0.09)
        ctx.beginPath()
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                ctx.moveTo((x + 0.5) * cell + r, (y + 0.5) * cell)
                ctx.arc((x + 0.5) * cell, (y + 0.5) * cell, r, 0, Math.PI * 2)
            }
        }
        ctx.fill()
    }

    if (bg.type === 'grid' && bg.line && cell >= 6) {
        ctx.strokeStyle = colors.resolve(bg.line)
        ctx.lineWidth = 1
        ctx.beginPath()
        for (let x = 1; x < cols; x++) {
            ctx.moveTo(x * cell + 0.5, 0)
            ctx.lineTo(x * cell + 0.5, h)
        }
        for (let y = 1; y < rows; y++) {
            ctx.moveTo(0, y * cell + 0.5)
            ctx.lineTo(w, y * cell + 0.5)
        }
        ctx.stroke()
    }
}

// ---------- food ----------

function drawFood(p: DrawParams, f: Cell) {
    const { ctx, cell, look, colors } = p
    const pulse = p.pulseMs === null ? 1 : 1 + 0.08 * Math.sin(p.pulseMs / 180)
    const size = cell * 0.62 * pulse
    const cx = (f.x + 0.5) * cell
    const cy = (f.y + 0.5) * cell
    const color = colors.resolve('var(--food)')

    setGlow(ctx, look, cell, color)
    ctx.fillStyle = color
    if (look.corner >= 0.3) {
        ctx.beginPath()
        ctx.arc(cx, cy, size / 2, 0, Math.PI * 2)
        ctx.fill()
    } else {
        // Pixel look: a square with a bright pixel in the corner, like an old arcade fruit.
        ctx.fillRect(cx - size / 2, cy - size / 2, size, size)
        ctx.shadowBlur = 0
        ctx.fillStyle = colors.resolve('color-mix(in oklab, var(--food) 55%, white)')
        const px = Math.max(1, Math.round(size / 4))
        ctx.fillRect(cx - size / 2 + px, cy - size / 2 + px, px, px)
    }
    ctx.shadowBlur = 0
}

// ---------- snake ----------

function drawSnake(p: DrawParams, snake: SnakeState, prev: SnakeState | undefined, t: number, index: number) {
    const { ctx, cell, look, colors } = p
    const skin = p.skinFor?.(snake.id) ?? p.skin
    const base = `var(--player-${(index % 4) + 1})`
    const fill = (expr: string) => colors.resolve(expr.replaceAll('{base}', base))

    const places = snakePlacements(snake, prev, t)
    const length = places.length
    const inset = look.gap * cell
    const full = cell - inset * 2

    ctx.globalAlpha = snake.alive ? 1 : 0.55

    // Tail first, head last, so the head always sits on top.
    for (let i = length - 1; i >= 0; i--) {
        const here = places[i]
        const size = full * segmentScale(i, length, skin.taper)
        const color = segmentColor(skin, i, length, fill)

        // Bridge to the next segment toward the tail (drawn first so this segment covers its end).
        if (look.connected && i < length - 1 && isLinked(here, places[i + 1])) {
            const next = places[i + 1]
            const nextSize = full * segmentScale(i + 1, length, skin.taper)
            drawBridge(ctx, cell, here, next, Math.min(size, nextSize), color, look)
        }
        setGlow(ctx, look, cell, color)
        ctx.fillStyle = color
        fillSegment(ctx, cell, here, size, look.corner)
    }
    ctx.shadowBlur = 0

    if (skin.eyes) drawEyes(p, snake, places[0], full, skin.eyes, fill)
}

function segmentColor(skin: SnakeSkin, i: number, length: number, fill: (expr: string) => string): string {
    if (i === 0) return fill(skin.head)
    if (i === length - 1 && skin.tail && length > 2) return fill(skin.tail)
    const body = skin.body
    switch (body.mode) {
        case 'solid':
            return fill(body.colors[0])
        case 'repeat':
            return fill(body.colors[(i - 1) % body.colors.length])
        case 'gradient': {
            const k = gradientStep(i, length)
            const [a, b] = body.colors
            return fill(`color-mix(in oklab, ${a} ${Math.round((1 - k) * 100)}%, ${b})`)
        }
    }
}

function fillSegment(ctx: CanvasRenderingContext2D, cell: number, at: Point, size: number, corner: number) {
    const x = (at.x + 0.5) * cell - size / 2
    const y = (at.y + 0.5) * cell - size / 2
    const r = Math.min(size / 2, corner * size)
    if (r <= 0.5) {
        ctx.fillRect(x, y, size, size)
        return
    }
    ctx.beginPath()
    ctx.roundRect(x, y, size, size, r)
    ctx.fill()
}

function drawBridge(
    ctx: CanvasRenderingContext2D,
    cell: number,
    a: Point,
    b: Point,
    thickness: number,
    color: string,
    look: SnakeLook,
) {
    const ax = (a.x + 0.5) * cell
    const ay = (a.y + 0.5) * cell
    const bx = (b.x + 0.5) * cell
    const by = (b.y + 0.5) * cell
    setGlow(ctx, look, cell, color)
    ctx.fillStyle = color
    ctx.fillRect(Math.min(ax, bx) - thickness / 2, Math.min(ay, by) - thickness / 2, Math.abs(ax - bx) + thickness, Math.abs(ay - by) + thickness)
}

function drawEyes(
    p: DrawParams,
    snake: SnakeState,
    head: Point,
    headSize: number,
    eyes: NonNullable<SnakeSkin['eyes']>,
    fill: (expr: string) => string,
) {
    const { ctx, cell, look } = p
    if (cell < 7) return // too small to read
    const layout = eyeLayout(snake.dir)
    const cx = (head.x + 0.5) * cell
    const cy = (head.y + 0.5) * cell
    const eyeR = Math.max(1.5, Math.min(cell * 0.13, headSize * 0.18))
    const square = look.corner < 0.2
    const white = fill(eyes.white)
    const pupil = fill(eyes.pupil)

    for (const e of layout.eyes) {
        const ex = cx + e.x * cell
        const ey = cy + e.y * cell
        if (!snake.alive) {
            // Crossed-out eyes
            ctx.strokeStyle = pupil
            ctx.lineWidth = Math.max(1, cell * 0.06)
            ctx.beginPath()
            ctx.moveTo(ex - eyeR * 0.8, ey - eyeR * 0.8)
            ctx.lineTo(ex + eyeR * 0.8, ey + eyeR * 0.8)
            ctx.moveTo(ex + eyeR * 0.8, ey - eyeR * 0.8)
            ctx.lineTo(ex - eyeR * 0.8, ey + eyeR * 0.8)
            ctx.stroke()
            continue
        }
        ctx.fillStyle = white
        if (square) ctx.fillRect(ex - eyeR, ey - eyeR, eyeR * 2, eyeR * 2)
        else {
            ctx.beginPath()
            ctx.arc(ex, ey, eyeR, 0, Math.PI * 2)
            ctx.fill()
        }
        if (cell >= 10) {
            const pr = eyeR * 0.5
            const px = ex + layout.pupilShift.x * cell
            const py = ey + layout.pupilShift.y * cell
            ctx.fillStyle = pupil
            if (square) ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2)
            else {
                ctx.beginPath()
                ctx.arc(px, py, pr, 0, Math.PI * 2)
                ctx.fill()
            }
        }
    }
}

function setGlow(ctx: CanvasRenderingContext2D, look: SnakeLook, cell: number, color: string) {
    if (look.glow <= 0) {
        ctx.shadowBlur = 0
        return
    }
    ctx.shadowColor = color
    ctx.shadowBlur = look.glow * (cell / 16)
}
