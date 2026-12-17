import { createGame, DEFAULT_CONFIG, type Cell, type Direction, type GameState } from '../engine'

/**
 * A hand-made board for style guides and skin pickers: one snake in a fixed pose, food where
 * you say. Not a real game (nothing steps it). Body is head first.
 */
export function previewState(opts: { cols: number; rows: number; body: Cell[]; dir: Direction; food?: Cell[] }): GameState {
    const game = createGame({ ...DEFAULT_CONFIG, cols: opts.cols, rows: opts.rows }, 1)
    return {
        ...game,
        snakes: [{ ...game.snakes[0], body: opts.body, dir: opts.dir, score: opts.body.length - 1 }],
        food: opts.food ?? [],
    }
}

/** A snake that goes right, bends up, then right again: shows head, body, bends and tail. */
export const ANATOMY_BODY: Cell[] = [
    { x: 10, y: 1 }, { x: 9, y: 1 }, { x: 8, y: 1 }, { x: 7, y: 1 },
    { x: 7, y: 2 }, { x: 7, y: 3 }, { x: 6, y: 3 }, { x: 5, y: 3 }, { x: 4, y: 3 }, { x: 3, y: 3 },
]
