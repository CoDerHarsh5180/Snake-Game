import type { Metadata } from "next"
import { DesignShell } from "./DesignShell"
import { GameSections } from "./GameSections"
import { InteractiveSections } from "./InteractiveSections"
import { LayoutSections } from "./LayoutSections"
import { PrimitiveSections } from "./PrimitiveSections"
import { TokenSections } from "./TokenSections"

export const metadata: Metadata = { title: "Design | Snake" }

/** Style guide: every token and UI component, in every theme. */
export default function DesignPage() {
  return (
    <DesignShell>
      <TokenSections />
      <PrimitiveSections />
      <InteractiveSections />
      <LayoutSections />
      <GameSections />
    </DesignShell>
  )
}
