import { Badge } from "@/components/ui/Badge"
import { cn } from "@/components/ui/cn"

function Stat({ label, value, align = "start" }: { label: string; value: React.ReactNode; align?: "start" | "end" }) {
  return (
    <div className={cn("flex flex-col gap-0.5", align === "end" && "items-end text-right")}>
      <span className="font-body text-sm uppercase tracking-wide text-fg-muted">{label}</span>
      <span className="font-mono text-4xl leading-none text-hud-text tabular-nums">{value}</span>
    </div>
  )
}

export type HUDProps = {
  score: number
  /** null hides it (Custom games don't keep a best score). */
  best: number | null
  /** Speed as a multiple of the starting speed, e.g. 1.4. Hidden when not given. */
  speed?: number
  /** Extra stat for win conditions: e.g. { label: "Goal", value: "7/20" } or { label: "Time", value: "1:05" }. */
  extra?: { label: string; value: string }
  /** True when the current score beats the saved best. */
  newBest?: boolean
  className?: string
}

/** Solo scoreboard shown above the board: score, best, optional speed. */
export function HUD({ score, best, speed, extra, newBest = false, className }: HUDProps) {
  return (
    <div
      className={cn("flex w-full items-end justify-between gap-4", className)}
      role="status"
      aria-label={best === null ? `Score ${score}` : `Score ${score}, best ${best}`}
    >
      <div className="flex items-end gap-5">
        <Stat label="Score" value={score} />
        {extra ? <Stat label={extra.label} value={extra.value} /> : null}
      </div>
      <div className="flex items-end gap-4">
        {newBest ? <Badge variant="accent">New best</Badge> : null}
        {speed !== undefined ? <Stat label="Speed" value={`${speed.toFixed(1)}x`} align="end" /> : null}
        {best === null ? null : <Stat label="Best" value={Math.max(best, score)} align="end" />}
      </div>
    </div>
  )
}
