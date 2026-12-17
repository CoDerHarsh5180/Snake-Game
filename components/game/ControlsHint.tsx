import { keyLabel, keysFor } from "@/lib/input/bindings"
import { DEFAULT_KEY_BINDINGS, type KeyBindings } from "@/lib/input/keyboard"
import { Kbd } from "@/components/ui/Kbd"
import { cn } from "@/components/ui/cn"

function Row({ label, codes }: { label: string; codes: string[] }) {
  return (
    <div className="flex items-center gap-3">
      <dt className="w-16 font-body text-base text-fg-muted">{label}</dt>
      <dd className="flex flex-wrap items-center gap-1.5">
        {codes.map((c) => (
          <Kbd key={c}>{keyLabel(c)}</Kbd>
        ))}
      </dd>
    </div>
  )
}

/** The keyboard controls, read from the player's key bindings. */
export function ControlsHint({
  bindings = DEFAULT_KEY_BINDINGS,
  className,
}: {
  bindings?: KeyBindings
  className?: string
}) {
  const move = (["up", "down", "left", "right"] as const).flatMap((a) => keysFor(bindings, a))
  const pause = [...keysFor(bindings, "primary"), ...keysFor(bindings, "pause")]
  return (
    <dl className={cn("flex flex-col gap-2", className)}>
      <Row label="Move" codes={move} />
      <Row label="Pause" codes={pause} />
    </dl>
  )
}
