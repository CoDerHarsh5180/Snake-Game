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
  best: number
  /** Speed as a multiple of the starting speed, e.g. 1.4. Hidden when not given. */
  speed?: number
  /** True when the current score beats the saved best. */
  newBest?: boolean
  className?: string
}

/** Solo scoreboard shown above the board: score, best, optional speed. */
export function HUD({ score, best, speed, newBest = false, className }: HUDProps) {
  return (
    <div
      className={cn("flex w-full items-end justify-between gap-4", className)}
      role="status"
      aria-label={`Score ${score}, best ${best}`}
    >
      <Stat label="Score" value={score} />
      <div className="flex items-end gap-4">
        {newBest ? <Badge variant="accent">New best</Badge> : null}
        {speed !== undefined ? <Stat label="Speed" value={`${speed.toFixed(1)}x`} align="end" /> : null}
        <Stat label="Best" value={Math.max(best, score)} align="end" />
      </div>
    </div>
  )
}
