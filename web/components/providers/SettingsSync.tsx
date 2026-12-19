"use client"

import { useEffect, useSyncExternalStore } from "react"
import { usePathname } from "next/navigation"
import { useSettings } from "@/hooks/useSettings"
import { themeClassName, THEMES } from "@/lib/themes"

/**
 * Applies saved settings to <html>: theme (data-theme + Radix dark class), font and reduced motion.
 * The inline boot script already did this before first paint; this keeps it in step when the
 * player changes a setting. The /design page has its own preview switcher, so it is left alone.
 */
export function SettingsSync() {
  const { settings } = useSettings()
  const pathname = usePathname()
  // False while hydrating (settings are still the server defaults), true afterwards. Without this
  // the defaults would briefly overwrite the theme the boot script applied.
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
  const skip = pathname.startsWith("/design") || !hydrated

  useEffect(() => {
    if (skip) return
    const root = document.documentElement
    root.dataset.theme = settings.theme
    // Radix Colors needs "dark-theme" on <html> for dark themes. Several themes share the class,
    // so remove every theme class first and then add the active one's.
    for (const t of THEMES) {
      const cls = themeClassName(t.id)
      if (cls) root.classList.remove(cls)
    }
    const active = themeClassName(settings.theme)
    if (active) root.classList.add(active)
    root.dataset.reducedMotion = String(settings.reducedMotion)
    if (settings.font === "theme") delete root.dataset.font
    else root.dataset.font = settings.font
  }, [settings.theme, settings.reducedMotion, settings.font, skip])

  return null
}
