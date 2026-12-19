/** Registry of themes. Each id matches a [data-theme="id"] block in styles/themes/. */
export type ThemeDef = {
  id: string
  name: string
  colorScheme: "dark" | "light"
}

export const THEMES = [
  { id: "arcade", name: "Retro Arcade", colorScheme: "dark" },
  { id: "neon-synthwave", name: "Neon Synthwave", colorScheme: "dark" },
] as const satisfies readonly ThemeDef[]

export type ThemeId = (typeof THEMES)[number]["id"]

export const DEFAULT_THEME: ThemeId = "arcade"

export function getTheme(id: string): ThemeDef {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]
}

/** Radix Colors scopes its dark scales to `.dark-theme`; <html> must carry it for dark themes. */
export function themeClassName(id: string): string {
  return getTheme(id).colorScheme === "dark" ? "dark-theme" : ""
}
