import { describe, expect, it } from 'vitest'
import type { SnakeState } from '../../engine'
import { eyeLayout, fitCell, gradientStep, segmentScale, snakePlacements } from '../geometry'

const snake = (body: [number, number][], alive = true): SnakeState => ({
    id: 'p1',
    body: body.map(([x, y]) => ({ x, y })),
    dir: 'right',
    pendingGrowth: 0,
    alive,
    score: 0,
})

describe('fitCell', () => {
    it('uses whole pixels and the tighter side', () => {
        expect(fitCell(405, 1000, 20, 14)).toBe(20)
        expect(fitCell(1000, 100, 20, 14)).toBe(7)
    })
    it('is 0 until there is space', () => {
        expect(fitCell(0, 100, 10, 10)).toBe(0)
    })
})

describe('snakePlacements', () => {
    const prev = snake([[3, 1], [2, 1], [1, 1]])
    const curr = snake([[4, 1], [3, 1], [2, 1]])

    it('sits on the cells at t = 1', () => {
        expect(snakePlacements(curr, prev, 1)).toEqual([{ x: 4, y: 1 }, { x: 3, y: 1 }, { x: 2, y: 1 }])
    })
    it('slides every segment, head and tail together, in between', () => {
        expect(snakePlacements(curr, prev, 0.5)).toEqual([{ x: 3.5, y: 1 }, { x: 2.5, y: 1 }, { x: 1.5, y: 1 }])
    })
    it('has no previous state: no sliding', () => {
        expect(snakePlacements(curr, undefined, 0.2)[0]).toEqual({ x: 4, y: 1 })
    })
    it('keeps the tail in place while growing (new last segment)', () => {
        const grown = snake([[4, 1], [3, 1], [2, 1], [1, 1]])
        const out = snakePlacements(grown, prev, 0.5)
        expect(out[3]).toEqual({ x: 1, y: 1 })
        expect(out[0]).toEqual({ x: 3.5, y: 1 })
    })
    it('snaps across a wrap instead of sliding over the board', () => {
        const a = snake([[9, 0]])
        const b = snake([[0, 0]])
        expect(snakePlacements(b, a, 0.5)[0]).toEqual({ x: 0, y: 0 })
    })
    it('does not slide a dead snake', () => {
        expect(snakePlacements(snake([[4, 1]], false), snake([[3, 1]]), 0.3)[0]).toEqual({ x: 4, y: 1 })
    })
})

describe('segmentScale', () => {
    it('only shrinks the tail, to a point at the tip', () => {
        expect(segmentScale(0, 10, 3)).toBe(1)
        expect(segmentScale(6, 10, 3)).toBe(1)
        expect(segmentScale(9, 10, 3)).toBeCloseTo(0.45)
        expect(segmentScale(8, 10, 3)).toBeGreaterThan(segmentScale(9, 10, 3))
        expect(segmentScale(8, 10, 3)).toBeLessThan(1)
    })
    it('does nothing with taper 0 or a tiny snake', () => {
        expect(segmentScale(9, 10, 0)).toBe(1)
        expect(segmentScale(1, 2, 3)).toBe(1)
    })
})

describe('eyeLayout', () => {
    it('puts both eyes in front and on opposite sides', () => {
        const { eyes } = eyeLayout('right')
        expect(eyes[0].x).toBeGreaterThan(0)
        expect(eyes[0].x).toBe(eyes[1].x)
        expect(eyes[0].y).toBe(-eyes[1].y)
    })
    it('turns with the head', () => {
        const up = eyeLayout('up').eyes
        expect(up[0].y).toBeLessThan(0)
        expect(up[0].x).toBe(-up[1].x)
    })
})

describe('gradientStep', () => {
    it('goes from 0 at the neck to 1 at the tail', () => {
        expect(gradientStep(1, 10)).toBe(0)
        expect(gradientStep(9, 10)).toBe(1)
    })
})
