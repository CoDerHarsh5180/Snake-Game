import { sameCell } from './rules/cells'
import { findDeaths } from './rules/collision'
import { refillFood } from './rules/food'
import { applyTurn, moveSnake } from './rules/movement'
import { nextTickMs } from './rules/speed'
import { checkGameOver } from './rules/win'
import type { Cell, GameState, PlayerInputs, SnakeState } from './types'

/**
 * Plays one tick and returns the new state. Pure: never changes `state`, no timers,
 * no Math.random. The game loop (browser or server) calls it once every `state.tickMs`.
 *
 * Order inside one tick (fixed, because it decides fairness in multiplayer):
 *  1. Apply each snake's turn (reversing is ignored)
 *  2. Move every snake (tail leaves first; wrap-around if walls = wrap)
 *  3. Collisions: walls, own body, other snakes, head-on. All deaths happen together.
 *     A dead snake is out of the match for good (no respawn). It is put back where it
 *     was before the move, so it can still be drawn; it no longer blocks anyone.
 *  4. Living snakes on food eat it: +1 score, grow by one on their NEXT move
 *  5. Count the tick, apply speed-up, place new food
 *  6. Check the win condition
 */
export function step(state: GameState, inputs: PlayerInputs = {}): GameState {
    if (state.status === 'over') return state
    const { config } = state

    // 1. Turns
    let snakes = state.snakes.map(s => applyTurn(s, inputs[s.id]))

    // 2. Move
    const before = new Map(snakes.map(s => [s.id, s.body]))
    snakes = snakes.map(s => moveSnake(s, config))

    // 3. Collisions
    const dead = findDeaths(snakes, config)
    snakes = snakes.map(s => (dead.has(s.id) ? kill(s, before.get(s.id)!) : s))

    // 4. Eat
    let food: Cell[] = state.food
    let eaten = 0
    snakes = snakes.map(s => {
        if (!s.alive) return s
        const i = food.findIndex(f => sameCell(f, s.body[0]))
        if (i === -1) return s
        food = food.filter((_, j) => j !== i)
        eaten++
        return { ...s, score: s.score + 1, pendingGrowth: s.pendingGrowth + 1 }
    })

    // 5. Tick, speed-up, new food
    const tick = state.tick + 1
    const foodEaten = state.foodEaten + eaten
    const next = refillFood({
        ...state,
        snakes,
        food,
        tick,
        elapsedMs: state.elapsedMs + state.tickMs,
        tickMs: nextTickMs(state.tickMs, config.speedUp, state.foodEaten, foodEaten, tick),
        foodEaten,
    })

    // 6. Win condition
    return checkGameOver(next)
}

/**
 * Takes a living snake out of the match between ticks, because its player left. Same as any other
 * death: it keeps its score, no longer blocks anyone, and may end the match.
 */
export function eliminate(state: GameState, snakeId: string): GameState {
    const snake = state.snakes.find(s => s.id === snakeId)
    if (state.status === 'over' || !snake?.alive) return state
    return checkGameOver({
        ...state,
        snakes: state.snakes.map(s => (s === snake ? kill(s, s.body) : s)),
    })
}

/** Marks a snake dead and puts its body back where it was before this move. Score is kept. */
function kill(snake: SnakeState, previousBody: SnakeState['body']): SnakeState {
    return { ...snake, alive: false, body: previousBody, pendingGrowth: 0 }
}
