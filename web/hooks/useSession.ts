import { useEffect, useSyncExternalStore } from "react"
import { LOADING, sessionStore } from "@/lib/api/session"

const subscribe = (l: () => void) => sessionStore.subscribe(l)
const getSession = () => sessionStore.get()
const serverSession = () => LOADING

/** Who is logged in. "loading" on the server and until the first /auth/me answers. */
export function useSession() {
  const session = useSyncExternalStore(subscribe, getSession, serverSession)
  useEffect(() => sessionStore.load(), [])
  return session
}
