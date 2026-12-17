"use client"

import { RadioGroup } from "radix-ui"
import { cn } from "./cn"

export type RadioCardOption = {
  value: string
  title: string
  description?: string
  /** Optional visual (a skin or background preview) shown above the title. */
  preview?: React.ReactNode
}

/** Pick one of N as cards: skin picker, background picker. */
export function RadioCards({
  options,
  className,
  ...root
}: Omit<React.ComponentPropsWithoutRef<typeof RadioGroup.Root>, "children"> & {
  options: RadioCardOption[]
}) {
  return (
    <RadioGroup.Root className={cn("grid grid-cols-1 gap-3 sm:grid-cols-3", className)} {...root}>
      {options.map((o) => (
        <RadioGroup.Item
          key={o.value}
          value={o.value}
          className={cn(
            "flex flex-col gap-2 rounded-lg p-4 text-left cursor-pointer bg-surface-raised border-2 border-border",
            "transition-colors duration-fast hover:border-border-strong",
            "data-[state=checked]:border-accent data-[state=checked]:shadow-glow",
            "data-[disabled]:opacity-50 data-[disabled]:pointer-events-none",
          )}
        >
          {o.preview}
          <span className="font-display text-[10px] uppercase">{o.title}</span>
          {o.description ? <span className="font-body text-sm text-fg-muted">{o.description}</span> : null}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  )
}
