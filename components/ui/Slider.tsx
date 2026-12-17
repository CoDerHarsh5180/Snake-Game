"use client"

import { Slider as RadixSlider } from "radix-ui"
import { cn } from "./cn"
import { useControllable } from "./useControllable"

/** Single-value slider (speed, volume, D-pad size). `label` is the accessible name. */
export function Slider({
  value,
  defaultValue,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  label,
  showValue = false,
  disabled,
  className,
}: {
  value?: number
  defaultValue?: number
  onValueChange?: (value: number) => void
  min?: number
  max?: number
  step?: number
  label: string
  showValue?: boolean
  disabled?: boolean
  className?: string
}) {
  const [current, setCurrent] = useControllable(value, defaultValue ?? min, onValueChange)
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <RadixSlider.Root
        value={[current]}
        onValueChange={([next]) => setCurrent(next)}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        className="relative flex h-6 flex-1 touch-none select-none items-center data-[disabled]:opacity-50"
      >
        <RadixSlider.Track className="relative h-2.5 grow bg-surface border-2 border-border-strong">
          <RadixSlider.Range className="absolute h-full bg-accent" />
        </RadixSlider.Track>
        <RadixSlider.Thumb
          aria-label={label}
          className="block size-5 cursor-pointer bg-fg border-2 border-border-strong shadow-pixel-sm hover:bg-accent"
        />
      </RadixSlider.Root>
      {showValue ? <span className="w-10 text-right font-mono text-lg leading-none">{current}</span> : null}
    </div>
  )
}
