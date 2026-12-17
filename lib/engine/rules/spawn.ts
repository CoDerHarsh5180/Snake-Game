import { DIRECTION_VECTORS, OPPOSITE, type Cell, type Direction, type GameConfig, type SnakeState } from '../types'
import { MAX_PLAYERS } from '../config'

interface SpawnPoint {
    head: Cell
    dir: Direction
}

/**
 * Fair spawn points, one per quarter of the board. Player 1 starts top-left heading
 * right (same as the original game); player 2 starts in the opposite corner, and so on.
 * validateConfig keeps startLength <= min(cols, rows) / 4 so every body fits.
 */
export function getSpawnPoint(index: number, config: GameConfig): SpawnPoint {
    const left = Math.floor(config.cols / 4)
    const right = Math.floor((config.cols * 3) / 4)
    const top = Math.floor(config.rows / 4)
    const bottom = Math.floor((config.rows * 3) / 4)

    const points: SpawnPoint[] = [
        { head: { x: left, y: top }, dir: 'right' },
        { head: { x: right, y: bottom }, dir: 'left' },
        { head: { x: right, y: top }, dir: 'down' },
        { head: { x: left, y: bottom }, dir: 'up' },
    ]
    return points[index % MAX_PLAYERS]
}

/** The cells a new snake covers: head first, the rest trailing behind it. */
export function spawnBody(index: number, config: GameConfig): { body: Cell[]; dir: Direction } {
    const { head, dir } = getSpawnPoint(index, config)
    const back = DIRECTION_VECTORS[OPPOSITE[dir]]
    const body = Array.from({ length: config.startLength }, (_, i) => ({
        x: head.x + back.x * i,
        y: head.y + back.y * i,
    }))
    return { body, dir }
}

/** Snakes spawn once, at the start of the match. Player index 0 gets spawn point 0, and so on. */
export function createSnake(id: string, playerIndex: number, config: GameConfig): SnakeState {
    const { body, dir } = spawnBody(playerIndex, config)
    return { id, body, dir, pendingGrowth: 0, alive: true, score: 0 }
}
