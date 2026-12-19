import { DIRECTION_VECTORS, OPPOSITE, type Direction, type GameConfig, type SnakeState } from '../types'
import { wrapCell } from './cells'

/** Turns the snake if the turn is allowed: no reversing into itself. */
export function applyTurn(snake: SnakeState, next: Direction | undefined): SnakeState {
    if (!snake.alive || !next || next === OPPOSITE[snake.dir]) return snake
    return { ...snake, dir: next }
}

/**
 * Moves the snake one cell. The tail leaves its cell in the same move, so following
 * your own tail is allowed. While growing, the tail stays in place instead.
 */
export function moveSnake(snake: SnakeState, config: GameConfig): SnakeState {
    if (!snake.alive) return snake
    const v = DIRECTION_VECTORS[snake.dir]
    let head = { x: snake.body[0].x + v.x, y: snake.body[0].y + v.y }
    if (config.walls === 'wrap') head = wrapCell(head, config)

    const growing = snake.pendingGrowth > 0
    const body = [head, ...(growing ? snake.body : snake.body.slice(0, -1))]
    return { ...snake, body, pendingGrowth: growing ? snake.pendingGrowth - 1 : 0 }
}
