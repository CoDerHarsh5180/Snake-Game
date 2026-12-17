"use client"

import { RadioCards } from "@/components/ui/RadioCards"
import { ANATOMY_BODY } from "@/lib/render/preview"
import { BACKGROUND_LIST, DEFAULT_SKIN, type BackgroundId, type SnakeSkin } from "@/lib/render/skins"
import { SnakePreview } from "./SnakePreview"

const FOOD = [{ x: 12, y: 3 }]

/** Choose a board background; each card shows it with your current skin on it. */
export function BackgroundPicker({
  value,
  onChange,
  skin = DEFAULT_SKIN,
}: {
  value: BackgroundId
  onChange: (id: BackgroundId) => void
  skin?: SnakeSkin
}) {
  return (
    <RadioCards
      aria-label="Board background"
      value={value}
      onValueChange={(v) => onChange(v as BackgroundId)}
      options={BACKGROUND_LIST.map((b) => ({
        value: b.id,
        title: b.name,
        preview: <SnakePreview skin={skin} background={b} body={ANATOMY_BODY} dir="right" cols={14} rows={5} food={FOOD} />,
      }))}
    />
  )
}
