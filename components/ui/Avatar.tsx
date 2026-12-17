"use client"

import { Avatar as RadixAvatar } from "radix-ui"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "./cn"

const avatar = cva(
  "inline-flex shrink-0 rounded-md items-center justify-center overflow-hidden bg-surface-raised border-2 border-border-strong font-display uppercase text-fg",
  {
    variants: { size: { sm: "size-8 text-[10px]", md: "size-12 text-xs", lg: "size-20 text-base" } },
    defaultVariants: { size: "md" },
  },
)

/** Image with an initials fallback (shown while loading or when there's no `src`). */
export function Avatar({
  src,
  alt,
  fallback,
  size,
  className,
}: VariantProps<typeof avatar> & { src?: string; alt: string; fallback: string; className?: string }) {
  return (
    <RadixAvatar.Root className={cn(avatar({ size }), className)}>
      <RadixAvatar.Image src={src} alt={alt} className="size-full object-cover [image-rendering:pixelated]" />
      <RadixAvatar.Fallback aria-label={alt} delayMs={0}>
        {fallback}
      </RadixAvatar.Fallback>
    </RadixAvatar.Root>
  )
}
