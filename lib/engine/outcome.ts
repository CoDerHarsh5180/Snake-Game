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
