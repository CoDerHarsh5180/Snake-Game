import { useCallback } from 'react'
import { soundPlayer, type SoundId } from '@/lib/audio/sounds'
import { useSettings } from './useSettings'

/** Sound effects and vibration, each following the player's settings. */
export function useFeedback() {
    const { settings } = useSettings()
    const { soundOn, volume, haptics } = settings

    const sound = useCallback(
        (id: SoundId) => soundPlayer.play(id, { enabled: soundOn, volume }),
        [soundOn, volume],
    )

    /** Short vibration (Android only; other browsers ignore it). */
    const vibrate = useCallback(
        (ms: number | number[]) => {
            if (haptics && typeof navigator !== 'undefined') navigator.vibrate?.(ms)
        },
        [haptics],
    )

    return { sound, vibrate }
}
