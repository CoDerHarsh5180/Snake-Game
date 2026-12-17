'use client'

import { useState, useEffect, useRef } from 'react'
import Board from '../Classes/Board'
import type { Direction } from '@/types/commonTypes'

const w = 400
const h = 400
const TICK_RATE = 100 // Move snake every 100ms
const MAX_QUEUED_TURNS = 2

const KEY_DIRECTIONS: Record<string, Direction> = {
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
}

function GamePage(){
    const [board, setBoard] = useState(() => new Board(w, h))

    const player = board.player
    const food = board.food

    const [score, setScore] = useState(board.score)
    const [snakePosArray, setSnakePosArray] = useState(() => [...player.pos])
    const [foodLoc, setFoodLoc] = useState(() => ({ ...food.loc }))
    const [mounted, setMounted] = useState(false)
    const [gameOver, setGameOver] = useState(false)
    const [pause, setPause] = useState(false)

    // Direction applied on the last tick, plus turns pressed since then.
    // Queuing turns means fast presses (e.g. Up then Left) aren't lost.
    const currentDir = useRef<Direction>(player.dir)
    const dirQueue = useRef<Direction[]>([])
    // True only while the game loop is running; keys are ignored when paused or game over
    const acceptingInput = useRef(false)

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const next = KEY_DIRECTIONS[e.key]
            if (!next) return
            e.preventDefault()
            if (!acceptingInput.current) return

            const queue = dirQueue.current
            const last = queue.length ? queue[queue.length - 1] : currentDir.current
            // Only allow 90° turns: no reversing, no repeating the current direction
            const isTurn = next[0] !== 0 ? last[0] === 0 : last[1] === 0
            if (isTurn && queue.length < MAX_QUEUED_TURNS) queue.push(next)
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [])

    // Show the board only after mounting on the client (food position is random,
    // so server and client renders would otherwise differ).
    useEffect(() => {
        const t = setTimeout(() => setMounted(true), 200)
        return () => clearTimeout(t)
    }, [])

    useEffect(() => {
        if (gameOver || pause) return // no interval while paused or after game over

        acceptingInput.current = true
        const id = setInterval(() => {
            const next = dirQueue.current.shift()
            if (next) player.dir = next
            currentDir.current = player.dir

            player.move()
            board.IncrementScore()

            if (player.gameOver()) {
                clearInterval(id)
                setGameOver(true) // keep the old board so the final score stays visible
                return
            }
            setSnakePosArray([...player.pos])
            setFoodLoc({ ...food.loc })
            setScore(board.score)
        }, TICK_RATE)

        // Runs on pause, game over, restart, or unmount: stop the loop,
        // stop listening to keys, and drop any turns that were queued.
        return () => {
            clearInterval(id)
            acceptingInput.current = false
            dirQueue.current = []
        }
    }, [gameOver, pause, board, player, food])

    const restart = () => {
        const b = new Board(w, h)
        currentDir.current = b.player.dir
        dirQueue.current = []
        setBoard(b)
        setSnakePosArray([...b.player.pos])
        setFoodLoc({ ...b.food.loc })
        setScore(0)
        setPause(false)
        setGameOver(false)
    }

    if(!mounted) return <div>Loading...</div>
    return (
        <div className='flex justify-center items-center w-full h-screen flex-col'>
            <div className='w-[400px] h-[400px] bg-amber-950 relative'>
                <div className='w-[10px] h-[10px] absolute bg-amber-100' style={{
                    top: foodLoc.y,
                    left: foodLoc.x
                }}></div>
                {snakePosArray.map((pos, idx)=>(
                    <div key={idx} className='w-[10px] h-[10px] absolute bg-blue-400 border border-white box-border' style={{
                        top: pos.y,
                        left: pos.x
                    }}></div>
                ))}
            </div>
            <div className='text-xl text-foreground'>score:{score}</div>
            <button
                className='border p-2 text-xl bg-white text-black'
                onClick={()=>{setPause(prev=>!prev)}}
                disabled={gameOver}>
                    {pause ? 'Resume' : 'Pause'}
            </button>

            {gameOver && (
                <div className='inset-0 fixed w-full h-full flex items-center justify-center flex-col'>
                    <div className='p-10 max-w-1/3 max-h-1/2 border bg-green-500'>
                        <div>Your Final Score is: {score}</div>
                        <button onClick={restart} className='p-3 text-2xl text-amber-50 bg-amber-900'>Play Again</button>
                    </div>
                </div>
            )}
        </div>
    )
}

export default GamePage
