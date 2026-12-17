import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "./cn"

const card = cva("rounded-lg bg-surface-raised text-fg border-2", {
  variants: {
    variant: {
      raised: "border-border-strong shadow-pixel",
      outlined: "bg-transparent border-border",
      accent: "border-accent shadow-glow",
    },
    padding: { none: "p-0", sm: "p-3", md: "p-5", lg: "p-8" },
  },
  defaultVariants: { variant: "raised", padding: "md" },
})

export type CardProps = React.ComponentPropsWithRef<"div"> & VariantProps<typeof card>

export function Card({ className, variant, padding, ...props }: CardProps) {
  return <div className={cn(card({ variant, padding }), className)} {...props} />
}

export function CardTitle({ className, ...props }: React.ComponentPropsWithRef<"h3">) {
  return <h3 className={cn("font-display text-sm uppercase mb-3", className)} {...props} />
}
