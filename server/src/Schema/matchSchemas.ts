import { CUSTOM_LIMITS as L } from '@web/lib/engine'
import { SNAKE_SKINS, type SkinId } from '@web/lib/render/skins'
import { z } from 'zod'

// What browsers may send in socket events.

export const directionSchema = z.enum(['up', 'down', 'left', 'right'])

export const skinSchema = z.enum(Object.keys(SNAKE_SKINS) as [SkinId, ...SkinId[]])

const size = z.int().min(L.size.min).max(L.size.max)

// Limits that depend on each other (e.g. start length and board size) are fixed afterwards by
// sanitizeOnlineRules.
export const rulesSchema = z.object({
    cols: size,
    rows: size,
    tickMs: z.int().min(L.tickMs.min).max(L.tickMs.max),
    walls: z.enum(['solid', 'wrap']),
    speedUp: z.enum(['off', 'perFood', 'overTime']),
    startLength: z.int().min(1).max(L.size.max),
    foodCount: z.union([z.literal('auto'), z.int().min(L.foodCount.min).max(L.foodCount.max)]),
    win: z.enum(['none', 'targetScore', 'timeLimit']),
    winValue: z.int().min(1).max(L.timeSeconds.max),
    snakeCollision: z.enum(['on', 'off', 'headOnly']),
    headOnRule: z.enum(['bothDie', 'longerWins']),
})
