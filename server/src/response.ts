import type { Response } from 'express'

// Every successful response has this shape:
//   { "success": true, "data": ... }
export function sendOk(res: Response, data: unknown, status = 200) {
  res.status(status).json({ success: true, data })
}
