"use client"

import { useEffect, useRef, useState } from "react"
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react"
import type { Direction } from "@/lib/engine"
import { cn } from "@/components/ui/cn"

const ARROWS: { dir: Direction; label: string; icon: React.ReactNode; area: string }[] = [
  { dir: "up", label: "Up", icon: <ChevronUp className="size-8" />, area: "col-start-2 row-start-1" },
  { dir: "left", label: "Left", icon: <ChevronLeft className="size-8" />, area: "col-start-1 row-start-2" },
  { dir: "right", label: "Right", icon: <ChevronRight className="size-8" />, area: "col-start-3 row-start-2" },
  { dir: "down", label: "Down", icon: <ChevronDown className="size-8" />, area: "col-start-2 row-start-3" },
]

/** Height of the whole pad in px, so a screen can leave room for it below the board. */
export const DPAD_PX = { sm: 176, md: 200, lg: 248 } as const

const ARROW_SIZE = { sm: "size-14", md: "size-16", lg: "size-20" } as const

/** Which arrow a point is on, from its position relative to the pad's center. */
function directionAt(dx: number, dy: number, deadZone: number): Direction | null {
  if (Math.hypot(dx, dy) < deadZone) return null
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up"
}

/**
 * On-screen D-pad for phones. Fires on `pointerdown` (no click delay), and a thumb can slide
 * from one arrow to another without lifting. Arrows are 56 / 64 / 80px (the minimum is 56px).
 * Place it below the board, never over it.
 */
export function TouchControls({
  onDirection,
  disabled = false,
  size = "md",
  className,
}: {
  onDirection: (dir: Direction) => void
  disabled?: boolean
  /** Arrow size: sm 56px, md 64px, lg 80px (never under the 56px minimum). */
  size?: "sm" | "md" | "lg"
  className?: string
}) {
  const padRef = useRef<HTMLDivElement>(null)
  const pointer = useRef<number | null>(null)
  const lastDir = useRef<Direction | null>(null)
  const [active, setActive] = useState<Direction | null>(null)

  // Disabled (paused, game over, countdown) means no release may arrive: forget the finger.
  const [wasDisabled, setWasDisabled] = useState(disabled)
  if (wasDisabled !== disabled) {
    setWasDisabled(disabled)
    if (disabled) setActive(null)
  }
  useEffect(() => {
    if (!disabled) return
    pointer.current = null
    lastDir.current = null
  }, [disabled])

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
        if (disabled) return
        e.preventDefault() // no focus change, no text selection
        // A new press always takes over. If a release event was lost (finger on the pad when the game
        // ended or paused), the old pointer must not block the pad forever.
        pointer.current = e.pointerId
        lastDir.current = null
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          // The pointer is already gone; the press still counts without capture.
        }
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
            ARROW_SIZE[size],
            "pointer-events-none flex items-center justify-center rounded-md border-2 border-border-strong",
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
