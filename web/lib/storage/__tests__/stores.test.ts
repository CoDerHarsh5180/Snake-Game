import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, LocalScoreRepository, LocalSettingsStore, SCORES_KEY, SETTINGS_KEY, sanitizeSettings, type StorageLike } from '../local'

function fakeStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
    const data = { ...initial }
    return {
        data,
        getItem: k => data[k] ?? null,
        setItem: (k, v) => void (data[k] = v),
        removeItem: k => void delete data[k],
    }
}

describe('sanitizeSettings', () => {
    it('falls back to defaults for junk', () => {
        expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS)
        expect(sanitizeSettings({ theme: 'nope', difficulty: 'impossible', reducedMotion: 'yes' })).toEqual(DEFAULT_SETTINGS)
    })
    it('keeps valid values', () => {
        const s = sanitizeSettings({ theme: 'neon-synthwave', difficulty: 'hard', skin: 'fade', touchControls: 'on' })
        expect(s).toMatchObject({ theme: 'neon-synthwave', difficulty: 'hard', skin: 'fade', touchControls: 'on' })
    })
})

describe('LocalSettingsStore', () => {
    it('saves, reloads and notifies', () => {
        const storage = fakeStorage()
        const store = new LocalSettingsStore(storage)
        let calls = 0
        store.subscribe(() => calls++)
        store.set({ difficulty: 'hard' })
        expect(calls).toBe(1)
        expect(new LocalSettingsStore(storage).get().difficulty).toBe('hard')
    })
    it('returns the same object until something changes', () => {
        const store = new LocalSettingsStore(fakeStorage())
        expect(store.get()).toBe(store.get())
    })
    it('survives corrupt data and a missing storage', () => {
        expect(new LocalSettingsStore(fakeStorage({ [SETTINGS_KEY]: '{oops' })).get()).toEqual(DEFAULT_SETTINGS)
        const memory = new LocalSettingsStore(null)
        memory.set({ skin: 'stripes' })
        expect(memory.get().skin).toBe('stripes')
    })
    it('resets', () => {
        const store = new LocalSettingsStore(fakeStorage())
        store.set({ theme: 'neon-synthwave' })
        store.reset()
        expect(store.get()).toEqual(DEFAULT_SETTINGS)
    })
})

describe('LocalScoreRepository', () => {
    it('keeps scores best first, per difficulty', () => {
        const repo = new LocalScoreRepository(fakeStorage())
        repo.submit({ score: 5, difficulty: 'normal', at: 1 })
        repo.submit({ score: 9, difficulty: 'normal', at: 2 })
        repo.submit({ score: 3, difficulty: 'hard', at: 3 })
        expect(repo.list('normal').map(e => e.score)).toEqual([9, 5])
        expect(repo.best('hard')).toBe(3)
        expect(repo.best('easy')).toBe(0)
    })
    it('says whether a score is a new best', () => {
        const repo = new LocalScoreRepository(fakeStorage())
        expect(repo.submit({ score: 4, difficulty: 'normal', at: 1 })).toEqual({ isNewBest: true, previousBest: 0 })
        expect(repo.submit({ score: 4, difficulty: 'normal', at: 2 })).toEqual({ isNewBest: false, previousBest: 4 })
        expect(repo.submit({ score: 7, difficulty: 'normal', at: 3 })).toEqual({ isNewBest: true, previousBest: 4 })
    })
    it('persists, and ignores corrupt entries', () => {
        const storage = fakeStorage()
        new LocalScoreRepository(storage).submit({ score: 6, difficulty: 'easy', at: 1 })
        expect(new LocalScoreRepository(storage).best('easy')).toBe(6)
        const bad = fakeStorage({ [SCORES_KEY]: JSON.stringify({ easy: [{ score: 'x' }, null, { score: 2, at: 1 }] }) })
        expect(new LocalScoreRepository(bad).list('easy')).toHaveLength(1)
    })
    it('keeps the clientId and recording, and drops a broken recording', () => {
        const storage = fakeStorage()
        const recording = { seed: 7, inputs: [{ tick: 3, dir: 'up' as const }] }
        new LocalScoreRepository(storage).submit({ score: 6, difficulty: 'easy', at: 1, clientId: 'abc', recording })
        expect(new LocalScoreRepository(storage).list('easy')[0]).toEqual({
            score: 6,
            difficulty: 'easy',
            at: 1,
            clientId: 'abc',
            recording,
        })

        const broken = { score: 2, at: 1, clientId: 'x', recording: { seed: 1, inputs: [{ tick: 1, dir: 'sideways' }] } }
        const bad = fakeStorage({ [SCORES_KEY]: JSON.stringify({ easy: [broken] }) })
        expect(new LocalScoreRepository(bad).list('easy')[0]).toEqual({ score: 2, difficulty: 'easy', at: 1, clientId: 'x' })
    })
    it('returns a stable list until changed', () => {
        const repo = new LocalScoreRepository(fakeStorage())
        expect(repo.list('normal')).toBe(repo.list('normal'))
    })
})
