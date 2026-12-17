import { describe, expect, it } from "vitest"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"

// Components use semantic and game tokens only: no raw palette classes or hex colors.
// app/game/page.tsx is the pre-design-system screen, rebuilt in Phase 2 (remove then).
const LEGACY = new Set(["app/game/page.tsx"])
const ROOT = process.cwd()
const DIRS = ["components", "app"]

const PALETTE =
  /\b(?:bg|text|border|ring|fill|stroke|from|to|via|outline|shadow|divide|accent|caret|decoration)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black)(?:-\d{2,3})?\b/
const HEX = /#[0-9a-fA-F]{3,8}\b/

function files(dir: string): string[] {
  let out: string[] = []
  let entries: string[] = []
  try {
    entries = readdirSync(dir)
  } catch {
    return out
  }
  for (const name of entries) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) out = out.concat(files(full))
    else if (/\.(tsx?|css)$/.test(name)) out.push(full)
  }
  return out
}

describe("design system rules", () => {
  it("has no raw palette classes or hex colors in components/ and app/", () => {
    const offenders: string[] = []
    for (const dir of DIRS) {
      for (const file of files(join(ROOT, dir))) {
        const rel = relative(ROOT, file).replaceAll("\\", "/")
        if (LEGACY.has(rel) || rel === "app/globals.css") continue
        const text = readFileSync(file, "utf8")
        if (PALETTE.test(text) || HEX.test(text)) offenders.push(rel)
      }
    }
    expect(offenders).toEqual([])
  })
})
