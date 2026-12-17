import { Kbd } from "@/components/ui/Kbd"
import { cn } from "@/components/ui/cn"

function Row({ label, keys }: { label: string; keys: React.ReactNode[] }) {
  return (
    <div className="flex items-center gap-3">
      <dt className="w-16 font-body text-base text-fg-muted">{label}</dt>
      <dd className="flex flex-wrap items-center gap-1.5">{keys}</dd>
    </div>
  )
}

/** Default keyboard controls. (Reads the saved key bindings once remapping lands in Phase 3.) */
export function ControlsHint({ className }: { className?: string }) {
  return (
    <dl className={cn("flex flex-col gap-2", className)}>
      <Row label="Move" keys={[<Kbd key="u">↑</Kbd>, <Kbd key="d">↓</Kbd>, <Kbd key="l">←</Kbd>, <Kbd key="r">→</Kbd>, <span key="o" className="font-body text-fg-muted">or</span>, <Kbd key="w">W</Kbd>, <Kbd key="a">A</Kbd>, <Kbd key="s">S</Kbd>, <Kbd key="dd">D</Kbd>]} />
      <Row label="Pause" keys={[<Kbd key="sp">Space</Kbd>, <Kbd key="e">Esc</Kbd>, <Kbd key="p">P</Kbd>]} />
    </dl>
  )
}
