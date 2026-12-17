"use client"

import { MotionConfig } from "motion/react"

/**
 * Root Motion config. "user" follows the OS setting; the in-app reduced-motion setting
 * (via SettingsStore, wired up in Phase 2) forces "always".
 */
export function MotionProvider({
  reducedMotion = false,
  children,
}: {
  reducedMotion?: boolean
  children: React.ReactNode
}) {
  return (
    <MotionConfig reducedMotion={reducedMotion ? "always" : "user"}>{children}</MotionConfig>
  )
}
