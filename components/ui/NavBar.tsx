"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "./cn"

export type NavItem = { href: string; label: string }

/**
 * Top navigation. Highlights the item matching the current path, or `activeHref` if given.
 * `actions` is a slot on the right (e.g. a profile menu).
 */
export function NavBar({
  brand,
  items,
  activeHref,
  actions,
  className,
}: {
  brand: React.ReactNode
  items: NavItem[]
  activeHref?: string
  actions?: React.ReactNode
  className?: string
}) {
  const pathname = usePathname()
  const current = activeHref ?? pathname
  return (
    <header className={cn("border-b-2 border-border bg-surface", className)}>
      <nav aria-label="Main" className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <span className="font-display text-sm uppercase text-accent">{brand}</span>
        <ul className="flex flex-1 flex-wrap items-center gap-1">
          {items.map((item) => {
            const active = current === item.href
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-block px-3 py-2 font-display text-[10px] uppercase transition-colors duration-fast",
                    active ? "bg-accent text-accent-contrast" : "text-fg-muted hover:bg-surface-raised hover:text-fg",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            )
          })}
        </ul>
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
      </nav>
    </header>
  )
}
