import { DEFAULT_CONFIG } from './config'
import type { GameConfig } from './types'

// Difficulty levels are just named GameConfig presets. "Custom" = the player edits any option.

export type DifficultyId = 'easy' | 'normal' | 'hard' | 'insane'

export interface DifficultyPreset {
    id: DifficultyId
    label: string
    config: GameConfig
}

export const DIFFICULTY_PRESETS: Record<DifficultyId, DifficultyPreset> = {
    easy: {
        id: 'easy',
        label: 'Easy',
        config: { ...DEFAULT_CONFIG, tickMs: 150, walls: 'wrap' },
    },
    normal: {
        id: 'normal',
        label: 'Normal',
        config: DEFAULT_CONFIG,
    },
    hard: {
        id: 'hard',
        label: 'Hard',
        config: {
            ...DEFAULT_CONFIG,
            tickMs: 80,
            speedUp: { mode: 'perFood', stepMs: 2, every: 1, minTickMs: 50 },
        },
    },
    insane: {
        id: 'insane',
        label: 'Insane',
        config: {
            ...DEFAULT_CONFIG,
            tickMs: 60,
            speedUp: { mode: 'perFood', stepMs: 2, every: 1, minTickMs: 35 },
        },
    },
}
