import { validateConfig } from './config'
import { DEFAULT_CUSTOM_RULES, customToConfig, sanitizeCustomRules, type CustomRules } from './custom'
import type { GameConfig, HeadOnRule, SnakeCollision } from './types'

/** The rules a host picks for an online match: the custom rules, plus how snakes treat each other. */
export interface OnlineRules extends CustomRules {
    // `win: 'none'` (no goal) means the last snake alive wins.
    snakeCollision: SnakeCollision
    headOnRule: HeadOnRule
}

/** Last snake alive, at a moderate fixed speed (network delay shows more on fast boards). */
export const DEFAULT_ONLINE_RULES: OnlineRules = {
    ...DEFAULT_CUSTOM_RULES,
    cols: 40,
    rows: 40,
    tickMs: 120,
    snakeCollision: 'on',
    headOnRule: 'bothDie',
}

/** Makes any value into valid online rules. */
export function sanitizeOnlineRules(raw: unknown): OnlineRules {
    const r = { ...DEFAULT_ONLINE_RULES, ...(raw && typeof raw === 'object' ? raw : {}) }
    const { snakeCollision: hit, headOnRule: headOn } = r
    return {
        ...sanitizeCustomRules(r),
        snakeCollision: hit === 'on' || hit === 'off' || hit === 'headOnly' ? hit : DEFAULT_ONLINE_RULES.snakeCollision,
        headOnRule: headOn === 'bothDie' || headOn === 'longerWins' ? headOn : DEFAULT_ONLINE_RULES.headOnRule,
    }
}

/** The GameConfig of a match with this many players (2-4). Always valid. */
export function onlineToConfig(input: OnlineRules, players: number): GameConfig {
    const rules = sanitizeOnlineRules(input)
    const base = customToConfig(rules)
    const config: GameConfig = {
        ...base,
        players,
        snakeCollision: rules.snakeCollision,
        headOnRule: rules.headOnRule,
        winCondition: rules.win === 'none' ? { type: 'lastAlive' } : base.winCondition,
    }
    const errors = validateConfig(config)
    if (errors.length > 0) throw new Error(`Online rules produced an invalid GameConfig: ${errors.join('; ')}`)
    return config
}
