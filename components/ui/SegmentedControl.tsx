"use client"

import { useId } from "react"
import { ToggleGroup } from "radix-ui"
import { motion } from "motion/react"
import { transition } from "@/lib/motion"
import { cn } from "./cn"
import { useControllable } from "./useControllable"

export type SegmentedOption = { value: string; label: string; disabled?: boolean }

/** One-of-N choice (difficulty, walls, collision rule). Always has a value selected. */
export function SegmentedControl({
  options,
  value,
  defaultValue,
  onValueChange,
  className,
  "aria-label": ariaLabel,
}: {
  options: SegmentedOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  className?: string
  "aria-label": string
}) {
  const [current, setCurrent] = useControllable(value, defaultValue ?? options[0]?.value ?? "", onValueChange)
  const id = useId()
  return (
    <ToggleGroup.Root
      type="single"
      value={current}
      // Radix reports "" when the active item is clicked again; a segmented control can't be empty.
      onValueChange={(next) => next && setCurrent(next)}
      aria-label={ariaLabel}
      className={cn("inline-flex flex-wrap rounded-md border-2 border-border-strong bg-surface p-0.5", className)}
    >
      {options.map((o) => (
        <ToggleGroup.Item
          key={o.value}
          value={o.value}
          disabled={o.disabled}
          className={cn(
            "relative h-8 px-3 font-display text-[10px] uppercase cursor-pointer text-fg-muted",
            "hover:text-fg data-[state=on]:text-accent-contrast data-[disabled]:opacity-50 data-[disabled]:pointer-events-none",
          )}
        >
          {current === o.value ? (
            <motion.span layoutId={`segment-${id}`} className="absolute inset-0 bg-accent" transition={transition.spring} />
          ) : null}
          <span className="relative">{o.label}</span>
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  )
}
