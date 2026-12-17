import { DIRECTION_VECTORS, OPPOSITE, type Cell, type Direction, type GameState } from "@/lib/engine"

const DIRS: Direction[] = ["up", "right", "down", "left"]

/**
 * A simple bot that plays the demo board on /design (style guide only, not game logic).
 * It picks the safe move that heads toward the nearest food, and avoids moves that
 * trap it in a pocket smaller than its own body.
 */
export function demoBotMove(state: GameState): Direction | undefined {
  const snake = state.snakes[0]
  const { cols, rows, walls } = state.config
  const head = snake.body[0]
  // The tail cell frees up when we move (unless growing), so it isn't blocking.
  const blocked = new Set(snake.body.slice(0, snake.pendingGrowth > 0 ? undefined : -1).map((c) => `${c.x},${c.y}`))

  const next = (c: Cell, d: Direction): Cell | null => {
    const v = DIRECTION_VECTORS[d]
    let x = c.x + v.x
    let y = c.y + v.y
    if (walls === "wrap") {
      x = (x + cols) % cols
      y = (y + rows) % rows
    } else if (x < 0 || y < 0 || x >= cols || y >= rows) return null
    return { x, y }
  }

  const area = (start: Cell): number => {
    const seen = new Set<string>([`${start.x},${start.y}`])
    const queue = [start]
    while (queue.length && seen.size < snake.body.length * 3) {
      const c = queue.shift()!
      for (const d of DIRS) {
        const n = next(c, d)
        const key = n && `${n.x},${n.y}`
        if (n && key && !blocked.has(key) && !seen.has(key)) {
          seen.add(key)
          queue.push(n)
        }
      }
    }
    return seen.size
  }

  const target = [...state.food].sort(
    (a, b) => Math.abs(a.x - head.x) + Math.abs(a.y - head.y) - (Math.abs(b.x - head.x) + Math.abs(b.y - head.y)),
  )[0]

  const options = DIRS.filter((d) => d !== OPPOSITE[snake.dir])
    .map((d) => ({ d, cell: next(head, d) }))
    .filter((o): o is { d: Direction; cell: Cell } => o.cell !== null && !blocked.has(`${o.cell.x},${o.cell.y}`))
    .map((o) => ({
      ...o,
      room: area(o.cell),
      dist: target ? Math.abs(target.x - o.cell.x) + Math.abs(target.y - o.cell.y) : 0,
      straight: o.d === snake.dir ? 0 : 0.5,
    }))

  if (options.length === 0) return undefined
  const roomy = options.filter((o) => o.room >= Math.min(snake.body.length * 3, 12))
  const pool = roomy.length ? roomy : options.sort((a, b) => b.room - a.room).slice(0, 1)
  return pool.sort((a, b) => a.dist + a.straight - (b.dist + b.straight))[0].d
}
