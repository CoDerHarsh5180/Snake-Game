"use client"

import { useRef } from "react"
import type { Direction } from "@/lib/engine"
import { swipeDirection, SWIPE_THRESHOLD } from "@/lib/input/swipe"
import { cn } from "@/components/ui/cn"

/**
 * Transparent layer over the board: swipe a finger to steer. A swipe counts as soon as the finger
 * has moved far enough, and the start point then resets, so one long drag can chain several turns.
 * Only touch and pen count (a mouse drag on the board does nothing).
 */
export function SwipeLayer({
  onDirection,
  disabled = false,
  className,
}: {
  onDirection: (dir: Direction) => void
  disabled?: boolean
  className?: string
}) {
  const start = useRef<{ id: number; x: number; y: number } | null>(null)

  const track = (e: React.PointerEvent) => {
    const s = start.current
    if (!s || s.id !== e.pointerId) return
    const dir = swipeDirection(e.clientX - s.x, e.clientY - s.y, SWIPE_THRESHOLD)
    if (!dir) return
    onDirection(dir)
    start.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
  }

  return (
    <div
      aria-hidden="true"
      className={cn("absolute inset-0 z-hud touch-none select-none", disabled && "pointer-events-none", className)}
      onPointerDown={(e) => {
        if (e.pointerType === "mouse") return
        start.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          // The pointer is already gone; the swipe still works without capture.
        }
      }}
      onPointerMove={track}
      onPointerUp={(e) => {
        if (start.current?.id === e.pointerId) start.current = null
      }}
      onPointerCancel={() => (start.current = null)}
    />
  )
}
