import type { Metadata } from "next"
import { SoloGame } from "@/components/features/SoloGame"

export const metadata: Metadata = { title: "Play | Snake" }

export default function SoloPage() {
  return <SoloGame />
}
