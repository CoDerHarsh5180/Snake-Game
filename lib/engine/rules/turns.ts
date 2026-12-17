import { OPPOSITE, type Direction } from '../types'

/** A real 90° turn: not the same direction, and not a reverse. */
export const isTurn = (from: Direction, to: Direction): boolean => from !== to && OPPOSITE[from] !== to
