import { describe, expect, it } from 'vitest'
import { DirectionQueue } from '../directionQueue'

describe('DirectionQueue', () => {
    it('queues quick turns in order', () => {
        const q = new DirectionQueue()
        expect(q.push('up', 'right')).toBe(true)
        expect(q.push('left', 'right')).toBe(true) // checked against 'up', the last queued turn
        expect(q.shift()).toBe('up')
        expect(q.shift()).toBe('left')
        expect(q.shift()).toBeUndefined()
    })

    it('ignores reverses and repeats', () => {
        const q = new DirectionQueue()
        expect(q.push('left', 'right')).toBe(false)
        expect(q.push('right', 'right')).toBe(false)
        expect(q.size).toBe(0)
    })

    it('holds at most 2 turns', () => {
        const q = new DirectionQueue()
        q.push('up', 'right')
        q.push('left', 'right')
        expect(q.push('down', 'right')).toBe(false)
        expect(q.size).toBe(2)
    })
})
