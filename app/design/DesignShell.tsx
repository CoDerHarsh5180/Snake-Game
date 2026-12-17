"use client"

import { useEffect, useState } from "react"
import { MotionConfig } from "motion/react"
import { Button } from "@/components/ui/Button"
import { Stack } from "@/components/ui/Stack"
import { DEFAULT_THEME, THEMES, themeClassName, type ThemeId } from "@/lib/themes"

/**
 * Style-guide wrapper. Theme and reduced motion are page-local previews here, not player
 * settings (those go through SettingsStore from Phase 2).
 */
export function DesignShell({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeId>(DEFAULT_THEME)
  const [reduced, setReduced] = useState(false)

  // Set on <html> (not a wrapper) so portaled overlays (dialogs, menus, toasts) get the preview too.
  useEffect(() => {
    const root = document.documentElement
    const prevTheme = root.dataset.theme
    const prevClass = themeClassName(prevTheme ?? DEFAULT_THEME)
    if (prevClass) root.classList.remove(prevClass)
    root.dataset.theme = theme
    const cls = themeClassName(theme)
    if (cls) root.classList.add(cls)
    return () => {
      if (cls) root.classList.remove(cls)
      root.dataset.theme = prevTheme
      if (prevClass) root.classList.add(prevClass)
    }
  }, [theme])

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = String(reduced)
    return () => {
      delete document.documentElement.dataset.reducedMotion
    }
  }, [reduced])

  return (
    <MotionConfig reducedMotion={reduced ? "always" : "user"}>
      <div className="min-h-screen bg-surface text-fg">
        <header className="sticky top-0 z-hud bg-surface border-b-2 border-border">
          <Stack direction="row" align="center" justify="between" wrap gap={3} className="mx-auto max-w-5xl px-4 py-3">
            <h1 className="font-display text-sm uppercase text-accent">Design</h1>
            <Stack direction="row" align="center" wrap gap={2}>
              {THEMES.map((t) => (
                <Button
                  key={t.id}
                  size="sm"
                  variant={t.id === theme ? "primary" : "secondary"}
                  aria-pressed={t.id === theme}
                  onClick={() => setTheme(t.id)}
                >
                  {t.name}
                </Button>
              ))}
              <Button size="sm" variant={reduced ? "primary" : "secondary"} aria-pressed={reduced} onClick={() => setReduced((r) => !r)}>
                Reduced motion
              </Button>
            </Stack>
          </Stack>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-8 flex flex-col gap-12">{children}</main>
      </div>
    </MotionConfig>
  )
}
