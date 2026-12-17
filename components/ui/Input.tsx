import { cn } from "./cn"

export type InputProps = React.ComponentPropsWithRef<"input"> & { invalid?: boolean }

export function Input({ className, invalid, ...props }: InputProps) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(
        "h-10 w-full rounded-md bg-surface text-fg font-body px-3 border-2 border-border-strong",
        "placeholder:text-fg-muted transition-colors duration-fast",
        "hover:border-accent focus-visible:border-accent",
        "aria-invalid:border-danger disabled:opacity-50 disabled:pointer-events-none",
        className,
      )}
      {...props}
    />
  )
}
