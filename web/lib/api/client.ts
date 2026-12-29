// Talks to our Express server through one axios instance. Every call sends cookies
// (`withCredentials`), because the login lives in two httpOnly cookies the web app never reads.
// On a 401 a response interceptor asks /auth/refresh for new cookies once and repeats the call.

import axios, { AxiosError } from "axios"

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"

/** An error from the server ({ code, message }), or `network_error` when it can't be reached. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message)
  }
}

// Our own flag on a request, so a request is retried at most once.
declare module "axios" {
  interface InternalAxiosRequestConfig {
    _retried?: boolean
  }
}

const http = axios.create({ baseURL: API_URL, withCredentials: true })

/** Turns any axios failure into an ApiError with the server's code and message. */
function toApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err
  if (err instanceof AxiosError) {
    if (!err.response) return new ApiError(0, "network_error", "Can't reach the server. Check your connection.")
    const error = err.response.data?.error
    if (error?.code) return new ApiError(err.response.status, error.code, error.message)
    return new ApiError(err.response.status, "internal_error", "Something went wrong")
  }
  return new ApiError(0, "internal_error", "Something went wrong")
}

/** ok = new cookies; refused = the login has ended; offline = the server didn't answer properly. */
type RefreshResult = "ok" | "refused" | "offline"

// Several calls may hit a 401 at the same time; they share one refresh.
let refreshing: Promise<RefreshResult> | null = null

export function refreshLogin(): Promise<RefreshResult> {
  refreshing ??= http
    .post("/auth/refresh")
    .then(() => "ok" as const)
    .catch((err) => (err instanceof ApiError && err.status === 401 ? "refused" : "offline"))
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

// These answer 401 for a reason a refresh can't fix (wrong password, no refresh cookie).
const NO_RETRY = new Set([
  "/auth/login",
  "/auth/signup",
  "/auth/refresh",
  "/auth/logout",
  "/auth/verify",
  "/auth/reset-password",
])

http.interceptors.response.use(undefined, async (err) => {
  const config = err instanceof AxiosError ? err.config : undefined
  if (err.response?.status === 401 && config && !config._retried && !NO_RETRY.has(config.url ?? "")) {
    config._retried = true
    if ((await refreshLogin()) === "ok") return http(config)
  }
  throw toApiError(err)
})

type Options = { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown }

/** Calls the server and returns `data` from `{ success: true, data }`. Throws ApiError otherwise. */
export async function api<T>(path: string, { method = "GET", body }: Options = {}): Promise<T> {
  const res = await http.request<{ success: true; data: T }>({ url: path, method, data: body })
  return res.data.data
}
