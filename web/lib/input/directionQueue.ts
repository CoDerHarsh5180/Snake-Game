import { isTurn, type Direction } from '../engine'

/**
 * Turns pressed between two ticks. Queuing means fast presses (e.g. Up then Left)
 * aren't lost: one turn is used per tick. Every input source (keyboard, D-pad,
 * swipe) feeds the same queue, so the rules live in one place.
 */
export class DirectionQueue {
    private turns: Direction[] = []

    constructor(private readonly max = 2) {}

    /**
     * Adds a turn if it is a real 90° turn from the last queued direction
     * (or the snake's current one). Returns whether it was added.
     */
    push(next: Direction, current: Direction): boolean {
        const last = this.turns.length ? this.turns[this.turns.length - 1] : current
        if (!isTurn(last, next) || this.turns.length >= this.max) return false
        this.turns.push(next)
        return true
    }

    /** The turn to use this tick, if any. */
    shift(): Direction | undefined {
        return this.turns.shift()
    }

    clear(): void {
        this.turns = []
    }

    get size(): number {
        return this.turns.length
    }
}
