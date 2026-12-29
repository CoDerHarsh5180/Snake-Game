import type { OnlineRules } from "@/lib/engine"
import { api } from "./client"

export type PastPlayer = { user_id: string; username: string; place: number; score: number; length: number }
export type PastMatch = { id: string; rules: OnlineRules; duration_ms: number; ended_at: string; players: PastPlayer[] }
export type MatchesPage = { matches: PastMatch[]; page: number; has_next: boolean }

export const matchesApi = {
  /** One page (10) of my finished online matches, newest first. */
  list: (page: number) => api<MatchesPage>(`/matches?page=${page}`),
}
