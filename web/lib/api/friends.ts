import { api } from "./client"

/** `id` is always the other player's user id, which is what every call below takes. */
export type Friend = { id: string; username: string; accepted_at: string }
export type FriendRequest = { id: string; username: string; created_at: string }

export type FriendsPage = { Friends: Friend[]; page: number; has_next: boolean }
export type FriendRequests = { received: FriendRequest[]; sent: FriendRequest[] }

type Done = { message: string }

export const friendsApi = {
  /** One page of friends (10), newest first. */
  list: (page: number) => api<FriendsPage>(`/friends/get-friends?page=${page}`),
  requests: () => api<FriendRequests>("/friends/requests"),
  send: (username: string) => api<Done>("/friends/friend-req", { method: "POST", body: { username } }),
  accept: (id: string) => api<Done>(`/friends/change-status/${id}/accepted`, { method: "PATCH" }),
  decline: (id: string) => api<Done>(`/friends/change-status/${id}/rejected`, { method: "PATCH" }),
  cancel: (id: string) => api<Done>(`/friends/friend-req/${id}`, { method: "DELETE" }),
  remove: (id: string) => api<Done>(`/friends/remove-friend/${id}`, { method: "DELETE" }),
}
