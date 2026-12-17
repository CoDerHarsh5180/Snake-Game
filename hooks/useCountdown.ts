import { useCallback, useEffect, useRef, useState } from 'react'

interface Options {
    /** Number to start from (default 3). */
    from?: number
    /** Time each number stays on screen, in ms. */
    stepMs?: number
    onDone?: () => void
}

/**
 * 3-2-1 countdown. `value` is the number to show, or null when idle. Call `start()` after a
 * game starts or resumes; `onDone` fires when it reaches zero. `cancel()` stops it silently.
 */
export function useCountdown({ from = 3, stepMs = 700, onDone }: Options = {}) {
    const [value, setValue] = useState<number | null>(null)
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
    const done = useRef(onDone)

    useEffect(() => {
        done.current = onDone
    })

    const clear = useCallback(() => {
        if (timer.current) clearTimeout(timer.current)
        timer.current = null
    }, [])

    const start = useCallback(() => {
        clear()
        let n = from
        const tick = () => {
            if (n <= 0) {
                timer.current = null
                setValue(null)
                done.current?.()
                return
            }
            setValue(n)
            n -= 1
            timer.current = setTimeout(tick, stepMs)
        }
        tick()
    }, [clear, from, stepMs])

    const cancel = useCallback(() => {
        clear()
        setValue(null)
    }, [clear])

    useEffect(() => clear, [clear])

    return { value, counting: value !== null, start, cancel }
}
