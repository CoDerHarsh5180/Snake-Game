"use client"

import { SegmentedControl } from "@/components/ui/SegmentedControl"
import type { OnlineRules } from "@/lib/engine"
import { Field, RulesForm } from "./RulesForm"

const COLLISION = [
  { value: "on", label: "Deadly" },
  { value: "headOnly", label: "Heads only" },
  { value: "off", label: "Off" },
]
const COLLISION_HINT: Record<OnlineRules["snakeCollision"], string> = {
  on: "Hitting another snake kills you.",
  headOnly: "Snakes pass through bodies; only heads crash.",
  off: "Snakes pass through each other.",
}
const HEAD_ON = [
  { value: "bothDie", label: "Both die" },
  { value: "longerWins", label: "Longer wins" },
]

/** The rules of an online match: the custom rules, plus how snakes treat each other. */
export function OnlineRulesForm({ rules, onChange }: { rules: OnlineRules; onChange: (next: OnlineRules) => void }) {
  return (
    <div className="flex flex-col gap-5">
      <RulesForm rules={rules} onChange={(next) => onChange({ ...rules, ...next })} noGoalLabel="Last alive" />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Snake crashes" hint={COLLISION_HINT[rules.snakeCollision]}>
          <SegmentedControl
            aria-label="Snake crashes"
            options={COLLISION}
            value={rules.snakeCollision}
            onValueChange={(v) => onChange({ ...rules, snakeCollision: v as OnlineRules["snakeCollision"] })}
          />
        </Field>
        {rules.snakeCollision === "off" ? null : (
          <Field label="Head-on crash">
            <SegmentedControl
              aria-label="Head-on crash"
              options={HEAD_ON}
              value={rules.headOnRule}
              onValueChange={(v) => onChange({ ...rules, headOnRule: v as OnlineRules["headOnRule"] })}
            />
          </Field>
        )}
      </div>
    </div>
  )
}
