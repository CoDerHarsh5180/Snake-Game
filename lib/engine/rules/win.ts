import type { GameState, SnakeState } from '../types'

function topScorers(snakes: SnakeState[]): string[] {
    if (snakes.length === 0) return []
    const best = Math.max(...snakes.map(s => s.score))
    return snakes.filter(s => s.score === best).map(s => s.id)
}

/** Ends the game if the win condition is met, or if every snake is out. */
export function checkGameOver(state: GameState): GameState {
    const { config, snakes } = state
    const alive = snakes.filter(s => s.alive)
    const win = config.winCondition
    const multiplayer = config.players > 1

    let winners: string[] | null = null

    if (win.type === 'targetScore') {
        const reached = snakes.filter(s => s.score >= win.score)
        if (reached.length > 0) winners = topScorers(reached)
    } else if (win.type === 'timeLimit') {
        if (state.elapsedMs >= win.ms) winners = topScorers(snakes)
    } else if (win.type === 'lastAlive') {
        if (alive.length <= 1) winners = alive.map(s => s.id)
    }

    // Nobody left on the board
    if (winners === null && alive.length === 0) {
        winners = multiplayer ? topScorers(snakes) : []
    }

    if (winners === null) return state
    return { ...state, status: 'over', winners }
}
