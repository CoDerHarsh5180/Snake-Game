import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// Teach tailwind-merge our token names so `text-fg` vs `text-fg-muted` (etc.) dedupe correctly.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      color: [
        "surface", "surface-raised", "fg", "fg-muted", "accent", "accent-hover", "accent-contrast",
        "danger", "danger-contrast", "success", "success-contrast", "warning", "warning-contrast",
        "border", "border-strong", "focus-ring",
        "board-bg", "board-grid", "food", "food-special", "hud-text",
        "player-1", "player-2", "player-3", "player-4",
      ],
      shadow: ["pixel", "pixel-sm", "glow"],
      font: ["display", "body", "mono"],
    },
  },
})

/** Join class names and resolve Tailwind conflicts (last one wins). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
