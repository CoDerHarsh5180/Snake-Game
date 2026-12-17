import { cn } from "./cn"

/** A keyboard key cap, e.g. <Kbd>Space</Kbd>. */
export function Kbd({ className, ...props }: React.ComponentPropsWithRef<"kbd">) {
  return (
    <kbd
      className={cn(
        "inline-flex min-w-6 items-center justify-center px-1.5 py-0.5",
        "bg-surface-raised text-fg font-mono text-base leading-none",
        "rounded-sm border-2 border-border-strong shadow-pixel-sm",
        className,
      )}
      {...props}
    />
  )
}
