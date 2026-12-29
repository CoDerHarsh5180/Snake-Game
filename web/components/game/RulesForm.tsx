"use client"

import { CUSTOM_LIMITS, maxStartLength, type CustomRules, type CustomWin, type SpeedUpMode } from "@/lib/engine"
import { Label } from "@/components/ui/Label"
import { SegmentedControl } from "@/components/ui/SegmentedControl"
import { Slider } from "@/components/ui/Slider"
import { cn } from "@/components/ui/cn"

const WALLS = [
  { value: "solid", label: "Solid" },
  { value: "wrap", label: "Wrap" },
]
const SPEED_UP = [
  { value: "off", label: "Off" },
  { value: "perFood", label: "Per food" },
  { value: "overTime", label: "Over time" },
]
const FOOD = [
  { value: "auto", label: "Auto" },
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "5", label: "5" },
  { value: "8", label: "8" },
]
const GOALS = [
  { value: "targetScore", label: "Target score" },
  { value: "timeLimit", label: "Time limit" },
]

/** A labelled form row with an optional hint. */
export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>
      {children}
      {hint ? <span className="font-body text-sm text-fg-muted">{hint}</span> : null}
    </div>
  )
}

/** Every Custom rule (a GameConfig preset the player builds). Values are clamped to what the engine allows. */
export function RulesForm({
  rules,
  onChange,
  noGoalLabel = "None",
  className,
}: {
  rules: CustomRules
  onChange: (next: CustomRules) => void
  /** What "no goal" is called: online it means the last snake alive wins. */
  noGoalLabel?: string
  className?: string
}) {
  const set = (patch: Partial<CustomRules>) => onChange({ ...rules, ...patch })
  const maxLen = maxStartLength(rules.cols, rules.rows)
  const L = CUSTOM_LIMITS

  return (
    <div className={cn("grid grid-cols-1 gap-5 sm:grid-cols-2", className)}>
      <Field label={`Board width: ${rules.cols}`}>
        <Slider label="Board width" min={L.size.min} max={L.size.max} value={rules.cols} onValueChange={(cols) => set({ cols })} />
      </Field>
      <Field label={`Board height: ${rules.rows}`}>
        <Slider label="Board height" min={L.size.min} max={L.size.max} value={rules.rows} onValueChange={(rows) => set({ rows })} />
      </Field>
      <Field label={`Time per move: ${rules.tickMs}ms`} hint="Lower is faster.">
        <Slider
          label="Time per move"
          min={L.tickMs.min}
          max={L.tickMs.max}
          step={L.tickMs.step}
          value={rules.tickMs}
          onValueChange={(tickMs) => set({ tickMs })}
        />
      </Field>
      <Field label={`Start length: ${rules.startLength}`} hint={`Up to ${maxLen} on this board.`}>
        <Slider
          label="Start length"
          min={1}
          max={Math.max(2, maxLen)}
          value={rules.startLength}
          disabled={maxLen <= 1}
          onValueChange={(startLength) => set({ startLength })}
        />
      </Field>
      <Field label="Walls" hint={rules.walls === "wrap" ? "Come out the other side." : "Hitting a wall kills you."}>
        <SegmentedControl aria-label="Walls" options={WALLS} value={rules.walls} onValueChange={(v) => set({ walls: v as CustomRules["walls"] })} />
      </Field>
      <Field label="Speeds up">
        <SegmentedControl aria-label="Speeds up" options={SPEED_UP} value={rules.speedUp} onValueChange={(v) => set({ speedUp: v as SpeedUpMode })} />
      </Field>
      <Field label="Food on the board">
        <SegmentedControl
          aria-label="Food on the board"
          options={FOOD}
          value={String(rules.foodCount)}
          onValueChange={(v) => set({ foodCount: v === "auto" ? "auto" : Number(v) })}
        />
      </Field>
      <Field label="Goal">
        <SegmentedControl
          aria-label="Goal"
          options={[{ value: "none", label: noGoalLabel }, ...GOALS]}
          value={rules.win}
          onValueChange={(win) => set({ win: win as CustomWin, winValue: win === "timeLimit" ? 120 : 20 })}
        />
      </Field>
      {rules.win !== "none" ? (
        <Field label={rules.win === "timeLimit" ? `Time limit: ${rules.winValue}s` : `Target score: ${rules.winValue}`}>
          <Slider
            label={rules.win === "timeLimit" ? "Time limit" : "Target score"}
            min={rules.win === "timeLimit" ? L.timeSeconds.min : L.targetScore.min}
            max={rules.win === "timeLimit" ? L.timeSeconds.max : L.targetScore.max}
            step={rules.win === "timeLimit" ? L.timeSeconds.step : L.targetScore.step}
            value={rules.winValue}
            onValueChange={(winValue) => set({ winValue })}
          />
        </Field>
      ) : null}
    </div>
  )
}
