import type { Metadata } from "next"
import { LocalLeaderboard } from "@/components/features/LocalLeaderboard"

export const metadata: Metadata = { title: "Leaderboard | Snake" }

export default function LeaderboardPage() {
  return <LocalLeaderboard />
}
