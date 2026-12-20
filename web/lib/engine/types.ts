// Core engine types. Everything here is plain, serializable data in GRID CELLS
// (never pixels), so it can be tested, sent over the network and replayed.

export type Direction = 'up' | 'down' | 'left' | 'right'

/** A grid cell. (0, 0) is the top-left cell. */
export interface Cell {
    x: number
    y: number
}

export const DIRECTION_VECTORS: Record<Direction, Cell> = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
}

export const OPPOSITE: Record<Direction, Direction> = {
    up: 'down',
    down: 'up',
    left: 'right',
    right: 'left',
}

// ---------- GameConfig: every rule of a match ----------

export type WallMode = 'solid' | 'wrap'

/** How snakes interact with OTHER snakes (only matters with more than one player). */
export type SnakeCollision =
    | 'off' //       ghost mode: snakes pass through each other
    | 'on' //        hitting another snake's head or body kills you
    | 'headOnly' //  only head-to-head hits count; heads pass through bodies

/** What happens when two heads land on the same cell. */
export type HeadOnRule = 'bothDie' | 'longerWins'

export interface SpeedUp {
    mode: 'off' | 'perFood' | 'overTime'
    /** How many ms the tick gets shorter on each speed-up. */
    stepMs: number
    /** perFood: speed up every N foods eaten (all snakes). overTime: every N ticks. */
    every: number
    /** The tick never gets shorter than this. */
    minTickMs: number
}

export type WinCondition =
    | { type: 'none' } //                       solo: play until you die
    | { type: 'targetScore'; score: number } // first to reach the score
    | { type: 'timeLimit'; ms: number } //      highest score when time runs out
    | { type: 'lastAlive' } //                  last snake standing (2+ players)

export interface GameConfig {
    cols: number
    rows: number
    /** Starting time between moves, in ms. */
    tickMs: number
    speedUp: SpeedUp
    walls: WallMode
    /** 1-4 snakes. One device always controls exactly one snake. */
    players: number
    snakeCollision: SnakeCollision
    headOnRule: HeadOnRule
    /** Food on the board at once. 'auto' = one per player. */
    foodCount: number | 'auto'
    startLength: number
    winCondition: WinCondition
}

// ---------- GameState ----------

export interface SnakeState {
    id: string
    /** Head first. */
    body: Cell[]
    dir: Direction
    /** Segments still to add; each one keeps the tail in place for one move. */
    pendingGrowth: number
    /** Dead snakes are out of the match for good: no respawn. */
    alive: boolean
    score: number
}

export type GameStatus = 'running' | 'over'

export interface GameState {
    config: GameConfig
    status: GameStatus
    /** Number of steps played. */
    tick: number
    /** Game time played, in ms (sum of the tick lengths). */
    elapsedMs: number
    /** Current time between moves; can shrink with speed-up. */
    tickMs: number
    /** Seeded random generator state. Same seed + same inputs = same game. */
    rng: number
    snakes: SnakeState[]
    food: Cell[]
    /** Total food eaten by all snakes. */
    foodEaten: number
    /** Snake ids that won, once status is 'over'. Empty for solo or a draw. */
    winners: string[]
}

/** The direction each snake wants to turn this tick, keyed by snake id. */
export type PlayerInputs = Record<string, Direction | undefined>

/** One turn of the solo player: the tick it was passed to `step` on, and the direction. */
export interface InputEntry {
    tick: number
    dir: Direction
}

/**
 * Everything needed to play a solo game again exactly: the seed and the player's turns, in tick
 * order, at most one per tick. Saved with each local score so the server can check it (Phase 4E).
 */
export interface GameRecording {
    seed: number
    inputs: InputEntry[]
}
