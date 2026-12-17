"use client"

import { useRef, useState } from "react"
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react"
import type { Direction } from "@/lib/engine"
import { cn } from "@/components/ui/cn"

const ARROWS: { dir: Direction; label: string; icon: React.ReactNode; area: string }[] = [
  { dir: "up", label: "Up", icon: <ChevronUp className="size-8" />, area: "col-start-2 row-start-1" },
  { dir: "left", label: "Left", icon: <ChevronLeft className="size-8" />, area: "col-start-1 row-start-2" },
  { dir: "right", label: "Right", icon: <ChevronRight className="size-8" />, area: "col-start-3 row-start-2" },
  { dir: "down", label: "Down", icon: <ChevronDown className="size-8" />, area: "col-start-2 row-start-3" },
]

/** Which arrow a point is on, from its position relative to the pad's center. */
function directionAt(dx: number, dy: number, deadZone: number): Direction | null {
  if (Math.hypot(dx, dy) < deadZone) return null
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up"
}

/**
 * On-screen D-pad for phones. Fires on `pointerdown` (no click delay), and a thumb can slide
 * from one arrow to another without lifting. Each arrow is 64px, above the 56px minimum.
 * Place it below the board, never over it.
 */
export function TouchControls({
  onDirection,
  disabled = false,
  className,
}: {
  onDirection: (dir: Direction) => void
  disabled?: boolean
  className?: string
}) {
  const padRef = useRef<HTMLDivElement>(null)
  const pointer = useRef<number | null>(null)
  const lastDir = useRef<Direction | null>(null)
  const [active, setActive] = useState<Direction | null>(null)

  const update = (e: React.PointerEvent) => {
    const rect = padRef.current?.getBoundingClientRect()
    if (!rect) return
    const dx = e.clientX - (rect.left + rect.width / 2)
    const dy = e.clientY - (rect.top + rect.height / 2)
    const dir = directionAt(dx, dy, rect.width / 12)
    if (dir && dir !== lastDir.current) onDirection(dir)
    lastDir.current = dir
    setActive(dir)
  }

  const release = (e: React.PointerEvent) => {
    if (pointer.current !== e.pointerId) return
    pointer.current = null
    lastDir.current = null
    setActive(null)
  }

  return (
    <div
      ref={padRef}
      role="group"
      aria-label="Direction pad"
      className={cn(
        "grid w-fit touch-none select-none grid-cols-3 grid-rows-3 gap-1",
        disabled && "pointer-events-none opacity-50",
        className,
      )}
      onPointerDown={(e) => {
        if (disabled || pointer.current !== null) return
        e.preventDefault() // no focus change, no text selection
        pointer.current = e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
        update(e)
      }}
      onPointerMove={(e) => {
        if (pointer.current === e.pointerId) update(e)
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      {ARROWS.map((a) => (
        <button
          key={a.dir}
          type="button"
          tabIndex={-1}
          aria-label={a.label}
          data-active={active === a.dir}
          className={cn(
            a.area,
            "pointer-events-none flex size-16 items-center justify-center rounded-md border-2 border-border-strong",
            "bg-surface-raised text-fg shadow-pixel-sm transition-colors duration-fast",
            "data-[active=true]:bg-accent data-[active=true]:text-accent-contrast",
          )}
        >
          {a.icon}
        </button>
      ))}
    </div>
  )
}
