// Seeded random numbers (mulberry32). The generator state is a plain number kept
// inside GameState, so the engine stays pure: same seed + same inputs = same game.

/** Returns [random number in [0, 1), next state]. */
export function nextRandom(state: number): [number, number] {
    const next = (state + 0x6d2b79f5) | 0
    let t = Math.imul(next ^ (next >>> 15), 1 | next)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next]
}

/** Returns [integer in [0, maxExclusive), next state]. */
export function randomInt(state: number, maxExclusive: number): [number, number] {
    const [r, next] = nextRandom(state)
    return [Math.floor(r * maxExclusive), next]
}

/**
 * A fresh random seed for a new game. This is the only impure function here:
 * call it from the client or server when starting a game, never inside the engine.
 */
export function newSeed(): number {
    return Math.floor(Math.random() * 2 ** 32) | 0
}
