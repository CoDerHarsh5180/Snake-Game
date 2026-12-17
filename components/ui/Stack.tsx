import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "./cn"

const gap = {
  0: "gap-0", 1: "gap-1", 2: "gap-2", 3: "gap-3", 4: "gap-4", 6: "gap-6", 8: "gap-8",
} as const

const stack = cva("flex", {
  variants: {
    direction: { column: "flex-col", row: "flex-row" },
    align: { start: "items-start", center: "items-center", end: "items-end", stretch: "items-stretch" },
    justify: { start: "justify-start", center: "justify-center", end: "justify-end", between: "justify-between" },
    wrap: { true: "flex-wrap", false: "" },
    gap,
  },
  defaultVariants: { direction: "column", align: "stretch", justify: "start", wrap: false, gap: 4 },
})

export type StackProps = React.ComponentPropsWithRef<"div"> & VariantProps<typeof stack>

/** Flex layout helper. Column by default; pass direction="row" for a row. */
export function Stack({ className, direction, align, justify, wrap, gap, ...props }: StackProps) {
  return <div className={cn(stack({ direction, align, justify, wrap, gap }), className)} {...props} />
}

const grid = cva("grid", {
  variants: {
    cols: {
      1: "grid-cols-1",
      2: "grid-cols-1 sm:grid-cols-2",
      3: "grid-cols-2 sm:grid-cols-3",
      4: "grid-cols-2 sm:grid-cols-4",
    },
    gap,
  },
  defaultVariants: { cols: 2, gap: 4 },
})

export type GridProps = React.ComponentPropsWithRef<"div"> & VariantProps<typeof grid>

/** Responsive grid helper: columns collapse on narrow screens. */
export function Grid({ className, cols, gap, ...props }: GridProps) {
  return <div className={cn(grid({ cols, gap }), className)} {...props} />
}
