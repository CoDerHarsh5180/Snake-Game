// Pure drawing maths for the snake: no canvas, no DOM. Tested in __tests__/geometry.test.ts.
// All positions are in CELLS (floats while a move is in progress); the draw code turns them
// into pixels.

import type { Direction, SnakeState } from '../engine'
import { DIRECTION_VECTORS } from '../engine'

export interface Point {
    x: number
    y: number
}

/** Whole-pixel cell size that fits the board in the given box (crisp lines, no blur). */
export function fitCell(availW: number, availH: number, cols: number, rows: number): number {
    if (!(availW > 0) || !(availH > 0)) return 0
    return Math.max(1, Math.floor(Math.min(availW / cols, availH / rows)))
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * Where each segment is drawn (cell units, top-left of the cell), head first.
 *
 * The engine moves a snake one whole cell per tick. With `t` between 0 and 1 (how far we are
 * into the current tick) every segment slides from where it was to where it is now: the head
 * moves forward, the tail follows, and the body keeps its shape. This is "glide".
 * With `t = 1` (or no previous state) segments sit exactly on their cells: this is "step".
 *
 * A segment that jumped more than one cell (wrap-around) snaps instead of sliding across the board.
 * A segment with no previous position (the new tail after growth) stays where it is.
 */
export function snakePlacements(curr: SnakeState, prev: SnakeState | undefined, t: number): Point[] {
    const k = prev && curr.alive ? Math.min(1, Math.max(0, t)) : 1
    return curr.body.map((c, i) => {
        const p = prev?.body[i]
        if (!p || k >= 1) return { x: c.x, y: c.y }
        if (Math.abs(c.x - p.x) > 1 || Math.abs(c.y - p.y) > 1) return { x: c.x, y: c.y }
        return { x: lerp(p.x, c.x, k), y: lerp(p.y, c.y, k) }
    })
}

/**
 * Size of a segment as a fraction of the segment's full size. Only the last `taper` segments
 * shrink, from full size down to a small point at the very tip.
 */
export function segmentScale(index: number, length: number, taper: number): number {
    if (taper <= 0 || length < 3) return 1
    const fromTail = length - 1 - index // 0 = tip
    if (fromTail >= taper) return 1
    const MIN = 0.45
    return MIN + (1 - MIN) * (fromTail / taper)
}

export interface EyeLayout {
    /** Offsets from the head's center, in cells. */
    eyes: [Point, Point]
    /** How far the pupil sits toward the front of the eye, in cells. */
    pupilShift: Point
}

/** Eyes sit on the front half of the head, one on each side of the direction of travel. */
export function eyeLayout(dir: Direction): EyeLayout {
    const f = DIRECTION_VECTORS[dir]
    const side = { x: -f.y, y: f.x }
    const FORWARD = 0.14
    const SIDE = 0.24
    return {
        eyes: [
            { x: f.x * FORWARD + side.x * SIDE, y: f.y * FORWARD + side.y * SIDE },
            { x: f.x * FORWARD - side.x * SIDE, y: f.y * FORWARD - side.y * SIDE },
        ],
        pupilShift: { x: f.x * 0.05, y: f.y * 0.05 },
    }
}

/** Blend amount (0-1) for segment `index` of a gradient body; quantised so colors can be cached. */
export function gradientStep(index: number, length: number, steps = 12): number {
    if (length <= 2) return 0
    const k = Math.min(1, Math.max(0, (index - 1) / (length - 2)))
    return Math.round(k * steps) / steps
}

/** True when two placed segments touch or overlap closely enough to be joined by a bridge. */
export function isLinked(a: Point, b: Point): boolean {
    return Math.abs(a.x - b.x) <= 1.5 && Math.abs(a.y - b.y) <= 1.5
}
