import type { Metadata } from "next"
import { OnlineScreen } from "@/components/features/OnlineScreen"

export const metadata: Metadata = { title: "Play online | Snake" }

export default function OnlinePage() {
  return <OnlineScreen />
}
