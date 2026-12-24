import type { Metadata } from "next"
import { FriendsScreen } from "@/components/features/FriendsScreen"

export const metadata: Metadata = { title: "Friends | Snake" }

export default function FriendsPage() {
  return <FriendsScreen />
}
