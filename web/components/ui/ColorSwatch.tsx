import { cn } from "./cn"

/** Shows a color token. `token` is a CSS variable name, e.g. "--accent". */
export function ColorSwatch({
  token,
  label,
  className,
}: {
  token: string
  label?: string
  className?: string
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div
        className="h-12 border-2 border-border-strong"
        style={{ backgroundColor: `var(${token})` }}
        role="img"
        aria-label={`${label ?? token} color`}
      />
      <span className="font-mono text-base leading-none text-fg">{label ?? token}</span>
      {label ? <span className="font-mono text-sm leading-none text-fg-muted">{token}</span> : null}
    </div>
  )
}
