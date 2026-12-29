import type { GameState } from './types'

export type SoloOutcome = 'won' | 'timeUp' | 'lost'

/**
 * How a finished solo game ended, for the game-over panel: reached the target score, ran out
 * the time limit alive, or died.
 */
export function soloOutcome(state: GameState, snakeId = 'p1'): SoloOutcome {
    if (!state.winners.includes(snakeId)) return 'lost'
    return state.config.winCondition.type === 'timeLimit' ? 'timeUp' : 'won'
}

/**
 * The final place of every snake (1 = best), in snake order. Equal results share a place.
 * Winners come first. The others are ordered by how long they lived when the last snake alive
 * wins, and by score otherwise. `diedAt` gives a growing number (e.g. the tick) per dead snake id.
 */
export function rankSnakes(state: GameState, diedAt: Record<string, number>): number[] {
    const survival = state.config.winCondition.type === 'lastAlive'
    const keys = state.snakes.map(s => ({
        won: state.winners.includes(s.id) ? 1 : 0,
        value: survival ? (diedAt[s.id] ?? Infinity) : s.score,
    }))
    return keys.map(me => 1 + keys.filter(k => k.won > me.won || (k.won === me.won && k.value > me.value)).length)
}
