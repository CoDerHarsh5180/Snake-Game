"use client"

import { AnimatePresence, motion } from "motion/react"
import { transition } from "@/lib/motion"
import { cn } from "@/components/ui/cn"

/**
 * The 3-2-1 overlay drawn on top of the board (put it inside a `relative` box that wraps the
 * board). `value` is the number to show, or null for nothing. Pair it with `useCountdown`.
 */
export function Countdown({ value, className }: { value: number | null; className?: string }) {
  return (
    <div
      className={cn("pointer-events-none absolute inset-0 z-overlay flex items-center justify-center", className)}
      aria-live="assertive"
      aria-atomic="true"
    >
      <AnimatePresence mode="popLayout">
        {value !== null ? (
          <motion.span
            key={value}
            initial={{ opacity: 0, scale: 1.6 }}
            animate={{ opacity: 1, scale: 1, transition: transition.spring }}
            exit={{ opacity: 0, scale: 0.6, transition: transition.fast }}
            className="font-display text-7xl text-accent drop-shadow-[0_0_12px_var(--accent)]"
          >
            {value}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
