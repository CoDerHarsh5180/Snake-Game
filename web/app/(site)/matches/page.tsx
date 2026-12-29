import type { Metadata } from "next"
import { MatchHistory } from "@/components/features/MatchHistory"

export const metadata: Metadata = { title: "Match history | Snake" }

export default function MatchesPage() {
  return <MatchHistory />
}
