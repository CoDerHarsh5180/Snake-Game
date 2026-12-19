import { validateConfig } from './config'
import { refillFood } from './rules/food'
import { createSnake } from './rules/spawn'
import type { GameConfig, GameState } from './types'

/** Snake ids are 'p1', 'p2', ... in spawn order. */
export const playerId = (index: number): string => `p${index + 1}`

/**
 * Sets up a new game. Pass the seed in (use newSeed() on the client or server);
 * the same config and seed always give the same starting board.
 */
export function createGame(config: GameConfig, seed: number): GameState {
    const errors = validateConfig(config)
    if (errors.length > 0) throw new Error(`Invalid GameConfig: ${errors.join('; ')}`)

    const snakes = Array.from({ length: config.players }, (_, i) => createSnake(playerId(i), i, config))

    return refillFood({
        config,
        status: 'running',
        tick: 0,
        elapsedMs: 0,
        tickMs: config.tickMs,
        rng: seed | 0,
        snakes,
        food: [],
        foodEaten: 0,
        winners: [],
    })
}
