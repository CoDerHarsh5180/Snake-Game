import { DEFAULT_KEY_BINDINGS, type KeyAction, type KeyBindings } from './keyboard'

// Pure helpers for remapping keys. Bindings are `KeyboardEvent.code -> action`; one key can only
// do one thing, and every action must keep at least one key.

export const BINDABLE_ACTIONS: { action: KeyAction; label: string }[] = [
    { action: 'up', label: 'Up' },
    { action: 'down', label: 'Down' },
    { action: 'left', label: 'Left' },
    { action: 'right', label: 'Right' },
    { action: 'pause', label: 'Pause' },
    { action: 'primary', label: 'Start / pause' },
]

const ACTION_IDS = new Set<string>(BINDABLE_ACTIONS.map(a => a.action))

/** Keys that can't be bound: modifiers (used for browser shortcuts) and Tab (keyboard navigation). */
const RESERVED = /^(Shift|Control|Alt|Meta|OS|ContextMenu|Tab|CapsLock|NumLock|ScrollLock|Fn|F\d+)(Left|Right)?$/

export const isBindableCode = (code: string): boolean => code.length > 0 && !RESERVED.test(code)

export function keysFor(bindings: KeyBindings, action: KeyAction): string[] {
    return Object.keys(bindings).filter(code => bindings[code] === action)
}

/** Binds `code` to `action`. If the code was bound to another action it moves, unless that would leave the other action with no key. */
export function bindKey(bindings: KeyBindings, code: string, action: KeyAction): KeyBindings {
    if (!isBindableCode(code) || !ACTION_IDS.has(action)) return bindings
    const previous = bindings[code]
    if (previous === action) return bindings
    if (previous && keysFor(bindings, previous).length <= 1) return bindings
    return { ...bindings, [code]: action }
}

/** Removes a key. Refused when it is the last key of its action. */
export function unbindKey(bindings: KeyBindings, code: string): KeyBindings {
    const action = bindings[code]
    if (!action || keysFor(bindings, action).length <= 1) return bindings
    const next = { ...bindings }
    delete next[code]
    return next
}

/** Valid bindings from any stored value; falls back to the defaults if an action has no key. */
export function sanitizeBindings(raw: unknown): KeyBindings {
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_KEY_BINDINGS }
    const out: KeyBindings = {}
    for (const [code, action] of Object.entries(raw as Record<string, unknown>)) {
        if (typeof action === 'string' && ACTION_IDS.has(action) && isBindableCode(code)) out[code] = action as KeyAction
    }
    const complete = BINDABLE_ACTIONS.every(a => keysFor(out, a.action).length > 0)
    return complete ? out : { ...DEFAULT_KEY_BINDINGS }
}

/** Short label for a key code: ArrowUp -> ↑, KeyW -> W, Digit1 -> 1, Space -> Space. */
export function keyLabel(code: string): string {
    const arrows: Record<string, string> = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Escape: 'Esc' }
    if (arrows[code]) return arrows[code]
    if (/^Key[A-Z]$/.test(code)) return code.slice(3)
    if (/^Digit\d$/.test(code)) return code.slice(5)
    if (/^Numpad/.test(code)) return `Num ${code.slice(6)}`
    return code
}

export const sameBindings = (a: KeyBindings, b: KeyBindings): boolean => {
    const ak = Object.keys(a)
    return ak.length === Object.keys(b).length && ak.every(k => a[k] === b[k])
}
