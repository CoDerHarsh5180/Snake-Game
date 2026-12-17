import { DEFAULT_CONFIG } from '../config'
import type { Cell, Direction, GameConfig, GameState, SnakeState } from '../types'

export function config(overrides: Partial<GameConfig> = {}): GameConfig {
    return { ...DEFAULT_CONFIG, cols: 10, rows: 10, ...overrides }
}

export function snake(id: string, body: Cell[], dir: Direction, extra: Partial<SnakeState> = {}): SnakeState {
    return { id, body, dir, pendingGrowth: 0, alive: true, score: 0, ...extra }
}

/** A hand-built state, so each test controls exactly where snakes and food are. */
export function state(cfg: GameConfig, snakes: SnakeState[], food: Cell[] = []): GameState {
    return {
        config: cfg,
        status: 'running',
        tick: 0,
        elapsedMs: 0,
        tickMs: cfg.tickMs,
        rng: 1,
        snakes,
        food,
        foodEaten: 0,
        winners: [],
    }
}
