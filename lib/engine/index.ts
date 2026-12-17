// Public API of the engine. Pure TypeScript: no React, no DOM, no pixels, no colors.
export * from './types'
export { DEFAULT_CONFIG, MAX_PLAYERS, validateConfig, resolveFoodCount } from './config'
export { DIFFICULTY_PRESETS, type DifficultyId, type DifficultyPreset } from './presets'
export { createGame, playerId } from './create'
export { step } from './step'
export { newSeed } from './rng'
export { isTurn } from './rules/turns'
