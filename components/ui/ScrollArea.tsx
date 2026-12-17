"use client"

import { ScrollArea as RadixScrollArea } from "radix-ui"
import { cn } from "./cn"

/** Scrollable region with a themed scrollbar. Give it a height via className. */
export function ScrollArea({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <RadixScrollArea.Root className={cn("overflow-hidden", className)}>
      <RadixScrollArea.Viewport className="size-full">{children}</RadixScrollArea.Viewport>
      <RadixScrollArea.Scrollbar orientation="vertical" className="flex w-3 touch-none select-none border-l-2 border-border bg-surface p-px">
        <RadixScrollArea.Thumb className="relative flex-1 bg-border-strong hover:bg-accent" />
      </RadixScrollArea.Scrollbar>
    </RadixScrollArea.Root>
  )
}
