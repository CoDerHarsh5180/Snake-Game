import { useCallback, useEffect, useState } from "react"
import { ApiError } from "@/lib/api/client"
import { friendsApi, type FriendRequests, type FriendsPage } from "@/lib/api/friends"

type Data = { friends: FriendsPage; requests: FriendRequests }

/** The logged-in player's friends (one page at a time) and pending requests. */
export function useFriends() {
  const [page, setPage] = useState(1)
  const [version, setVersion] = useState(0) // bumped to load again
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let stale = false // a newer load started, or the screen closed
    Promise.all([friendsApi.list(page), friendsApi.requests()])
      .then(([friends, requests]) => {
        if (stale) return
        // The last friend on this page was removed: show the page before it.
        if (friends.Friends.length === 0 && page > 1) return setPage(page - 1)
        setData({ friends, requests })
        setError(null)
      })
      .catch((err) => {
        if (!stale) setError(err instanceof ApiError ? err.message : "Something went wrong")
      })
    return () => {
      stale = true
    }
  }, [page, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return { data, error, page, setPage, reload }
}
