"use client"

import { Label as RadixLabel } from "radix-ui"
import { cn } from "./cn"

export function Label({ className, ...props }: React.ComponentPropsWithRef<typeof RadixLabel.Root>) {
  return (
    <RadixLabel.Root
      className={cn("font-display text-[10px] uppercase text-fg-muted", className)}
      {...props}
    />
  )
}
