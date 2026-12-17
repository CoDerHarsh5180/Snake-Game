"use client"

import { motion } from "motion/react"
import { cn } from "./cn"

/** Placeholder block shown while content loads. Size it with className. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <motion.div
      aria-hidden
      className={cn("rounded-md bg-surface-raised border-2 border-border", className)}
      animate={{ opacity: [0.5, 1, 0.5] }}
      transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
    />
  )
}
