// Tiny synthesized sound effects (no audio files). Each sound is a list of short tones; the
// player turns them into oscillator notes. Browsers only allow audio after a user gesture, so the
// AudioContext is created on the first play() (which always follows a key press or tap).

export type SoundId = 'turn' | 'eat' | 'die' | 'tick' | 'go' | 'win'

export interface Tone {
    /** Hz */
    freq: number
    /** Start time in seconds from the sound's start. */
    at: number
    /** Length in seconds. */
    dur: number
    type?: OscillatorType
    /** Loudness 0-1, before the master volume. */
    gain?: number
    /** Slide to this frequency by the end of the tone. */
    slideTo?: number
}

export const SOUNDS: Record<SoundId, Tone[]> = {
    turn: [{ freq: 520, at: 0, dur: 0.035, type: 'square', gain: 0.25 }],
    eat: [
        { freq: 660, at: 0, dur: 0.06, type: 'square', gain: 0.5 },
        { freq: 990, at: 0.06, dur: 0.09, type: 'square', gain: 0.5 },
    ],
    die: [{ freq: 330, at: 0, dur: 0.45, type: 'sawtooth', gain: 0.5, slideTo: 70 }],
    tick: [{ freq: 440, at: 0, dur: 0.07, type: 'triangle', gain: 0.5 }],
    go: [{ freq: 880, at: 0, dur: 0.16, type: 'triangle', gain: 0.55 }],
    win: [
        { freq: 523, at: 0, dur: 0.1, type: 'square', gain: 0.45 },
        { freq: 659, at: 0.1, dur: 0.1, type: 'square', gain: 0.45 },
        { freq: 784, at: 0.2, dur: 0.1, type: 'square', gain: 0.45 },
        { freq: 1047, at: 0.3, dur: 0.22, type: 'square', gain: 0.45 },
    ],
}

export class SoundPlayer {
    private ctx: AudioContext | null = null

    /** Plays a sound. Does nothing when muted, at zero volume, or when audio isn't available. */
    play(id: SoundId, opts: { enabled: boolean; volume: number }): void {
        if (!opts.enabled || opts.volume <= 0) return
        const ctx = this.context()
        if (!ctx) return
        if (ctx.state === 'suspended') void ctx.resume()
        const start = ctx.currentTime
        for (const t of SOUNDS[id]) {
            const osc = ctx.createOscillator()
            const gain = ctx.createGain()
            osc.type = t.type ?? 'square'
            osc.frequency.setValueAtTime(t.freq, start + t.at)
            if (t.slideTo) osc.frequency.exponentialRampToValueAtTime(t.slideTo, start + t.at + t.dur)
            const peak = (t.gain ?? 0.5) * opts.volume * 0.4
            gain.gain.setValueAtTime(0.0001, start + t.at)
            gain.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), start + t.at + 0.005)
            gain.gain.exponentialRampToValueAtTime(0.0001, start + t.at + t.dur)
            osc.connect(gain).connect(ctx.destination)
            osc.start(start + t.at)
            osc.stop(start + t.at + t.dur + 0.02)
        }
    }

    private context(): AudioContext | null {
        if (this.ctx) return this.ctx
        if (typeof window === 'undefined') return null
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!Ctor) return null
        try {
            this.ctx = new Ctor()
        } catch {
            return null
        }
        return this.ctx
    }
}

export const soundPlayer = new SoundPlayer()
