import { createGame, playerId } from './create'
import { step } from './step'
import type { GameConfig, GameRecording, GameState } from './types'

/**
 * Plays a recorded solo game again, with no rendering, and returns the final state.
 * The engine is deterministic, so this gives the same score as the original game.
 * `maxTicks` stops a game that would never end (the server uses it as a cap).
 */
export function replay(config: GameConfig, { seed, inputs }: GameRecording, maxTicks = 100_000): GameState {
    const me = playerId(0)
    let state = createGame(config, seed)
    let next = 0
    while (state.status === 'running' && state.tick < maxTicks) {
        const turn = inputs[next]?.tick === state.tick ? inputs[next++].dir : undefined
        state = step(state, { [me]: turn })
    }
    return state
}
