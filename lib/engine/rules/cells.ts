import type { Cell, GameConfig } from '../types'

export const sameCell = (a: Cell, b: Cell): boolean => a.x === b.x && a.y === b.y

export const cellKey = (c: Cell): string => `${c.x},${c.y}`

export const inBounds = (c: Cell, config: GameConfig): boolean =>
    c.x >= 0 && c.x < config.cols && c.y >= 0 && c.y < config.rows

/** Moves a cell back onto the board from the opposite side (wrap-around walls). */
export const wrapCell = (c: Cell, config: GameConfig): Cell => ({
    x: ((c.x % config.cols) + config.cols) % config.cols,
    y: ((c.y % config.rows) + config.rows) % config.rows,
})
