import { describe, expect, it } from 'vitest'
import { bindKey, isBindableCode, keyLabel, keysFor, sanitizeBindings, unbindKey } from '../bindings'
import { DEFAULT_KEY_BINDINGS } from '../keyboard'
import { swipeDirection } from '../swipe'

describe('bindKey', () => {
    it('adds a key to an action', () => {
        const next = bindKey(DEFAULT_KEY_BINDINGS, 'KeyI', 'up')
        expect(keysFor(next, 'up')).toContain('KeyI')
    })
    it('moves a key from another action', () => {
        const next = bindKey(DEFAULT_KEY_BINDINGS, 'KeyW', 'pause')
        expect(next.KeyW).toBe('pause')
        expect(keysFor(next, 'up')).toEqual(['ArrowUp'])
    })
    it("won't steal the last key of an action", () => {
        const only = { ...DEFAULT_KEY_BINDINGS }
        delete only.KeyW
        expect(bindKey(only, 'ArrowUp', 'down')).toBe(only)
    })
    it('refuses reserved keys', () => {
        expect(isBindableCode('ShiftLeft')).toBe(false)
        expect(isBindableCode('Tab')).toBe(false)
        expect(isBindableCode('F5')).toBe(false)
        expect(bindKey(DEFAULT_KEY_BINDINGS, 'Tab', 'up')).toBe(DEFAULT_KEY_BINDINGS)
    })
})

describe('unbindKey', () => {
    it('removes a key but keeps at least one per action', () => {
        const a = unbindKey(DEFAULT_KEY_BINDINGS, 'KeyW')
        expect(keysFor(a, 'up')).toEqual(['ArrowUp'])
        expect(unbindKey(a, 'ArrowUp')).toBe(a)
    })
})

describe('sanitizeBindings', () => {
    it('falls back to defaults for junk or incomplete data', () => {
        expect(sanitizeBindings(null)).toEqual(DEFAULT_KEY_BINDINGS)
        expect(sanitizeBindings({ KeyW: 'up' })).toEqual(DEFAULT_KEY_BINDINGS)
        expect(sanitizeBindings({ ...DEFAULT_KEY_BINDINGS, KeyZ: 'fly' })).not.toHaveProperty('KeyZ')
    })
})

describe('keyLabel', () => {
    it('is short and readable', () => {
        expect(keyLabel('ArrowLeft')).toBe('←')
        expect(keyLabel('KeyW')).toBe('W')
        expect(keyLabel('Digit3')).toBe('3')
        expect(keyLabel('Space')).toBe('Space')
    })
})

describe('swipeDirection', () => {
    it('ignores short drags', () => {
        expect(swipeDirection(10, 5)).toBeNull()
    })
    it('picks the longer axis', () => {
        expect(swipeDirection(40, 10)).toBe('right')
        expect(swipeDirection(-40, 10)).toBe('left')
        expect(swipeDirection(5, -60)).toBe('up')
        expect(swipeDirection(5, 60)).toBe('down')
    })
})
