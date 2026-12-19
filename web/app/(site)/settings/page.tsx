import type { Metadata } from "next"
import { SettingsScreen } from "@/components/features/SettingsScreen"

export const metadata: Metadata = { title: "Settings | Snake" }

export default function SettingsPage() {
  return <SettingsScreen />
}
