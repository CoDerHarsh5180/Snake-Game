import {
    DEFAULT_CUSTOM_RULES,
    DIFFICULTY_PRESETS,
    sanitizeCustomRules,
    type DifficultyId,
    type GameRecording,
} from '../engine'
import { sanitizeBindings } from '../input/bindings'
import { DEFAULT_KEY_BINDINGS } from '../input/keyboard'
import { BOARD_BACKGROUNDS, SNAKE_SKINS } from '../render/skins'
import { DEFAULT_THEME, THEMES } from '../themes'
import type { ScoreEntry, ScoreRepository, Settings, SettingsStore, SubmitResult } from './types'

export const SETTINGS_KEY = 'snake:settings:v1'
export const SCORES_KEY = 'snake:scores:v1'
const MAX_SCORES_PER_DIFFICULTY = 20

export const DEFAULT_SETTINGS: Settings = {
    theme: DEFAULT_THEME,
    reducedMotion: false,
    difficulty: 'normal',
    customRules: DEFAULT_CUSTOM_RULES,
    skin: 'classic',
    background: 'grid',
    font: 'theme',
    keyBindings: DEFAULT_KEY_BINDINGS,
    touchControls: 'auto',
    controlScheme: 'dpad',
    dpadSize: 'md',
    handedness: 'right',
    haptics: true,
    soundOn: true,
    volume: 0.5,
}

/** The part of localStorage we use. Injectable so tests (and the server) don't need a browser. */
export interface StorageLike {
    getItem(key: string): string | null
    setItem(key: string, value: string): void
    removeItem(key: string): void
}

/** localStorage if it works (private mode and SSR can throw or lack it), otherwise null. */
export function browserStorage(): StorageLike | null {
    try {
        if (typeof window === 'undefined') return null
        const s = window.localStorage
        s.getItem(SETTINGS_KEY)
        return s
    } catch {
        return null
    }
}

function read(storage: StorageLike | null, key: string): unknown {
    try {
        const raw = storage?.getItem(key)
        return raw ? JSON.parse(raw) : null
    } catch {
        return null
    }
}

function write(storage: StorageLike | null, key: string, value: unknown): void {
    try {
        storage?.setItem(key, JSON.stringify(value))
    } catch {
        // Storage full or blocked: keep working in memory.
    }
}

/** Keeps only known keys with valid values, so old or edited data can't break the app. */
export function sanitizeSettings(raw: unknown): Settings {
    const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
    const d = DEFAULT_SETTINGS
    return {
        theme: THEMES.some(t => t.id === r.theme) ? (r.theme as Settings['theme']) : d.theme,
        reducedMotion: typeof r.reducedMotion === 'boolean' ? r.reducedMotion : d.reducedMotion,
        difficulty:
            r.difficulty === 'custom' || (typeof r.difficulty === 'string' && r.difficulty in DIFFICULTY_PRESETS)
                ? (r.difficulty as Settings['difficulty'])
                : d.difficulty,
        customRules: sanitizeCustomRules(r.customRules),
        skin: typeof r.skin === 'string' && r.skin in SNAKE_SKINS ? (r.skin as Settings['skin']) : d.skin,
        background: typeof r.background === 'string' && r.background in BOARD_BACKGROUNDS ? (r.background as Settings['background']) : d.background,
        font: r.font === 'clean' || r.font === 'mono' || r.font === 'theme' ? r.font : d.font,
        keyBindings: sanitizeBindings(r.keyBindings),
        touchControls: r.touchControls === 'on' || r.touchControls === 'off' || r.touchControls === 'auto' ? r.touchControls : d.touchControls,
        controlScheme: r.controlScheme === 'swipe' || r.controlScheme === 'dpad' ? r.controlScheme : d.controlScheme,
        dpadSize: r.dpadSize === 'sm' || r.dpadSize === 'md' || r.dpadSize === 'lg' ? r.dpadSize : d.dpadSize,
        handedness: r.handedness === 'left' || r.handedness === 'right' ? r.handedness : d.handedness,
        haptics: typeof r.haptics === 'boolean' ? r.haptics : d.haptics,
        soundOn: typeof r.soundOn === 'boolean' ? r.soundOn : d.soundOn,
        volume: typeof r.volume === 'number' && Number.isFinite(r.volume) ? Math.min(1, Math.max(0, r.volume)) : d.volume,
    }
}

export class LocalSettingsStore implements SettingsStore {
    private current: Settings | null = null
    private listeners = new Set<() => void>()

    constructor(private readonly storage: StorageLike | null) {}

    get(): Settings {
        this.current ??= sanitizeSettings(read(this.storage, SETTINGS_KEY))
        return this.current
    }

    set(patch: Partial<Settings>): void {
        this.commit(sanitizeSettings({ ...this.get(), ...patch }))
    }

    reset(): void {
        this.commit({ ...DEFAULT_SETTINGS })
    }

    subscribe(listener: () => void): () => void {
        this.listeners.add(listener)
        return () => this.listeners.delete(listener)
    }

    /** Another tab changed the data: drop the cache and tell the listeners. */
    reload(): void {
        this.current = null
        this.listeners.forEach(l => l())
    }

    private commit(next: Settings) {
        this.current = next
        write(this.storage, SETTINGS_KEY, next)
        this.listeners.forEach(l => l())
    }
}

type ScoreData = Partial<Record<DifficultyId, ScoreEntry[]>>

const DIRECTIONS = new Set(['up', 'down', 'left', 'right'])

/** Keeps a saved recording only if its shape is right; a broken one is dropped (the score stays). */
function cleanRecording(value: unknown): GameRecording | undefined {
    const r = value as GameRecording | null
    if (!r || !Number.isFinite(r.seed) || !Array.isArray(r.inputs)) return undefined
    const ok = r.inputs.every(i => !!i && Number.isInteger(i.tick) && DIRECTIONS.has(i.dir))
    return ok ? { seed: r.seed, inputs: r.inputs.map(i => ({ tick: i.tick, dir: i.dir })) } : undefined
}

function cleanScore(e: ScoreEntry, difficulty: DifficultyId): ScoreEntry {
    const entry: ScoreEntry = { score: e.score, difficulty, at: e.at }
    if (typeof e.clientId === 'string') entry.clientId = e.clientId
    const recording = cleanRecording(e.recording)
    if (recording) entry.recording = recording
    return entry
}

export class LocalScoreRepository implements ScoreRepository {
    private data: ScoreData | null = null
    private listeners = new Set<() => void>()
    private static readonly EMPTY: readonly ScoreEntry[] = []

    constructor(private readonly storage: StorageLike | null) {}

    list(difficulty: DifficultyId): readonly ScoreEntry[] {
        return this.load()[difficulty] ?? LocalScoreRepository.EMPTY
    }

    best(difficulty: DifficultyId): number {
        return this.list(difficulty)[0]?.score ?? 0
    }

    submit(entry: ScoreEntry): SubmitResult {
        const previousBest = this.best(entry.difficulty)
        const data = this.load()
        const next = [...(data[entry.difficulty] ?? []), entry]
            .sort((a, b) => b.score - a.score || a.at - b.at)
            .slice(0, MAX_SCORES_PER_DIFFICULTY)
        this.data = { ...data, [entry.difficulty]: next }
        write(this.storage, SCORES_KEY, this.data)
        this.listeners.forEach(l => l())
        return { isNewBest: entry.score > previousBest, previousBest }
    }

    clear(): void {
        this.data = {}
        write(this.storage, SCORES_KEY, this.data)
        this.listeners.forEach(l => l())
    }

    subscribe(listener: () => void): () => void {
        this.listeners.add(listener)
        return () => this.listeners.delete(listener)
    }

    reload(): void {
        this.data = null
        this.listeners.forEach(l => l())
    }

    private load(): ScoreData {
        if (this.data) return this.data
        const raw = read(this.storage, SCORES_KEY)
        const out: ScoreData = {}
        if (raw && typeof raw === 'object') {
            for (const id of Object.keys(DIFFICULTY_PRESETS) as DifficultyId[]) {
                const list = (raw as Record<string, unknown>)[id]
                if (!Array.isArray(list)) continue
                out[id] = list
                    .filter((e): e is ScoreEntry => !!e && Number.isFinite(e.score) && Number.isFinite(e.at))
                    .map(e => cleanScore(e, id))
                    .sort((a, b) => b.score - a.score || a.at - b.at)
            }
        }
        this.data = out
        return out
    }
}
