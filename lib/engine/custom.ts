import { DEFAULT_CONFIG, validateConfig } from './config'
import type { GameConfig, SpeedUp, WallMode, WinCondition } from './types'

// "Custom" difficulty: the player sets each option. The form works with these simple, flat
// values; `customToConfig` turns them into a real GameConfig (and the engine still validates it).

export type SpeedUpMode = 'off' | 'perFood' | 'overTime'
export type CustomWin = 'none' | 'targetScore' | 'timeLimit'

export interface CustomRules {
    cols: number
    rows: number
    /** Starting time between moves, in ms (smaller = faster). */
    tickMs: number
    walls: WallMode
    speedUp: SpeedUpMode
    startLength: number
    /** Food on the board at once. 'auto' = one. */
    foodCount: number | 'auto'
    win: CustomWin
    /** targetScore: the score to reach. timeLimit: seconds. */
    winValue: number
}

export const DEFAULT_CUSTOM_RULES: CustomRules = {
    cols: 30,
    rows: 30,
    tickMs: 100,
    walls: 'solid',
    speedUp: 'off',
    startLength: 1,
    foodCount: 'auto',
    win: 'none',
    winValue: 20,
}

export const CUSTOM_LIMITS = {
    size: { min: 10, max: 60 },
    tickMs: { min: 40, max: 250, step: 10 },
    foodCount: { min: 1, max: 10 },
    targetScore: { min: 5, max: 100, step: 5 },
    timeSeconds: { min: 30, max: 300, step: 30 },
} as const

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
const int = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : fallback)

/** Longest starting snake that fits the board (the engine needs room behind every spawn point). */
export const maxStartLength = (cols: number, rows: number) => Math.max(1, Math.floor(Math.min(cols, rows) / 4))

/** Makes any value (old data, hand-edited storage, a form mid-edit) into valid rules. */
export function sanitizeCustomRules(raw: unknown): CustomRules {
    const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
    const d = DEFAULT_CUSTOM_RULES
    const L = CUSTOM_LIMITS
    const cols = clamp(int(r.cols, d.cols), L.size.min, L.size.max)
    const rows = clamp(int(r.rows, d.rows), L.size.min, L.size.max)
    const win: CustomWin = r.win === 'targetScore' || r.win === 'timeLimit' || r.win === 'none' ? r.win : d.win
    const winRange = win === 'timeLimit' ? L.timeSeconds : L.targetScore
    return {
        cols,
        rows,
        tickMs: clamp(int(r.tickMs, d.tickMs), L.tickMs.min, L.tickMs.max),
        walls: r.walls === 'wrap' || r.walls === 'solid' ? r.walls : d.walls,
        speedUp: r.speedUp === 'perFood' || r.speedUp === 'overTime' || r.speedUp === 'off' ? r.speedUp : d.speedUp,
        startLength: clamp(int(r.startLength, d.startLength), 1, maxStartLength(cols, rows)),
        foodCount:
            typeof r.foodCount === 'number' ? clamp(int(r.foodCount, 1), L.foodCount.min, L.foodCount.max) : d.foodCount,
        win,
        winValue: clamp(int(r.winValue, win === 'timeLimit' ? 120 : d.winValue), winRange.min, winRange.max),
    }
}

function speedUpFor(mode: SpeedUpMode, tickMs: number): SpeedUp {
    const minTickMs = Math.max(10, Math.round(tickMs * 0.4))
    if (mode === 'perFood') return { mode, stepMs: Math.max(1, Math.round(tickMs * 0.03)), every: 1, minTickMs }
    if (mode === 'overTime') return { mode, stepMs: Math.max(1, Math.round(tickMs * 0.03)), every: 50, minTickMs }
    return { ...DEFAULT_CONFIG.speedUp, mode: 'off', minTickMs: Math.min(DEFAULT_CONFIG.speedUp.minTickMs, tickMs) }
}

function winFor(rules: CustomRules): WinCondition {
    if (rules.win === 'targetScore') return { type: 'targetScore', score: rules.winValue }
    if (rules.win === 'timeLimit') return { type: 'timeLimit', ms: rules.winValue * 1000 }
    return { type: 'none' }
}

/** A solo GameConfig from custom rules. Always valid (rules are sanitized first). */
export function customToConfig(input: CustomRules): GameConfig {
    const rules = sanitizeCustomRules(input)
    const config: GameConfig = {
        ...DEFAULT_CONFIG,
        cols: rules.cols,
        rows: rules.rows,
        tickMs: rules.tickMs,
        walls: rules.walls,
        speedUp: speedUpFor(rules.speedUp, rules.tickMs),
        startLength: rules.startLength,
        foodCount: rules.foodCount,
        winCondition: winFor(rules),
        players: 1,
    }
    const errors = validateConfig(config)
    if (errors.length > 0) throw new Error(`Custom rules produced an invalid GameConfig: ${errors.join('; ')}`)
    return config
}
