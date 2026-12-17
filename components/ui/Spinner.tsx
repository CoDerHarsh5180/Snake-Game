"use client"

import { motion } from "motion/react"
import { cn } from "./cn"

/** Three pixel blocks pulsing in turn. Opacity only, so it still animates with reduced motion. */
export function Spinner({ className, label = "Loading" }: { className?: string; label?: string }) {
  return (
    <span role="status" aria-label={label} className={cn("inline-flex items-center gap-1", className)}>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="block size-2.5 bg-accent"
          animate={{ opacity: [0.2, 1, 0.2] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15, ease: "linear" }}
        />
      ))}
    </span>
  )
}
