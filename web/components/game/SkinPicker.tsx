"use client"

import { RadioCards } from "@/components/ui/RadioCards"
import { ANATOMY_BODY } from "@/lib/render/preview"
import { SKIN_LIST, type BoardBackground, type SkinId } from "@/lib/render/skins"
import { SnakePreview } from "./SnakePreview"

const FOOD = [{ x: 12, y: 3 }]

/** Choose a snake skin; each card shows the skin in the current theme. */
export function SkinPicker({
  value,
  onChange,
  background,
}: {
  value: SkinId
  onChange: (id: SkinId) => void
  /** Board the previews are drawn on (so the skin is judged on the board you'll play on). */
  background?: BoardBackground
}) {
  return (
    <RadioCards
      aria-label="Snake skin"
      value={value}
      onValueChange={(v) => onChange(v as SkinId)}
      options={SKIN_LIST.map((s) => ({
        value: s.id,
        title: s.name,
        preview: (
          <SnakePreview skin={s} background={background} body={ANATOMY_BODY} dir="right" cols={14} rows={5} food={FOOD} />
        ),
      }))}
    />
  )
}
