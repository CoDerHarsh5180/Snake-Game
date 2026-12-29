// Public API of the engine. Pure TypeScript: no React, no DOM, no pixels, no colors.
export * from './types'
export { DEFAULT_CONFIG, MAX_PLAYERS, validateConfig, resolveFoodCount } from './config'
export { DIFFICULTY_PRESETS, type DifficultyId, type DifficultyPreset } from './presets'
export { createGame, playerId } from './create'
export { eliminate, step } from './step'
export { replay } from './replay'
export { newSeed } from './rng'
export { isTurn } from './rules/turns'
export {
    CUSTOM_LIMITS,
    DEFAULT_CUSTOM_RULES,
    customToConfig,
    maxStartLength,
    sanitizeCustomRules,
    type CustomRules,
    type CustomWin,
    type SpeedUpMode,
} from './custom'
export { DEFAULT_ONLINE_RULES, onlineToConfig, sanitizeOnlineRules, type OnlineRules } from './online'
export { rankSnakes, soloOutcome, type SoloOutcome } from './outcome'
