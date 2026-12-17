import type { Direction } from '../engine'

/**
 * - a Direction: steer
 * - 'pause': pause / resume during a game (Esc, P)
 * - 'primary': pause / resume during a game; start or restart outside one (Space)
 */
export type KeyAction = Direction | 'pause' | 'primary'

/** Keyed by KeyboardEvent.code, so WASD works the same on every keyboard layout. */
export type KeyBindings = Record<string, KeyAction>

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    KeyW: 'up',
    KeyS: 'down',
    KeyA: 'left',
    KeyD: 'right',
    Space: 'primary',
    Escape: 'pause',
    KeyP: 'pause',
}

// Elements that use arrows / Space themselves (including Radix controls, by role).
const INTERACTIVE = [
    'input',
    'textarea',
    'select',
    'button',
    'a[href]',
    '[contenteditable=""]',
    '[contenteditable="true"]',
    '[role="button"]',
    '[role="slider"]',
    '[role="tab"]',
    '[role="radio"]',
    '[role="switch"]',
    '[role="checkbox"]',
    '[role="combobox"]',
    '[role="menuitem"]',
    '[role="option"]',
].join(',')

// Radix removes closed dialogs and menus from the page, so "present" means "open".
const OPEN_OVERLAY = '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]'

/**
 * Focus rule: the game ignores keys while focus is in an interactive element or a
 * dialog / menu is open, so one key press never does two things (e.g. Space pausing
 * twice, or arrows moving a slider and the snake).
 */
export function isGameInputBlocked(target: EventTarget | null): boolean {
    if (typeof document === 'undefined') return false
    if (target instanceof Element && target.closest(INTERACTIVE)) return true
    return document.querySelector(OPEN_OVERLAY) !== null
}

/** The game action for a key press, or null if the game should ignore it. */
export function getKeyAction(e: KeyboardEvent, bindings: KeyBindings = DEFAULT_KEY_BINDINGS): KeyAction | null {
    if (e.ctrlKey || e.metaKey || e.altKey) return null // leave browser shortcuts alone
    const action = bindings[e.code]
    if (!action) return null
    if (e.repeat && (action === 'pause' || action === 'primary')) return null // holding Space must not flicker
    if (isGameInputBlocked(e.target)) return null
    return action
}
