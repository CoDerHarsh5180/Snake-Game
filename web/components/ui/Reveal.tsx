"use client"

import { motion } from "motion/react"
import { fadeIn, popIn, slideUp } from "@/lib/motion"

const variants = { slideUp, fadeIn, popIn } as const

/** Animates children in when they scroll into view (use for sections and screen transitions). */
export function Reveal({
  children,
  variant = "slideUp",
  className,
}: {
  children: React.ReactNode
  variant?: keyof typeof variants
  className?: string
}) {
  return (
    <motion.div
      variants={variants[variant]}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-40px" }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
