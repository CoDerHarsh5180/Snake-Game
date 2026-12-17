"use client"

import { useState } from "react"
import { Tooltip as RadixTooltip } from "radix-ui"
import { AnimatePresence, motion } from "motion/react"
import { fadeIn } from "@/lib/motion"
import { cn } from "./cn"

/** <Tooltip content="Pause"><IconButton .../></Tooltip>. The child must accept a ref and props. */
export function Tooltip({
  content,
  children,
  side = "top",
  className,
}: {
  content: React.ReactNode
  children: React.ReactElement
  side?: "top" | "right" | "bottom" | "left"
  className?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <RadixTooltip.Provider delayDuration={300}>
      <RadixTooltip.Root open={open} onOpenChange={setOpen}>
        <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
        <AnimatePresence>
          {open ? (
            <RadixTooltip.Portal forceMount>
              <RadixTooltip.Content asChild forceMount side={side} sideOffset={8}>
                <motion.div
                  variants={fadeIn}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className={cn(
                    "z-toast rounded-md bg-fg text-surface px-2 py-1 font-body text-sm border-2 border-border-strong",
                    className,
                  )}
                >
                  {content}
                </motion.div>
              </RadixTooltip.Content>
            </RadixTooltip.Portal>
          ) : null}
        </AnimatePresence>
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  )
}
