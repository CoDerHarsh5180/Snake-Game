import { describe, expect, it } from 'vitest'
import { createGame, customToConfig, DEFAULT_CUSTOM_RULES, maxStartLength, sanitizeCustomRules, step, validateConfig } from '..'

describe('sanitizeCustomRules', () => {
    it('falls back to defaults for junk', () => {
        expect(sanitizeCustomRules(null)).toEqual(DEFAULT_CUSTOM_RULES)
        expect(sanitizeCustomRules({ cols: 'wide', walls: 'lava' })).toEqual(DEFAULT_CUSTOM_RULES)
    })
    it('clamps to limits', () => {
        const r = sanitizeCustomRules({ cols: 500, rows: 1, tickMs: 5, foodCount: 99 })
        expect(r).toMatchObject({ cols: 60, rows: 10, tickMs: 40, foodCount: 10 })
    })
    it('keeps the start length inside what the board allows', () => {
        const r = sanitizeCustomRules({ cols: 12, rows: 12, startLength: 9 })
        expect(r.startLength).toBe(maxStartLength(12, 12))
    })
    it('uses a sensible win value range per win type', () => {
        expect(sanitizeCustomRules({ win: 'timeLimit', winValue: 5 }).winValue).toBe(30)
        expect(sanitizeCustomRules({ win: 'targetScore', winValue: 5000 }).winValue).toBe(100)
    })
})

describe('customToConfig', () => {
    it('always gives a valid solo config', () => {
        for (const speedUp of ['off', 'perFood', 'overTime'] as const) {
            for (const tickMs of [40, 100, 250]) {
                const c = customToConfig({ ...DEFAULT_CUSTOM_RULES, speedUp, tickMs, startLength: 7, cols: 30, rows: 30 })
                expect(validateConfig(c)).toEqual([])
                expect(c.players).toBe(1)
            }
        }
    })
    it('maps the win condition (time in seconds becomes ms)', () => {
        expect(customToConfig({ ...DEFAULT_CUSTOM_RULES, win: 'timeLimit', winValue: 60 }).winCondition).toEqual({ type: 'timeLimit', ms: 60000 })
        expect(customToConfig({ ...DEFAULT_CUSTOM_RULES, win: 'targetScore', winValue: 15 }).winCondition).toEqual({ type: 'targetScore', score: 15 })
    })
    it('makes a game that runs', () => {
        const g = createGame(customToConfig({ ...DEFAULT_CUSTOM_RULES, walls: 'wrap', speedUp: 'perFood' }), 7)
        expect(step(g, {}).tick).toBe(1)
    })
})

import { soloOutcome } from '..'

describe('soloOutcome', () => {
    const base = createGame(customToConfig(DEFAULT_CUSTOM_RULES), 1)
    it('is lost when the snake died', () => {
        expect(soloOutcome({ ...base, status: 'over', winners: [] })).toBe('lost')
    })
    it('is won at the target score', () => {
        const g = createGame(customToConfig({ ...DEFAULT_CUSTOM_RULES, win: 'targetScore' }), 1)
        expect(soloOutcome({ ...g, status: 'over', winners: ['p1'] })).toBe('won')
    })
    it('is timeUp when the time limit ends it alive', () => {
        const g = createGame(customToConfig({ ...DEFAULT_CUSTOM_RULES, win: 'timeLimit' }), 1)
        expect(soloOutcome({ ...g, status: 'over', winners: ['p1'] })).toBe('timeUp')
    })
})
