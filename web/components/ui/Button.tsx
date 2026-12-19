"use client"

import { Slot } from "radix-ui"
import { motion, type HTMLMotionProps } from "motion/react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "./cn"

export const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 select-none whitespace-nowrap",
    "rounded-md font-display uppercase tracking-wide border-2 border-transparent",
    "transition-colors duration-fast cursor-pointer",
    "active:translate-x-0.5 active:translate-y-0.5 active:shadow-none",
    "disabled:opacity-50 disabled:pointer-events-none aria-disabled:opacity-50 aria-disabled:pointer-events-none",
  ],
  {
    variants: {
      variant: {
        primary: "bg-accent text-accent-contrast shadow-pixel hover:bg-accent-hover",
        secondary:
          "bg-surface-raised text-fg border-border-strong shadow-pixel hover:border-accent",
        ghost: "bg-transparent text-fg hover:bg-surface-raised",
        danger: "bg-danger text-danger-contrast shadow-pixel hover:brightness-110",
      },
      size: {
        sm: "h-8 px-3 text-[10px]",
        md: "h-10 px-4 text-xs",
        lg: "h-14 px-6 text-sm",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
)

export type ButtonProps = Omit<React.ComponentPropsWithRef<"button">, "color"> &
  VariantProps<typeof buttonVariants> & {
    /** Render the child element (e.g. a link) with button styling instead of a <button>. */
    asChild?: boolean
  }

export function Button({ className, variant, size, asChild, type = "button", ...props }: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className)
  if (asChild) return <Slot.Root className={classes} {...props} />
  return (
    <motion.button
      type={type}
      className={classes}
      whileTap={{ scale: 0.96 }}
      transition={{ type: "spring", stiffness: 600, damping: 30 }}
      {...(props as HTMLMotionProps<"button">)}
    />
  )
}
