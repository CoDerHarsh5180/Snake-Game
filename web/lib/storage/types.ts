// Persistence goes through these interfaces. Today they are backed by localStorage; later an API
// can replace the implementations without touching any screen.

import type { CustomRules, DifficultyId, GameRecording } from '../engine'
import type { KeyBindings } from '../input/keyboard'
import type { BackgroundId, SkinId } from '../render/skins'
import type { ThemeId } from '../themes'

export type TouchControlsMode = 'auto' | 'on' | 'off'
/** A named preset, or the player's own rules. */
export type Difficulty = DifficultyId | 'custom'
/** theme = the fonts the active theme brings; the others replace them in every theme. */
export type FontId = 'theme' | 'clean' | 'mono'
export type ControlScheme = 'dpad' | 'swipe'
export type DpadSize = 'sm' | 'md' | 'lg'
export type Handedness = 'right' | 'left'

/** Everything the player can change. */
export interface Settings {
    theme: ThemeId
    reducedMotion: boolean
    difficulty: Difficulty
    /** Used when difficulty is 'custom'. */
    customRules: CustomRules
    skin: SkinId
    background: BackgroundId
    font: FontId
    /** KeyboardEvent.code -> action. */
    keyBindings: KeyBindings
    /** auto = show touch controls on touch screens only. */
    touchControls: TouchControlsMode
    controlScheme: ControlScheme
    dpadSize: DpadSize
    /** Which side of the screen the D-pad sits on. */
    handedness: Handedness
    /** Short vibrations on turns and game over (Android only). */
    haptics: boolean
    soundOn: boolean
    /** 0-1 */
    volume: number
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
    /** crypto.randomUUID() made when the game ended, so a retried upload is stored once (4E). */
    clientId?: string
    /** Seed + turns, so the server can replay the game and check the score (4E). Older scores have none. */
    recording?: GameRecording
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
