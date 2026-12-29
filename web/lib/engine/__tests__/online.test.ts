import { describe, expect, it } from 'vitest'
import { DEFAULT_ONLINE_RULES, onlineToConfig, sanitizeOnlineRules } from '../online'
import { rankSnakes } from '../outcome'
import type { GameState, WinCondition } from '../types'
import { config, snake, state } from './helpers'

describe('online rules', () => {
    it('defaults to the last snake alive', () => {
        const c = onlineToConfig(DEFAULT_ONLINE_RULES, 3)
        expect(c).toMatchObject({ players: 3, cols: 40, tickMs: 120, winCondition: { type: 'lastAlive' }, snakeCollision: 'on' })
    })

    it('uses every option', () => {
        const rules = { ...DEFAULT_ONLINE_RULES, walls: 'wrap', win: 'timeLimit', winValue: 60, snakeCollision: 'off', headOnRule: 'longerWins' } as const
        expect(onlineToConfig(rules, 2)).toMatchObject({
            walls: 'wrap',
            winCondition: { type: 'timeLimit', ms: 60_000 },
            snakeCollision: 'off',
            headOnRule: 'longerWins',
        })
    })

    it('repairs bad values', () => {
        expect(sanitizeOnlineRules(null)).toEqual(DEFAULT_ONLINE_RULES)
        const fixed = sanitizeOnlineRules({ cols: 9999, rows: 10, startLength: 50, snakeCollision: 'maybe', headOnRule: 7 })
        expect(fixed).toMatchObject({ cols: 60, rows: 10, startLength: 2, snakeCollision: 'on', headOnRule: 'bothDie' })
    })
})

describe('rankSnakes', () => {
    const over = (winCondition: WinCondition, scores: number[], winners: string[]): GameState => ({
        ...state(
            config({ players: scores.length, winCondition }),
            scores.map((score, i) => snake(`p${i + 1}`, [{ x: i, y: 0 }], 'down', { score })),
        ),
        status: 'over',
        winners,
    })

    it('last alive: later deaths place higher, whatever the score', () => {
        const s = over({ type: 'lastAlive' }, [9, 0, 5], ['p2'])
        expect(rankSnakes(s, { p1: 10, p3: 20 })).toEqual([3, 1, 2])
    })

    it('last alive: dying on the same tick is a shared place', () => {
        expect(rankSnakes(over({ type: 'lastAlive' }, [1, 0], []), { p1: 7, p2: 7 })).toEqual([1, 1])
    })

    it('score goals: by score, ties share a place', () => {
        expect(rankSnakes(over({ type: 'timeLimit', ms: 1 }, [3, 8, 3, 1], ['p2']), { p1: 5 })).toEqual([2, 1, 2, 4])
    })
})
