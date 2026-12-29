import { DEFAULT_CONFIG, createGame, step, type GameConfig } from '@web/lib/engine'
import { DirectionQueue } from '@web/lib/input/directionQueue'
import { expect, it } from 'vitest'

// The rules themselves are tested in web/lib/engine. This checks that the server can use them.
it('runs a two-player game on the server', () => {
  const config: GameConfig = { ...DEFAULT_CONFIG, players: 2, winCondition: { type: 'lastAlive' } }
  const game = createGame(config, 1)
  const turns = new DirectionQueue()
  expect(turns.push('down', game.snakes[0].dir)).toBe(true)

  const next = step(game, { p1: turns.shift() })
  expect(next.tick).toBe(1)
  expect(next.snakes.map((s) => s.id)).toEqual(['p1', 'p2'])
  expect(next.snakes[0].dir).toBe('down')
})
