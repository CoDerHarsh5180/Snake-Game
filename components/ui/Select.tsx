"use client"

import { Select as RadixSelect } from "radix-ui"
import { Check, ChevronDown } from "lucide-react"
import { cn } from "./cn"
import { menuItem, panel } from "./surface"

export type SelectOption = { value: string; label: string; disabled?: boolean }

/**
 * Options-array Select. The list animates with CSS keyframes (animate-pop-in / pop-out) because
 * Radix Select does not support forceMount; durations still come from the motion tokens.
 */
export function Select({
  options,
  placeholder = "Select…",
  className,
  id,
  "aria-label": ariaLabel,
  ...root
}: Omit<React.ComponentPropsWithoutRef<typeof RadixSelect.Root>, "children"> & {
  options: SelectOption[]
  placeholder?: string
  className?: string
  id?: string
  "aria-label"?: string
}) {
  return (
    <RadixSelect.Root {...root}>
      <RadixSelect.Trigger
        id={id}
        aria-label={ariaLabel}
        className={cn(
          "inline-flex h-10 w-full items-center justify-between gap-2 px-3 font-body",
          "rounded-md bg-surface text-fg border-2 border-border-strong cursor-pointer",
          "hover:border-accent data-[state=open]:border-accent data-[placeholder]:text-fg-muted",
          "data-[disabled]:opacity-50 data-[disabled]:pointer-events-none",
          className,
        )}
      >
        <RadixSelect.Value placeholder={placeholder} />
        <RadixSelect.Icon>
          <ChevronDown className="size-4" />
        </RadixSelect.Icon>
      </RadixSelect.Trigger>
      <RadixSelect.Portal>
        <RadixSelect.Content
          position="popper"
          sideOffset={6}
          className={cn(
            panel,
            "z-toast w-(--radix-select-trigger-width) max-h-72 overflow-hidden",
            "data-[state=open]:animate-pop-in data-[state=closed]:animate-pop-out",
          )}
        >
          <RadixSelect.Viewport className="p-1">
            {options.map((o) => (
              <RadixSelect.Item key={o.value} value={o.value} disabled={o.disabled} className={cn(menuItem, "justify-between")}>
                <RadixSelect.ItemText>{o.label}</RadixSelect.ItemText>
                <RadixSelect.ItemIndicator>
                  <Check className="size-4" />
                </RadixSelect.ItemIndicator>
              </RadixSelect.Item>
            ))}
          </RadixSelect.Viewport>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  )
}
