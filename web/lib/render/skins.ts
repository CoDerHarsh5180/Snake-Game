// Snake skins and board backgrounds are DATA, not CSS: each player can have a different skin,
// and the canvas renderer reads them. Colors are CSS color expressions, so they follow the
// active theme (e.g. `var(--player-1)`, `color-mix(...)`). `{base}` stands for the snake's own
// player color (`--player-N`), so one skin works for any player slot.
//
// How a skin and a theme share the work:
//  - Skin  = colors and parts: head, body pattern, tail, eyes, how much the tail tapers.
//  - Theme = shape and movement (tokens `--snake-corner`, `--snake-gap`, `--snake-connected`,
//    `--snake-glide`, `--snake-glow`). The same skin looks blocky and steps in Arcade, and is a
//    glowing tube that glides in Neon Synthwave.

export type BodyPattern =
    | { mode: 'solid'; colors: [string] }
    /** Colors repeat along the body, neck to tail: stripes, checks, bands. */
    | { mode: 'repeat'; colors: string[] }
    /** Blends from the first color at the neck to the second at the tail. */
    | { mode: 'gradient'; colors: [string, string] }

export interface SnakeSkin {
    id: string
    name: string
    head: string
    body: BodyPattern
    /** Color of the last segment. Defaults to the body color at that point. */
    tail?: string
    /** null = no eyes. */
    eyes: { white: string; pupil: string } | null
    /** How many segments at the tail shrink to a point (0 = no taper). */
    taper: number
}

export const SNAKE_SKINS = {
    classic: {
        id: 'classic',
        name: 'Classic',
        head: 'color-mix(in oklab, {base} 70%, white)',
        body: { mode: 'solid', colors: ['{base}'] },
        tail: 'color-mix(in oklab, {base} 70%, black)',
        eyes: { white: 'var(--fg)', pupil: 'var(--surface)' },
        taper: 2,
    },
    stripes: {
        id: 'stripes',
        name: 'Stripes',
        head: 'color-mix(in oklab, {base} 70%, white)',
        body: { mode: 'repeat', colors: ['{base}', 'color-mix(in oklab, {base} 55%, black)'] },
        eyes: { white: 'var(--fg)', pupil: 'var(--surface)' },
        taper: 3,
    },
    fade: {
        id: 'fade',
        name: 'Fade',
        head: 'color-mix(in oklab, {base} 70%, white)',
        body: { mode: 'gradient', colors: ['{base}', 'var(--player-2)'] },
        eyes: { white: 'var(--fg)', pupil: 'var(--surface)' },
        taper: 4,
    },
    candy: {
        id: 'candy',
        name: 'Candy',
        head: 'color-mix(in oklab, {base} 70%, white)',
        body: { mode: 'repeat', colors: ['{base}', 'var(--player-2)', 'var(--player-3)', 'var(--player-4)'] },
        eyes: { white: 'var(--fg)', pupil: 'var(--surface)' },
        taper: 2,
    },
    ember: {
        id: 'ember',
        name: 'Ember',
        head: 'color-mix(in oklab, var(--food-special) 70%, white)',
        body: { mode: 'gradient', colors: ['var(--food-special)', 'var(--food)'] },
        tail: 'color-mix(in oklab, var(--food) 60%, black)',
        eyes: { white: 'var(--fg)', pupil: 'var(--surface)' },
        taper: 4,
    },
    mono: {
        id: 'mono',
        name: 'Mono',
        head: 'var(--fg)',
        body: { mode: 'repeat', colors: ['var(--fg-muted)', 'color-mix(in oklab, var(--fg-muted) 65%, var(--surface))'] },
        eyes: { white: 'var(--surface)', pupil: 'var(--fg)' },
        taper: 2,
    },
} as const satisfies Record<string, SnakeSkin>

export type SkinId = keyof typeof SNAKE_SKINS
export const SKIN_LIST: SnakeSkin[] = Object.values(SNAKE_SKINS)
export const DEFAULT_SKIN: SnakeSkin = SNAKE_SKINS.classic

/**
 * A skin for a match with several snakes: the head always has the player's own color, because
 * some skins ignore it and two players may pick the same one.
 */
export const matchSkin = (id: SkinId): SnakeSkin => ({
    ...SNAKE_SKINS[id],
    head: SNAKE_SKINS.classic.head,
    eyes: SNAKE_SKINS.classic.eyes,
})

export interface BoardBackground {
    id: string
    name: string
    type: 'solid' | 'grid' | 'checker' | 'dots' | 'rows'
    base: string
    /** Grid line or dot color (types grid, dots). */
    line?: string
    /** Second color (types checker, rows). */
    alt?: string
}

export const BOARD_BACKGROUNDS = {
    grid: { id: 'grid', name: 'Grid', type: 'grid', base: 'var(--board-bg)', line: 'var(--board-grid)' },
    checker: {
        id: 'checker',
        name: 'Checker',
        type: 'checker',
        base: 'var(--board-bg)',
        alt: 'color-mix(in oklab, var(--board-bg) 80%, var(--board-grid))',
    },
    dots: { id: 'dots', name: 'Dots', type: 'dots', base: 'var(--board-bg)', line: 'var(--board-grid)' },
    rows: {
        id: 'rows',
        name: 'Rows',
        type: 'rows',
        base: 'var(--board-bg)',
        alt: 'color-mix(in oklab, var(--board-bg) 85%, var(--board-grid))',
    },
    plain: { id: 'plain', name: 'Plain', type: 'solid', base: 'var(--board-bg)' },
} as const satisfies Record<string, BoardBackground>

export type BackgroundId = keyof typeof BOARD_BACKGROUNDS
export const BACKGROUND_LIST: BoardBackground[] = Object.values(BOARD_BACKGROUNDS)
export const DEFAULT_BACKGROUND: BoardBackground = BOARD_BACKGROUNDS.grid
