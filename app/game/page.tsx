'use client'

import { useState, useEffect } from 'react'
import { DEFAULT_CONFIG } from '@/lib/engine'
import { useSoloGame } from '@/hooks/useSoloGame'

// Temporary: the canvas renderer (phase 2) will size cells to fit the screen.
const CELL_PX = 10

function GamePage(){
    // Show the board only after mounting on the client (food position is random,
    // so server and client renders would otherwise differ).
    const [mounted, setMounted] = useState(false)
    useEffect(() => {
        const t = setTimeout(() => setMounted(true), 200)
        return () => clearTimeout(t)
    }, [])

    const { game, paused, togglePause, restart } = useSoloGame(DEFAULT_CONFIG, { active: mounted })
    const player = game.snakes[0]
    const gameOver = game.status === 'over'

    if(!mounted) return <div>Loading...</div>
    return (
        <div className='flex justify-center items-center w-full h-screen flex-col'>
            <div
                className='bg-amber-950 relative'
                style={{ width: game.config.cols * CELL_PX, height: game.config.rows * CELL_PX }}>
                {game.food.map((f, idx) => (
                    <div key={`food-${idx}`} className='absolute bg-amber-100' style={{
                        width: CELL_PX,
                        height: CELL_PX,
                        top: f.y * CELL_PX,
                        left: f.x * CELL_PX
                    }}></div>
                ))}
                {player.body.map((pos, idx)=>(
                    <div key={idx} className='absolute bg-blue-400 border border-white box-border' style={{
                        width: CELL_PX,
                        height: CELL_PX,
                        top: pos.y * CELL_PX,
                        left: pos.x * CELL_PX
                    }}></div>
                ))}
            </div>
            <div className='text-xl text-fg'>score:{player.score}</div>
            <button
                className='border p-2 text-xl bg-white text-black'
                onClick={(e)=>{
                    togglePause()
                    // Focus rule: don't keep focus, or arrow keys would be ignored by the game
                    e.currentTarget.blur()
                }}
                disabled={gameOver}>
                    {paused ? 'Resume' : 'Pause'}
            </button>

            {gameOver && (
                <div className='inset-0 fixed w-full h-full flex items-center justify-center flex-col'>
                    <div className='p-10 max-w-1/3 max-h-1/2 border bg-green-500'>
                        <div>Your Final Score is: {player.score}</div>
                        <button onClick={restart} className='p-3 text-2xl text-amber-50 bg-amber-900'>Play Again</button>
                    </div>
                </div>
            )}
        </div>
    )
}

export default GamePage
