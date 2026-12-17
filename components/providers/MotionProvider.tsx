"use client"

import { MotionConfig } from "motion/react"
import { useSettings } from "@/hooks/useSettings"

/**
 * Root Motion config. "user" follows the OS setting; the in-app reduced-motion setting
 * (saved in SettingsStore) forces "always".
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useSettings()
  return (
    <MotionConfig reducedMotion={settings.reducedMotion ? "always" : "user"}>{children}</MotionConfig>
  )
}
