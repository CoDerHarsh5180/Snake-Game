// Persistence goes through these interfaces. Today they are backed by localStorage; later an API
// can replace the implementations without touching any screen.

import type { DifficultyId } from '../engine'
import type { BackgroundId, SkinId } from '../render/skins'
import type { ThemeId } from '../themes'

export type TouchControlsMode = 'auto' | 'on' | 'off'

/** Everything the player can change. Key bindings, sound and custom rules arrive in Phase 3. */
export interface Settings {
    theme: ThemeId
    reducedMotion: boolean
    difficulty: DifficultyId
    skin: SkinId
    background: BackgroundId
    /** auto = show the D-pad on touch screens only. */
    touchControls: TouchControlsMode
}

export interface SettingsStore {
    /** The current settings. The same object until something changes (safe for useSyncExternalStore). */
    get(): Settings
    set(patch: Partial<Settings>): void
    reset(): void
    subscribe(listener: () => void): () => void
}

export interface ScoreEntry {
    score: number
    difficulty: DifficultyId
    /** Date.now() when the game ended. */
    at: number
}

export interface SubmitResult {
    isNewBest: boolean
    /** Best score for that difficulty before this one (0 if none). */
    previousBest: number
}

export interface ScoreRepository {
    /** Best first. The same array until something changes. */
    list(difficulty: DifficultyId): readonly ScoreEntry[]
    best(difficulty: DifficultyId): number
    submit(entry: ScoreEntry): SubmitResult
    clear(): void
    subscribe(listener: () => void): () => void
}

export interface Profile {
    id: string
    name: string
}

/** Interface only for now: guest profiles arrive with accounts (Phase 4). */
export interface ProfileRepository {
    get(): Profile
    set(patch: Partial<Profile>): void
}
