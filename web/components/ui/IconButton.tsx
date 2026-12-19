"use client"

import { cva, type VariantProps } from "class-variance-authority"
import { Button, type ButtonProps } from "./Button"
import { cn } from "./cn"

const iconSize = cva("p-0 shrink-0", {
  variants: { size: { sm: "size-8", md: "size-10", lg: "size-14" } },
  defaultVariants: { size: "md" },
})

export type IconButtonProps = Omit<ButtonProps, "children" | "aria-label"> &
  VariantProps<typeof iconSize> & {
    /** Required: icon-only buttons need an accessible name. */
    "aria-label": string
    icon: React.ReactNode
  }

export function IconButton({ icon, size = "md", variant = "ghost", className, ...props }: IconButtonProps) {
  return (
    <Button variant={variant} size={size} className={cn(iconSize({ size }), className)} {...props}>
      {icon}
    </Button>
  )
}
