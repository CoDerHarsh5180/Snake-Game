import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '../config'
import { createGame } from '../create'
import { eliminate, step } from '../step'

const game = (players: number) => createGame({ ...DEFAULT_CONFIG, players, winCondition: { type: 'lastAlive' } }, 1)

describe('eliminate', () => {
    it('takes one snake out and lets the others play on', () => {
        const before = game(3)
        const after = eliminate(before, 'p2')
        expect(after.snakes.map(s => s.alive)).toEqual([true, false, true])
        expect(after.status).toBe('running')
        expect(before.snakes[1].alive).toBe(true) // pure
        const next = step(after)
        expect(next.snakes[1].body).toEqual(before.snakes[1].body)
        expect(next.snakes[0].body).not.toEqual(before.snakes[0].body)
    })

    it('ends the match when one snake is left', () => {
        expect(eliminate(game(2), 'p1')).toMatchObject({ status: 'over', winners: ['p2'] })
    })

    it('changes nothing for a dead or unknown snake, or a finished match', () => {
        const once = eliminate(game(3), 'p1')
        expect(eliminate(once, 'p1')).toBe(once)
        expect(eliminate(once, 'p9')).toBe(once)
        const over = eliminate(once, 'p2')
        expect(eliminate(over, 'p3')).toBe(over)
    })
})
