"use client"

import { Switch } from "radix-ui"
import { motion } from "motion/react"
import { transition } from "@/lib/motion"
import { cn } from "./cn"

/** On/off switch (sound, haptics, reduced motion). Pass `label` to get a clickable text label. */
export function Toggle({
  label,
  className,
  ...props
}: React.ComponentPropsWithRef<typeof Switch.Root> & { label?: string }) {
  const control = (
    <Switch.Root
      className={cn(
        "flex h-7 w-12 shrink-0 rounded-lg items-center p-0.5 cursor-pointer bg-surface border-2 border-border-strong",
        "transition-colors duration-fast data-[state=checked]:bg-accent data-[state=checked]:justify-end",
        "data-[disabled]:opacity-50 data-[disabled]:pointer-events-none",
        className,
      )}
      {...props}
    >
      <Switch.Thumb asChild>
        <motion.span
          layout
          transition={transition.spring}
          className="block size-4 bg-fg data-[state=checked]:bg-accent-contrast"
        />
      </Switch.Thumb>
    </Switch.Root>
  )
  if (!label) return control
  return (
    <label className="inline-flex cursor-pointer items-center gap-3 font-body">
      {control}
      {label}
    </label>
  )
}
