// Who is logged in, shared by every screen. A tiny store (like SettingsStore) so React reads it
// through useSyncExternalStore. The cookies are the real login; this only remembers the answer.

import { authApi, type LoginInput, type SignupInput, type User } from "./auth"
import { ApiError } from "./client"

export type Session =
  | { status: "loading" }
  | { status: "guest" }
  | { status: "user"; user: User }

export const LOADING: Session = { status: "loading" }
const GUEST: Session = { status: "guest" }

let session: Session = LOADING
let started = false
const listeners = new Set<() => void>()

function set(next: Session) {
  session = next
  listeners.forEach((l) => l())
}

export const sessionStore = {
  get: () => session,
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },

  /** Asks the server once per page load. A guest (or an offline server) just plays locally. */
  load() {
    if (started) return
    started = true
    authApi
      .me()
      .then((user) => set({ status: "user", user }))
      .catch(() => set(GUEST))
  },

  async login(input: LoginInput) {
    set({ status: "user", user: await authApi.login(input) })
  },

  async signup(input: SignupInput) {
    set({ status: "user", user: await authApi.signup(input) })
  },

  /** `everywhere` also ends the sessions on the player's other devices. */
  async logout(everywhere = false) {
    try {
      await (everywhere ? authApi.logoutAll() : authApi.logout())
    } catch (err) {
      // Already logged out on the server: fine. Anything else (offline): tell the player.
      if (!(err instanceof ApiError && err.status === 401)) throw err
    }
    set(GUEST)
  },
}
