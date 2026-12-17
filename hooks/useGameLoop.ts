import { useEffect, useEffectEvent } from 'react'

/**
 * Calls `onTick` every `tickMs` while `running` is true. Restarts the timer when
 * tickMs changes (speed-up). `onTick` always sees the latest props and state.
 */
export function useGameLoop(onTick: () => void, tickMs: number, running: boolean): void {
    const tick = useEffectEvent(onTick)

    useEffect(() => {
        if (!running) return
        const id = setInterval(() => tick(), tickMs)
        return () => clearInterval(id)
    }, [running, tickMs])
}
