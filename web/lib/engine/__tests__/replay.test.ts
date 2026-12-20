import { describe, expect, it } from 'vitest'
import { createGame } from '../create'
import { DIFFICULTY_PRESETS } from '../presets'
import { replay } from '../replay'
import { nextRandom } from '../rng'
import { step } from '../step'
import type { Direction, GameConfig, GameRecording, GameState } from '../types'

const DIRS: Direction[] = ['up', 'down', 'left', 'right']
const MAX_TICKS = 5000

/**
 * Plays a game the way useSoloGame does (at most one turn per tick, sometimes none) and
 * records it the same way. The "player" is a seeded random bot, so the test is repeatable.
 */
function playAndRecord(config: GameConfig, seed: number, botSeed: number): { final: GameState; recording: GameRecording } {
    const recording: GameRecording = { seed, inputs: [] }
    let state = createGame(config, seed)
    let bot = botSeed
    while (state.status === 'running' && state.tick < MAX_TICKS) {
        let roll: number
        ;[roll, bot] = nextRandom(bot)
        const turn = roll < 0.3 ? DIRS[Math.floor(roll * 13) % 4] : undefined
        if (turn) recording.inputs.push({ tick: state.tick, dir: turn })
        state = step(state, { p1: turn })
    }
    return { final: state, recording }
}

describe('replay', () => {
    it('gives the same final state as the recorded game, for every preset', () => {
        for (const preset of Object.values(DIFFICULTY_PRESETS)) {
            for (const [seed, botSeed] of [[1, 2], [42, 7], [123456, 99]]) {
                const { final, recording } = playAndRecord(preset.config, seed, botSeed)
                // Same cap as playAndRecord: a wrap-walls bot can live forever.
                expect(replay(preset.config, recording, MAX_TICKS)).toEqual(final)
            }
        }
    })

    it('a changed input changes the game (the recording really matters)', () => {
        const config = DIFFICULTY_PRESETS.normal.config
        const { final, recording } = playAndRecord(config, 5, 6)
        const tampered = { ...recording, inputs: recording.inputs.slice(1) }
        expect(replay(config, tampered, MAX_TICKS)).not.toEqual(final)
    })

    it('stops at maxTicks', () => {
        const config = DIFFICULTY_PRESETS.easy.config
        expect(replay(config, { seed: 1, inputs: [] }, 3).tick).toBeLessThanOrEqual(3)
    })
})
