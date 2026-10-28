'use client'

import { redirect } from 'next/navigation'
import React, { useCallback } from 'react'
import { useState, useEffect, useRef } from 'react'
import Board from '../Classes/Board'
function page(){
    
    
    const w = 400
    const h = 400
    
    const [board, setBoard] = useState(new Board(w, h))
    
    const player = board.player
    const food = board.food

    const [score, setScore] = useState(board.score)
    const [snakePosArray, setSnakePosArray] = useState(player.pos)
    const [foodLoc, setFoodLoc] = useState(food.loc)
    const [mounted, setMounted] = useState(false)
    const [gameOver, setGameOver] = useState(player.gameOver())
    const [pause, setPause] = useState(false)

    const dir = useRef(player.dir)
    const handleKeyDown = (e : KeyboardEvent)=>{
        let ArrowKey = true
        switch(e.key){
            case 'ArrowUp':
                if(player.dir[0] !=0)dir.current = [0,-1]
                break;
            case 'ArrowDown':
                if(player.dir[0] !=0)dir.current = [0,1]
                break
            case 'ArrowLeft':
                if(player.dir[1] !=0)dir.current = [-1,0]
                break
            case 'ArrowRight':
                if(player.dir[1] !=0)dir.current = [1,0]
                break;
            default:
                ArrowKey=false;
                break;
        }
        if(ArrowKey) e.preventDefault()
    }
   
    
    useEffect(()=>{
        food.setNewPosition()
        setFoodLoc(prev=>food.loc)
        setTimeout(()=>{setMounted(true)}, 200)
        setScore(prev=>board.score)
        const interval = setInterval(()=>{
            if(!gameOver && !pause){
                player.dir = dir.current
                player.move()
                board.IncrementScore()
                if(!gameOver) setSnakePosArray(prev=>[...player.pos])
                setFoodLoc(prev=>food.loc)
                setScore(prev=>board.score)
                setGameOver(prev=>player.gameOver())
            }
            else{
                clearInterval(interval)
                if(gameOver) {
                    setBoard(()=>new Board(w, h))
                    dir.current = [1,0]
                }
            }
            if(pause) clearInterval(interval)
        }, 100)

        return ()=>clearInterval(interval)
    }, [gameOver, pause])
     useEffect(()=>{
        window.addEventListener('keydown', handleKeyDown)

        return ()=>window.removeEventListener('keydown', handleKeyDown)
    }, [board])
    if(!mounted) return <div>{!gameOver && (<div>Loading...</div> )}</div>
    return (
        <div className='flex justify-center items-center w-full h-screen flex-col'>
            <div className={`w-[400px] h-[400px] bg-amber-950 relative`}> 
                <div className={`w-[10px] h-[10px] absolute bg-amber-100`} style={{
                    top:(`${foodLoc.y}`).toString()+'px',
                    left:(`${foodLoc.x}`).toString()+'px'

                }}></div>
                {snakePosArray.map((pos, idx)=>{
                    return(
                        <div key={idx} className={`w-[10px] h-[10px] absolute bg-blue-400 border border-white border-box`} style={{
                            top: (`${pos.y}`).toString() + 'px',
                            left : (`${pos.x}`).toString() + 'px'
                        }}></div>
                    )
                })}
            </div>
            <div className='text-xl text-white'>score:{score}</div>
            <button 
                className='border p-2 text-xl bg-white text-black' 
                onClick={()=>{setPause(prev=>!prev)}}
                disabled={gameOver}>
                    {pause? ( <div>Resume</div> ): ( <div>Pause</div> )}
            </button>

            {gameOver && (
                <div className=' inset-0 fixed w-full h-full flex items-center justify-center flex-col'>
                    <div className='p-10 max-w-1/3 max-h-1/2 border bg-green-500'>
                        <div>Your Final Score is: {score}</div>
                        <button onClick={()=>{setGameOver(false)}} className='p-3 text-2xl text-amber-50 bg-amber-900 '>Play Again</button>
                    </div>
                </div>
            )}
        </div>


    )
}

export default page