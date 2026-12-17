"use client"

import { DIFFICULTY_PRESETS, type DifficultyId } from "@/lib/engine"
import { SegmentedControl } from "@/components/ui/SegmentedControl"

const OPTIONS = Object.values(DIFFICULTY_PRESETS).map((p) => ({ value: p.id, label: p.label }))

/** Difficulty = a named GameConfig preset. A "Custom" option arrives with the rules form (Phase 3). */
export function DifficultyPicker({
  value,
  onChange,
  className,
}: {
  value: DifficultyId
  onChange: (id: DifficultyId) => void
  className?: string
}) {
  const c = DIFFICULTY_PRESETS[value].config
  return (
    <div className={className}>
      <SegmentedControl
        aria-label="Difficulty"
        options={OPTIONS}
        value={value}
        onValueChange={(v) => onChange(v as DifficultyId)}
      />
      <p className="mt-2 font-body text-base text-fg-muted">
        {c.tickMs}ms per move · {c.walls === "wrap" ? "walls wrap around" : "solid walls"}
        {c.speedUp.mode !== "off" ? " · speeds up" : ""}
      </p>
    </div>
  )
}
