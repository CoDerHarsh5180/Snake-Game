"use client"

import { useEffect, useState } from "react"
import { Plus, X } from "lucide-react"
import { BINDABLE_ACTIONS, bindKey, isBindableCode, keyLabel, keysFor, unbindKey } from "@/lib/input/bindings"
import { DEFAULT_KEY_BINDINGS, type KeyAction, type KeyBindings } from "@/lib/input/keyboard"
import { Button } from "@/components/ui/Button"
import { IconButton } from "@/components/ui/IconButton"
import { Kbd } from "@/components/ui/Kbd"
import { cn } from "@/components/ui/cn"

/**
 * Remap the keys. Each action can have several keys (arrows and WASD by default). Click "Add key",
 * then press the key you want. A key can only do one thing (binding it moves it), and every action
 * keeps at least one key.
 */
export function KeyBindingEditor({
  bindings,
  onChange,
  className,
}: {
  bindings: KeyBindings
  onChange: (next: KeyBindings) => void
  className?: string
}) {
  const [capturing, setCapturing] = useState<KeyAction | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!capturing) return
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return
      e.preventDefault()
      e.stopPropagation()
      if (!isBindableCode(e.code)) {
        setMessage(`${keyLabel(e.code)} can't be used as a game key.`)
        return
      }
      const next = bindKey(bindings, e.code, capturing)
      if (next === bindings && bindings[e.code] !== capturing) {
        setMessage(`${keyLabel(e.code)} is the only key for another action. Give that action a second key first.`)
        return
      }
      setMessage(null)
      setCapturing(null)
      if (next !== bindings) onChange(next)
    }
    window.addEventListener("keydown", onKey, true)
    return () => window.removeEventListener("keydown", onKey, true)
  }, [capturing, bindings, onChange])

  const isDefault =
    Object.keys(bindings).length === Object.keys(DEFAULT_KEY_BINDINGS).length &&
    Object.keys(bindings).every((k) => bindings[k] === DEFAULT_KEY_BINDINGS[k])

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <ul className="flex flex-col divide-y-2 divide-border border-2 border-border">
        {BINDABLE_ACTIONS.map(({ action, label }) => {
          const keys = keysFor(bindings, action)
          const active = capturing === action
          return (
            <li key={action} className="flex flex-wrap items-center gap-3 px-3 py-2">
              <span className="w-28 font-body text-base text-fg-muted">{label}</span>
              <div className="flex flex-1 flex-wrap items-center gap-2">
                {keys.map((code) => (
                  <span key={code} className="inline-flex items-center gap-1">
                    <Kbd>{keyLabel(code)}</Kbd>
                    {keys.length > 1 ? (
                      <IconButton
                        aria-label={`Remove ${keyLabel(code)} from ${label}`}
                        size="sm"
                        icon={<X className="size-3" />}
                        onClick={() => onChange(unbindKey(bindings, code))}
                      />
                    ) : null}
                  </span>
                ))}
              </div>
              <Button
                size="sm"
                variant={active ? "primary" : "secondary"}
                onClick={() => {
                  setMessage(null)
                  setCapturing(active ? null : action)
                }}
              >
                {active ? "Press a key…" : <><Plus className="size-3" /> Add key</>}
              </Button>
            </li>
          )
        })}
      </ul>
      <p className="min-h-6 font-body text-base text-warning" role="status">
        {message ?? (capturing ? "Press the key to use, or click the button again to cancel." : "")}
      </p>
      <div>
        <Button size="sm" variant="ghost" disabled={isDefault} onClick={() => onChange({ ...DEFAULT_KEY_BINDINGS })}>
          Reset keys
        </Button>
      </div>
    </div>
  )
}
