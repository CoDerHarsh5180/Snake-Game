"use client"

import { customToConfig, DIFFICULTY_PRESETS, type CustomRules } from "@/lib/engine"
import { SegmentedControl } from "@/components/ui/SegmentedControl"
import type { Difficulty } from "@/lib/storage"

const OPTIONS = [
  ...Object.values(DIFFICULTY_PRESETS).map((p) => ({ value: p.id as string, label: p.label })),
  { value: "custom", label: "Custom" },
]

/** Difficulty = a named GameConfig preset, or Custom (the player's own rules, edited in Settings). */
export function DifficultyPicker({
  value,
  onChange,
  customRules,
  className,
}: {
  value: Difficulty
  onChange: (id: Difficulty) => void
  /** Needed to describe the Custom option. */
  customRules?: CustomRules
  className?: string
}) {
  const c = value === "custom" ? (customRules ? customToConfig(customRules) : null) : DIFFICULTY_PRESETS[value].config
  return (
    <div className={className}>
      <SegmentedControl
        aria-label="Difficulty"
        options={OPTIONS}
        value={value}
        onValueChange={(v) => onChange(v as Difficulty)}
      />
      {c ? (
        <p className="mt-2 font-body text-base text-fg-muted">
          {value === "custom" ? `${c.cols}x${c.rows} · ` : ""}
          {c.tickMs}ms per move · {c.walls === "wrap" ? "walls wrap around" : "solid walls"}
          {c.speedUp.mode !== "off" ? " · speeds up" : ""}
        </p>
      ) : null}
    </div>
  )
}
