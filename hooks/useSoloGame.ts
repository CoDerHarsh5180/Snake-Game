import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { createGame, DEFAULT_CONFIG, newSeed, step, type Direction, type GameConfig, type GameState } from '@/lib/engine'
import { DirectionQueue } from '@/lib/input/directionQueue'
import { DEFAULT_KEY_BINDINGS, getKeyAction, type KeyBindings } from '@/lib/input/keyboard'
import { useCountdown } from './useCountdown'
import { useGameLoop } from './useGameLoop'

/**
 * ready     before the first start (waiting for Space / Start)
 * countdown 3-2-1 after start, resume or restart; the board is frozen
 * running   the game loop is ticking
 * paused    pause menu open
 * over      the snake died
 */
export type SoloPhase = 'ready' | 'countdown' | 'running' | 'paused' | 'over'

interface Options {
    bindings?: KeyBindings
    /** Called once when the game ends, with the final state. */
    onGameOver?: (final: GameState) => void
}

/** The local player's snake. One device always controls exactly one snake. */
const LOCAL_PLAYER = 'p1'

/**
 * Runs a single-player game: engine + game loop + keyboard / D-pad input + pause rules.
 *
 * Keys: arrows / WASD steer. Space starts from `ready`, restarts after game over, and pauses or
 * resumes otherwise; Esc and P pause or resume. A resume (or start, or restart) shows a 3-2-1
 * countdown first. The game auto-pauses when the tab is hidden or the window loses focus.
 */
export function useSoloGame(config: GameConfig = DEFAULT_CONFIG, options: Options = {}) {
    const { bindings = DEFAULT_KEY_BINDINGS, onGameOver } = options

    const [game, setGame] = useState<GameState>(() => createGame(config, newSeed()))
    const [phase, setPhase] = useState<SoloPhase>('ready')
    // Source of truth between renders, so two ticks never read a stale state
    const gameRef = useRef(game)
    const [queue] = useState(() => new DirectionQueue())
    const overRef = useRef(onGameOver)
    useEffect(() => {
        overRef.current = onGameOver
    })

    const countdown = useCountdown({ onDone: () => setPhase('running') })

    useGameLoop(
        () => {
            const turn = queue.shift()
            const next = step(gameRef.current, { [LOCAL_PLAYER]: turn })
            gameRef.current = next
            setGame(next)
            if (next.status === 'over') {
                setPhase('over')
                overRef.current?.(next)
            }
        },
        game.tickMs,
        phase === 'running',
    )

    // Turns pressed while not running are dropped
    useEffect(() => {
        if (phase !== 'running') queue.clear()
    }, [phase, queue])

    const beginCountdown = useCallback(() => {
        setPhase('countdown')
        countdown.start()
    }, [countdown])

    /** From `ready`: start the first game. */
    const start = useCallback(() => {
        if (phase === 'ready') beginCountdown()
    }, [phase, beginCountdown])

    /** A fresh game (new seed), after a countdown. */
    const restart = useCallback(() => {
        const g = createGame(config, newSeed())
        gameRef.current = g
        queue.clear()
        setGame(g)
        beginCountdown()
    }, [config, queue, beginCountdown])

    const pause = useCallback(() => {
        if (phase !== 'running' && phase !== 'countdown') return
        countdown.cancel()
        setPhase('paused')
    }, [phase, countdown])

    const resume = useCallback(() => {
        if (phase === 'paused') beginCountdown()
    }, [phase, beginCountdown])

    /**
     * Steer from any input source (D-pad, swipe). Same queue and no-reverse rule as the keyboard.
     * Returns whether the turn was accepted (so callers can vibrate only for real turns).
     */
    const steer = useCallback(
        (dir: Direction): boolean => {
            if (phase !== 'running') return false
            const me = gameRef.current.snakes.find(s => s.id === LOCAL_PLAYER)
            return me ? queue.push(dir, me.dir) : false
        },
        [phase, queue],
    )

    const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
        const action = getKeyAction(e, bindings)
        if (!action) return
        e.preventDefault() // stop Space / arrows from scrolling the page

        if (action === 'primary') {
            if (phase === 'ready') return start()
            if (phase === 'over') return restart()
        }
        if (action === 'pause' || action === 'primary') {
            if (phase === 'running' || phase === 'countdown') pause()
            else if (phase === 'paused') resume()
            return
        }
        steer(action)
    })

    useEffect(() => {
        const handler = (e: KeyboardEvent) => onKeyDown(e)
        window.addEventListener('keydown', handler)
        return () => window.removeEventListener('keydown', handler)
    }, [])

    // Auto-pause when the player looks away
    const autoPause = useEffectEvent(() => pause())
    useEffect(() => {
        const onBlur = () => autoPause()
        const onVisibility = () => {
            if (document.hidden) autoPause()
        }
        window.addEventListener('blur', onBlur)
        document.addEventListener('visibilitychange', onVisibility)
        return () => {
            window.removeEventListener('blur', onBlur)
            document.removeEventListener('visibilitychange', onVisibility)
        }
    }, [])

    return { game, phase, countdown: countdown.value, start, restart, pause, resume, steer }
}
