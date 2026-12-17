import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "./cn"

const badge = cva(
  "inline-flex items-center rounded-sm px-2 py-0.5 font-display text-[10px] uppercase border-2 border-transparent",
  {
    variants: {
      variant: {
        neutral: "bg-surface text-fg-muted border-border",
        accent: "bg-accent text-accent-contrast",
        success: "bg-success text-success-contrast",
        warning: "bg-warning text-warning-contrast",
        danger: "bg-danger text-danger-contrast",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
)

export type BadgeProps = React.ComponentPropsWithRef<"span"> & VariantProps<typeof badge>

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badge({ variant }), className)} {...props} />
}
