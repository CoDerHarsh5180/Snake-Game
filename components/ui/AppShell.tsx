import { cn } from "./cn"

/** Page frame: optional header (e.g. NavBar), main content, optional footer. */
export function AppShell({
  header,
  footer,
  className,
  children,
}: {
  header?: React.ReactNode
  footer?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn("flex min-h-dvh flex-col bg-surface text-fg", className)}>
      {header}
      <main className="flex flex-1 flex-col">{children}</main>
      {footer}
    </div>
  )
}
