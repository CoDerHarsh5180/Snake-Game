import { resolveFoodCount } from '../config'
import { randomInt } from '../rng'
import type { Cell, GameState } from '../types'
import { cellKey } from './cells'

/** Tops the board up to the configured amount of food, on random free cells. */
export function refillFood(state: GameState): GameState {
    const target = resolveFoodCount(state.config)
    if (state.food.length >= target) return state

    const taken = new Set<string>()
    for (const s of state.snakes) if (s.alive) for (const c of s.body) taken.add(cellKey(c))
    for (const f of state.food) taken.add(cellKey(f))

    const free: Cell[] = []
    for (let x = 0; x < state.config.cols; x++) {
        for (let y = 0; y < state.config.rows; y++) {
            if (!taken.has(cellKey({ x, y }))) free.push({ x, y })
        }
    }

    const food = [...state.food]
    let rng = state.rng
    while (food.length < target && free.length > 0) {
        let i: number
        ;[i, rng] = randomInt(rng, free.length)
        food.push(free.splice(i, 1)[0])
    }
    return { ...state, food, rng }
}
