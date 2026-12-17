import { ColorSwatch } from "@/components/ui/ColorSwatch"
import { Grid, Stack } from "@/components/ui/Stack"
import { MotionDemo } from "./MotionDemo"
import { Section, Sub } from "./Section"

const SEMANTIC = [
  "surface", "surface-raised", "fg", "fg-muted", "accent", "accent-hover", "accent-contrast",
  "danger", "success", "warning", "border", "border-strong", "focus-ring",
]
const GAME = [
  "board-bg", "board-grid", "food", "food-special", "hud-text",
  "player-1", "player-2", "player-3", "player-4",
]
const LAYERS = ["board", "hud", "overlay", "modal", "toast"]

export function TokenSections() {
  return (
    <>
      <Section id="colors" title="Colors">
        <Sub title="Semantic">
          <Grid cols={4} gap={4}>
            {SEMANTIC.map((t) => <ColorSwatch key={t} token={`--${t}`} label={t} />)}
          </Grid>
        </Sub>
        <Sub title="Game">
          <Grid cols={4} gap={4}>
            {GAME.map((t) => <ColorSwatch key={t} token={`--${t}`} label={t} />)}
          </Grid>
        </Sub>
      </Section>

      <Section id="type" title="Typography">
        <Stack gap={4}>
          <div>
            <p className="font-mono text-base text-fg-muted">font-display</p>
            <p className="font-display text-2xl">Score 1280</p>
            <p className="font-display text-sm">The quick brown fox jumps</p>
          </div>
          <div>
            <p className="font-mono text-base text-fg-muted">font-body</p>
            <p className="font-body text-2xl">The quick brown fox jumps over the lazy dog</p>
            <p className="font-body text-base">The quick brown fox jumps over the lazy dog</p>
          </div>
          <div>
            <p className="font-mono text-base text-fg-muted">font-mono</p>
            <p className="font-mono text-3xl">0123456789</p>
          </div>
        </Stack>
      </Section>

      <Section id="radii-shadows" title="Radii and shadows">
        <Grid cols={3} gap={6}>
          {(["rounded-sm", "rounded-md", "rounded-lg"] as const).map((r) => (
            <div key={r} className={`${r} h-16 bg-surface-raised border-2 border-border-strong flex items-center justify-center font-mono text-base`}>{r}</div>
          ))}
          {(["shadow-pixel", "shadow-pixel-sm", "shadow-glow"] as const).map((s) => (
            <div key={s} className={`${s} h-16 bg-surface-raised border-2 border-border-strong flex items-center justify-center font-mono text-base`}>{s}</div>
          ))}
        </Grid>
      </Section>

      <Section id="motion" title="Motion">
        <p className="font-body text-fg-muted">
          Durations: fast 120ms, base 200ms, slow 360ms. Presets live in <code className="font-mono">lib/motion.ts</code>.
          Toggle Reduced motion in the header to see movement drop out.
        </p>
        <MotionDemo />
      </Section>

      <Section id="layers" title="Layers">
        <Stack direction="row" wrap gap={2}>
          {LAYERS.map((l, i) => (
            <span key={l} className="font-mono text-base border-2 border-border px-2 py-1">
              {i}. z-{l}
            </span>
          ))}
        </Stack>
      </Section>
    </>
  )
}
