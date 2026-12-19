import type { GameConfig, SnakeState } from '../types'
import { inBounds, sameCell } from './cells'

/**
 * Finds which snakes die this tick, using everyone's position AFTER moving.
 * All deaths happen at the same time, so the order of snakes never matters.
 */
export function findDeaths(snakes: SnakeState[], config: GameConfig): Set<string> {
    const dead = new Set<string>()
    const alive = snakes.filter(s => s.alive)

    for (const s of alive) {
        const head = s.body[0]

        // Walls (with wrap-around the head is always back on the board)
        if (!inBounds(head, config)) {
            dead.add(s.id)
            continue
        }

        // Own body
        if (s.body.slice(1).some(c => sameCell(c, head))) {
            dead.add(s.id)
            continue
        }

        if (config.snakeCollision === 'off') continue

        for (const other of alive) {
            if (other.id === s.id) continue

            if (sameCell(head, other.body[0])) {
                // Head-on
                const loses =
                    config.headOnRule === 'bothDie' || s.body.length <= other.body.length
                if (loses) dead.add(s.id)
            } else if (
                config.snakeCollision === 'on' &&
                other.body.slice(1).some(c => sameCell(c, head))
            ) {
                dead.add(s.id)
            }
        }
    }
    return dead
}
