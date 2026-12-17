import type { SpeedUp } from '../types'

/** Returns the tick length after this step, applying the speed-up rule. */
export function nextTickMs(
    tickMs: number,
    speedUp: SpeedUp,
    foodBefore: number,
    foodAfter: number,
    tick: number,
): number {
    let steps = 0
    if (speedUp.mode === 'perFood') {
        steps = Math.floor(foodAfter / speedUp.every) - Math.floor(foodBefore / speedUp.every)
    } else if (speedUp.mode === 'overTime') {
        steps = tick % speedUp.every === 0 ? 1 : 0
    }
    if (steps === 0) return tickMs
    return Math.max(speedUp.minTickMs, tickMs - steps * speedUp.stepMs)
}
