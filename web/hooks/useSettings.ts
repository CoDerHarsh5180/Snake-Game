import { useCallback, useSyncExternalStore } from 'react'
import type { DifficultyId } from '@/lib/engine'
import { DEFAULT_SETTINGS, scoreRepository, settingsStore, type ScoreEntry, type Settings } from '@/lib/storage'

const serverSettings = () => DEFAULT_SETTINGS
const subscribeSettings = (l: () => void) => settingsStore.subscribe(l)
const getSettings = () => settingsStore.get()

/** The player's settings. On the server (and during hydration) these are the defaults. */
export function useSettings() {
    const settings = useSyncExternalStore(subscribeSettings, getSettings, serverSettings)
    const update = useCallback((patch: Partial<Settings>) => settingsStore.set(patch), [])
    const reset = useCallback(() => settingsStore.reset(), [])
    return { settings, update, reset }
}

const subscribeScores = (l: () => void) => scoreRepository.subscribe(l)
const NO_SCORES: readonly ScoreEntry[] = []

export function useTopScores(difficulty: DifficultyId): readonly ScoreEntry[] {
    return useSyncExternalStore(
        subscribeScores,
        () => scoreRepository.list(difficulty),
        () => NO_SCORES,
    )
}

export function useBestScore(difficulty: DifficultyId): number {
    return useSyncExternalStore(
        subscribeScores,
        () => scoreRepository.best(difficulty),
        () => 0,
    )
}

const COARSE = '(pointer: coarse)'
const subscribeCoarse = (l: () => void) => {
    const m = window.matchMedia(COARSE)
    m.addEventListener('change', l)
    return () => m.removeEventListener('change', l)
}

/** True on touch screens (phones, tablets). */
export function useCoarsePointer(): boolean {
    return useSyncExternalStore(
        subscribeCoarse,
        () => window.matchMedia(COARSE).matches,
        () => false,
    )
}
