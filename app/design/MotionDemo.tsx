"use client"

import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Button } from "@/components/ui/Button"
import { Stack } from "@/components/ui/Stack"
import { fadeIn, popIn, slideUp } from "@/lib/motion"

const PRESETS = { fadeIn, popIn, slideUp } as const
type PresetName = keyof typeof PRESETS

export function MotionDemo() {
  const [name, setName] = useState<PresetName>("popIn")
  const [shown, setShown] = useState(true)

  return (
    <Stack gap={4}>
      <Stack direction="row" wrap gap={2} align="center">
        {(Object.keys(PRESETS) as PresetName[]).map((n) => (
          <Button key={n} size="sm" variant={n === name ? "primary" : "secondary"} aria-pressed={n === name} onClick={() => setName(n)}>
            {n}
          </Button>
        ))}
        <Button size="sm" variant="ghost" onClick={() => setShown((s) => !s)}>
          {shown ? "Hide" : "Show"}
        </Button>
      </Stack>
      <div className="h-24 flex items-center justify-center border-2 border-dashed border-border">
        <AnimatePresence mode="wait">
          {shown ? (
            <motion.div
              key={name}
              variants={PRESETS[name]}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="bg-accent text-accent-contrast font-display text-xs px-4 py-3 shadow-pixel"
            >
              {name}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </Stack>
  )
}
