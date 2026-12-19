import type { ErrorRequestHandler, RequestHandler } from 'express'

// Every error response has this shape:
//   { "success": false, "error": { "code": "username_taken", "message": "That username is taken" } }
// `code` is for the web app's code to check; `message` is safe to show to the player.

/** Throw this in a route for an error the player may see. */
export class AppError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

// No route matched the URL.
export const notFound: RequestHandler = (req, _res, next) => {
  next(new AppError(404, 'not_found', `No route for ${req.method} ${req.path}`))
}

// Express sends every thrown error here (it is recognized by its 4 parameters).
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  // Our own errors: send them as they are.
  if (err instanceof AppError) {
    res.status(err.status).json({ success: false, error: { code: err.code, message: err.message } })
    return
  }

  // Bad JSON in the request body (thrown by express.json()).
  if (err.type === 'entity.parse.failed') {
    res.status(400).json({ success: false, error: { code: 'invalid_json', message: 'Request body is not valid JSON' } })
    return
  }

  // Anything else is a bug: log the details, but never send them to the client.
  console.error(err)
  res.status(500).json({ success: false, error: { code: 'internal_error', message: 'Something went wrong' } })
}
