import type { GameConfig } from './types'

export const MAX_PLAYERS = 4

/** Matches the original game: 40x40 board, one move every 100ms, solid walls. */
export const DEFAULT_CONFIG: GameConfig = {
    cols: 40,
    rows: 40,
    tickMs: 100,
    speedUp: { mode: 'off', stepMs: 5, every: 5, minTickMs: 50 },
    walls: 'solid',
    players: 1,
    snakeCollision: 'on',
    headOnRule: 'bothDie',
    foodCount: 'auto',
    startLength: 1,
    winCondition: { type: 'none' },
}

const isInt = (n: number) => Number.isInteger(n)

/** Returns a list of problems with the config; empty means it is valid. */
export function validateConfig(c: GameConfig): string[] {
    const errors: string[] = []

    if (!isInt(c.cols) || c.cols < 5 || c.cols > 200) errors.push('cols must be a whole number from 5 to 200')
    if (!isInt(c.rows) || c.rows < 5 || c.rows > 200) errors.push('rows must be a whole number from 5 to 200')
    if (!(c.tickMs >= 10)) errors.push('tickMs must be at least 10')
    if (!isInt(c.players) || c.players < 1 || c.players > MAX_PLAYERS) {
        errors.push(`players must be a whole number from 1 to ${MAX_PLAYERS}`)
    }

    // The starting body must fit behind every spawn point (see rules/spawn.ts).
    const maxLength = Math.floor(Math.min(c.cols, c.rows) / 4)
    if (!isInt(c.startLength) || c.startLength < 1 || c.startLength > maxLength) {
        errors.push(`startLength must be a whole number from 1 to ${maxLength} on this board`)
    }

    if (c.foodCount !== 'auto' && (!isInt(c.foodCount) || c.foodCount < 1)) {
        errors.push("foodCount must be 'auto' or a whole number of at least 1")
    }

    if (c.speedUp.mode !== 'off') {
        if (!(c.speedUp.stepMs > 0)) errors.push('speedUp.stepMs must be more than 0')
        if (!isInt(c.speedUp.every) || c.speedUp.every < 1) errors.push('speedUp.every must be a whole number of at least 1')
        if (!(c.speedUp.minTickMs >= 10) || c.speedUp.minTickMs > c.tickMs) {
            errors.push('speedUp.minTickMs must be from 10 to tickMs')
        }
    }

    const win = c.winCondition
    if (win.type === 'targetScore' && (!isInt(win.score) || win.score < 1)) {
        errors.push('targetScore.score must be a whole number of at least 1')
    }
    if (win.type === 'timeLimit' && !(win.ms > 0)) errors.push('timeLimit.ms must be more than 0')
    if (win.type === 'lastAlive' && c.players < 2) errors.push('lastAlive needs at least 2 players')

    return errors
}

export function resolveFoodCount(c: GameConfig): number {
    return c.foodCount === 'auto' ? c.players : c.foodCount
}
