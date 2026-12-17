import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { createGame, DEFAULT_CONFIG, newSeed, step, type GameConfig, type GameState } from '@/lib/engine'
import { DirectionQueue } from '@/lib/input/directionQueue'
import { DEFAULT_KEY_BINDINGS, getKeyAction, type KeyBindings } from '@/lib/input/keyboard'
import { useGameLoop } from './useGameLoop'

interface Options {
    /** The game only runs while active (e.g. once the page has mounted). */
    active?: boolean
    bindings?: KeyBindings
}

/** The local player's snake. One device always controls exactly one snake. */
const LOCAL_PLAYER = 'p1'

/**
 * Runs a single-player game: engine + game loop + keyboard input + pause rules.
 * Pause: Space / Esc / P. Space restarts after game over. Auto-pauses when the
 * tab is hidden or the window loses focus.
 */
export function useSoloGame(config: GameConfig = DEFAULT_CONFIG, options: Options = {}) {
    const { active = true, bindings = DEFAULT_KEY_BINDINGS } = options

    const [game, setGame] = useState<GameState>(() => createGame(config, newSeed()))
    const [paused, setPaused] = useState(false)
    // Source of truth between renders, so two ticks never read a stale state
    const gameRef = useRef(game)
    const [queue] = useState(() => new DirectionQueue())

    const over = game.status === 'over'
    const running = active && !paused && !over

    useGameLoop(
        () => {
            const turn = queue.shift()
            const next = step(gameRef.current, { [LOCAL_PLAYER]: turn })
            gameRef.current = next
            setGame(next)
        },
        game.tickMs,
        running,
    )

    // Turns pressed while paused or after game over are dropped
    useEffect(() => {
        if (!running) queue.clear()
    }, [running, queue])

    const restart = useCallback(() => {
        const g = createGame(config, newSeed())
        gameRef.current = g
        queue.clear()
        setGame(g)
        setPaused(false)
    }, [config, queue])

    const togglePause = useCallback(() => {
        if (gameRef.current.status === 'over') return
        setPaused(p => !p)
    }, [])

    const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
        const action = getKeyAction(e, bindings)
        if (!action) return
        e.preventDefault() // stop Space / arrows from scrolling the page

        if (action === 'primary' && over) return restart()
        if (action === 'pause' || action === 'primary') {
            if (active) togglePause()
            return
        }
        if (!running) return
        const me = gameRef.current.snakes.find(s => s.id === LOCAL_PLAYER)
        if (me) queue.push(action, me.dir)
    })

    useEffect(() => {
        const handler = (e: KeyboardEvent) => onKeyDown(e)
        window.addEventListener('keydown', handler)
        return () => window.removeEventListener('keydown', handler)
    }, [])

    // Auto-pause when the player looks away
    useEffect(() => {
        const pause = () => {
            if (gameRef.current.status === 'running') setPaused(true)
        }
        const onVisibility = () => {
            if (document.hidden) pause()
        }
        window.addEventListener('blur', pause)
        document.addEventListener('visibilitychange', onVisibility)
        return () => {
            window.removeEventListener('blur', pause)
            document.removeEventListener('visibilitychange', onVisibility)
        }
    }, [])

    return { game, paused, running, togglePause, restart }
}
