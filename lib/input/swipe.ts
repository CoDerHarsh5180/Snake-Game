import type { Direction } from '../engine'

/** Minimum finger travel, in px, before a swipe counts. */
export const SWIPE_THRESHOLD = 24

/** The direction of a drag, or null if it is shorter than the threshold. The longer axis wins. */
export function swipeDirection(dx: number, dy: number, threshold = SWIPE_THRESHOLD): Direction | null {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return null
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'
}
