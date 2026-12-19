import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, validateConfig } from '../config'
import { createGame } from '../create'
import { DIFFICULTY_PRESETS } from '../presets'
import { nextRandom } from '../rng'
import { refillFood } from '../rules/food'
import { step } from '../step'
import type { GameState } from '../types'
import { config, snake, state } from './helpers'

const keys = (s: GameState) => s.food.map(f => `${f.x},${f.y}`)

describe('rng', () => {
    it('gives the same numbers for the same seed', () => {
        expect(nextRandom(42)).toEqual(nextRandom(42))
        expect(nextRandom(42)[0]).not.toEqual(nextRandom(43)[0])
    })
})

describe('config', () => {
    it('default config and all presets are valid', () => {
        expect(validateConfig(DEFAULT_CONFIG)).toEqual([])
        for (const p of Object.values(DIFFICULTY_PRESETS)) expect(validateConfig(p.config)).toEqual([])
    })

    it('rejects bad values', () => {
        expect(validateConfig({ ...DEFAULT_CONFIG, cols: 2 })).not.toEqual([])
        expect(validateConfig({ ...DEFAULT_CONFIG, players: 5 })).not.toEqual([])
        expect(validateConfig({ ...DEFAULT_CONFIG, startLength: 50 })).not.toEqual([])
        expect(validateConfig({ ...DEFAULT_CONFIG, winCondition: { type: 'lastAlive' } })).not.toEqual([])
        expect(() => createGame({ ...DEFAULT_CONFIG, rows: 0 }, 1)).toThrow()
    })
})

describe('createGame', () => {
    it('matches the original start: one cell at (10, 10) heading right, one food', () => {
        const g = createGame(DEFAULT_CONFIG, 123)
        expect(g.snakes).toHaveLength(1)
        expect(g.snakes[0].body).toEqual([{ x: 10, y: 10 }])
        expect(g.snakes[0].dir).toBe('right')
        expect(g.food).toHaveLength(1)
    })

    it('is deterministic for a seed', () => {
        expect(createGame(DEFAULT_CONFIG, 7)).toEqual(createGame(DEFAULT_CONFIG, 7))
    })

    it('spawns several snakes on separate cells, with startLength bodies', () => {
        const g = createGame({ ...DEFAULT_CONFIG, players: 4, startLength: 3 }, 1)
        const cells = g.snakes.flatMap(s => s.body.map(c => `${c.x},${c.y}`))
        expect(new Set(cells).size).toBe(12)
        expect(g.food).toHaveLength(4) // foodCount 'auto' = one per player
    })
})

describe('step: movement and food', () => {
    it('moves the snake one cell', () => {
        const s = step(state(config(), [snake('p1', [{ x: 2, y: 2 }], 'right')]))
        expect(s.snakes[0].body).toEqual([{ x: 3, y: 2 }])
        expect(s.tick).toBe(1)
        expect(s.elapsedMs).toBe(100)
    })

    it('turns, but ignores reversing', () => {
        const start = state(config(), [snake('p1', [{ x: 2, y: 2 }, { x: 1, y: 2 }], 'right')])
        expect(step(start, { p1: 'down' }).snakes[0].body[0]).toEqual({ x: 2, y: 3 })
        expect(step(start, { p1: 'left' }).snakes[0].body[0]).toEqual({ x: 3, y: 2 })
    })

    it('eats food: +1 score, grows on the next move, new food appears', () => {
        const s1 = step(state(config(), [snake('p1', [{ x: 2, y: 2 }], 'right')], [{ x: 3, y: 2 }]))
        expect(s1.snakes[0].score).toBe(1)
        expect(s1.snakes[0].body).toHaveLength(1)
        expect(s1.food).toHaveLength(1)
        expect(keys(s1)).not.toContain('3,2')
        const s2 = step(s1)
        expect(s2.snakes[0].body).toHaveLength(2)
    })

    it('never places food on a snake', () => {
        // 5x5 board, snake covers all but one cell -> food must go to (4, 4)
        const body = []
        for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (!(x === 4 && y === 4)) body.push({ x, y })
        const s = state(config({ cols: 5, rows: 5 }), [snake('p1', body, 'right')])
        expect(keys(refillFood(s))).toEqual(['4,4'])
    })
})

describe('step: walls and self', () => {
    it('solid walls: dies, and the body stays where it was', () => {
        const s = step(state(config(), [snake('p1', [{ x: 9, y: 0 }], 'right')]))
        expect(s.snakes[0].alive).toBe(false)
        expect(s.snakes[0].body).toEqual([{ x: 9, y: 0 }])
        expect(s.status).toBe('over')
        expect(s.winners).toEqual([])
    })

    it('wrap walls: comes out the other side', () => {
        const s = step(state(config({ walls: 'wrap' }), [snake('p1', [{ x: 9, y: 0 }], 'right')]))
        expect(s.snakes[0].alive).toBe(true)
        expect(s.snakes[0].body[0]).toEqual({ x: 0, y: 0 })
    })

    it('can follow its own tail', () => {
        const body = [{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 2, y: 2 }, { x: 1, y: 2 }]
        const s = step(state(config(), [snake('p1', body, 'down')]))
        expect(s.snakes[0].alive).toBe(true)
    })

    it('dies running into its own body', () => {
        const body = [{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 2, y: 2 }, { x: 1, y: 2 }, { x: 0, y: 2 }]
        const s = step(state(config(), [snake('p1', body, 'down')]))
        expect(s.snakes[0].alive).toBe(false)
    })

    it('a growing tail does not move out of the way', () => {
        const body = [{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 2, y: 2 }, { x: 1, y: 2 }]
        const s = step(state(config(), [snake('p1', body, 'down', { pendingGrowth: 1 })]))
        expect(s.snakes[0].alive).toBe(false)
    })
})

describe('step: other snakes', () => {
    const two = (overrides = {}) => config({ players: 2, ...overrides })
    // p1 heads right into p2's body at (3, 2)
    const intoBody = (cfg = two()) =>
        state(cfg, [
            snake('p1', [{ x: 2, y: 2 }], 'right'),
            snake('p2', [{ x: 3, y: 1 }, { x: 3, y: 2 }, { x: 3, y: 3 }], 'up'),
        ])

    it("'on': hitting another body kills you", () => {
        const s = step(intoBody())
        expect(s.snakes.find(x => x.id === 'p1')!.alive).toBe(false)
        expect(s.snakes.find(x => x.id === 'p2')!.alive).toBe(true)
    })

    it("'off' (ghost): pass straight through", () => {
        const s = step(intoBody(two({ snakeCollision: 'off' })))
        expect(s.snakes.every(x => x.alive)).toBe(true)
    })

    it("'headOnly': bodies are ignored", () => {
        const s = step(intoBody(two({ snakeCollision: 'headOnly' })))
        expect(s.snakes.every(x => x.alive)).toBe(true)
    })

    const headOn = (cfg = two()) =>
        state(cfg, [
            snake('p1', [{ x: 2, y: 2 }, { x: 1, y: 2 }, { x: 0, y: 2 }], 'right'),
            snake('p2', [{ x: 4, y: 2 }, { x: 5, y: 2 }], 'left'),
        ])

    it('head-on, bothDie', () => {
        const s = step(headOn())
        expect(s.snakes.every(x => !x.alive)).toBe(true)
    })

    it('head-on, longerWins', () => {
        const s = step(headOn(two({ headOnRule: 'longerWins' })))
        expect(s.snakes.find(x => x.id === 'p1')!.alive).toBe(true)
        expect(s.snakes.find(x => x.id === 'p2')!.alive).toBe(false)
    })
})

describe('win conditions and death rules', () => {
    it('lastAlive: the survivor wins', () => {
        const cfg = config({ players: 2, winCondition: { type: 'lastAlive' } })
        const s = step(state(cfg, [snake('p1', [{ x: 9, y: 0 }], 'right'), snake('p2', [{ x: 5, y: 5 }], 'left')]))
        expect(s.status).toBe('over')
        expect(s.winners).toEqual(['p2'])
    })

    it('targetScore: first to reach it wins', () => {
        const cfg = config({ winCondition: { type: 'targetScore', score: 1 } })
        const s = step(state(cfg, [snake('p1', [{ x: 2, y: 2 }], 'right')], [{ x: 3, y: 2 }]))
        expect(s.status).toBe('over')
        expect(s.winners).toEqual(['p1'])
    })

    it('timeLimit: ends when time runs out', () => {
        const cfg = config({ tickMs: 100, winCondition: { type: 'timeLimit', ms: 200 } })
        let s = state(cfg, [snake('p1', [{ x: 0, y: 0 }], 'right')])
        s = step(s)
        expect(s.status).toBe('running')
        s = step(s)
        expect(s.status).toBe('over')
    })

    it('a dead snake stays out, keeps its score and no longer blocks others', () => {
        const cfg = config({ players: 3, winCondition: { type: 'lastAlive' } })
        // p1 dies on the wall; p2 and p3 keep playing
        let s = step(state(cfg, [
            snake('p1', [{ x: 9, y: 0 }], 'right', { score: 4 }),
            snake('p2', [{ x: 9, y: 2 }, { x: 9, y: 3 }], 'up'),
            snake('p3', [{ x: 5, y: 5 }], 'left'),
        ]))
        const p1 = s.snakes.find(x => x.id === 'p1')!
        expect(p1.alive).toBe(false)
        expect(p1.score).toBe(4)
        expect(s.status).toBe('running')
        // p2 moves up through (9, 1) into (9, 0), where p1's dead body lies: no collision
        s = step(s)
        expect(s.snakes.find(x => x.id === 'p2')!.alive).toBe(true)
        // p1 never comes back
        s = step(s)
        expect(s.snakes.find(x => x.id === 'p1')!.alive).toBe(false)
    })

    it('does nothing once the game is over', () => {
        const s = { ...state(config(), [snake('p1', [{ x: 2, y: 2 }], 'right')]), status: 'over' as const }
        expect(step(s)).toBe(s)
    })
})

describe('speed-up', () => {
    it('perFood: tick gets shorter, never below the minimum', () => {
        const cfg = config({ tickMs: 100, speedUp: { mode: 'perFood', stepMs: 30, every: 1, minTickMs: 50 } })
        let s = step(state(cfg, [snake('p1', [{ x: 2, y: 2 }], 'right')], [{ x: 3, y: 2 }]))
        expect(s.tickMs).toBe(70)
        s = step({ ...s, food: [{ x: 4, y: 2 }] })
        expect(s.tickMs).toBe(50)
    })
})

describe('determinism', () => {
    it('same seed + same inputs = same game', () => {
        const cfg = { ...DEFAULT_CONFIG, walls: 'wrap' as const }
        const play = () => {
            let s = createGame(cfg, 99)
            const turns = ['down', 'left', 'up', 'right'] as const
            for (let i = 0; i < 200; i++) s = step(s, { p1: i % 7 === 0 ? turns[(i / 7) % 4] : undefined })
            return s
        }
        expect(play()).toEqual(play())
    })
})
