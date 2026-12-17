"use client"

import { DifficultyPicker } from "@/components/game/DifficultyPicker"
import { SnakePreview } from "@/components/game/SnakePreview"
import { AlertDialog, AlertDialogContent, AlertDialogTrigger } from "@/components/ui/AlertDialog"
import { Button } from "@/components/ui/Button"
import { Card, CardTitle } from "@/components/ui/Card"
import { Label } from "@/components/ui/Label"
import { PageHeader } from "@/components/ui/PageHeader"
import { SegmentedControl } from "@/components/ui/SegmentedControl"
import { Toggle } from "@/components/ui/Toggle"
import { useToast } from "@/components/ui/Toast"
import { useSettings } from "@/hooks/useSettings"
import { ANATOMY_BODY } from "@/lib/render/preview"
import { BACKGROUND_LIST, SKIN_LIST, SNAKE_SKINS } from "@/lib/render/skins"
import { scoreRepository, type TouchControlsMode } from "@/lib/storage"
import { THEMES, type ThemeId } from "@/lib/themes"
import type { DifficultyId } from "@/lib/engine"

const THEME_OPTIONS = THEMES.map((t) => ({ value: t.id, label: t.name }))
const SKIN_OPTIONS = SKIN_LIST.map((s) => ({ value: s.id, label: s.name }))
const BG_OPTIONS = BACKGROUND_LIST.map((b) => ({ value: b.id, label: b.name }))
const TOUCH_OPTIONS = [
  { value: "auto", label: "Auto" },
  { value: "on", label: "Always" },
  { value: "off", label: "Never" },
]

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>
      {children}
    </div>
  )
}

/** Everything the player can change today. Key bindings, sound and custom rules come in Phase 3. */
export function SettingsScreen() {
  const { settings, update, reset } = useSettings()
  const { toast } = useToast()

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8">
      <PageHeader title="Settings" description="Saved on this device." />

      <Card className="flex flex-col gap-5">
        <CardTitle className="mb-0">Look</CardTitle>
        <Field label="Theme">
          <SegmentedControl
            aria-label="Theme"
            options={THEME_OPTIONS}
            value={settings.theme}
            onValueChange={(v) => update({ theme: v as ThemeId })}
          />
        </Field>
        <Field label="Snake skin">
          <SegmentedControl
            aria-label="Snake skin"
            options={SKIN_OPTIONS}
            value={settings.skin}
            onValueChange={(v) => update({ skin: v as keyof typeof SNAKE_SKINS })}
          />
          <SnakePreview skin={SNAKE_SKINS[settings.skin]} body={ANATOMY_BODY} dir="right" cols={14} rows={5} maxWidth={320} />
        </Field>
        <Field label="Board">
          <SegmentedControl
            aria-label="Board background"
            options={BG_OPTIONS}
            value={settings.background}
            onValueChange={(v) => update({ background: v as typeof settings.background })}
          />
        </Field>
        <Toggle
          label="Reduced motion"
          checked={settings.reducedMotion}
          onCheckedChange={(v) => update({ reducedMotion: v })}
        />
      </Card>

      <Card className="flex flex-col gap-5">
        <CardTitle className="mb-0">Game</CardTitle>
        <Field label="Difficulty">
          <DifficultyPicker value={settings.difficulty} onChange={(id: DifficultyId) => update({ difficulty: id })} />
        </Field>
        <Field label="On-screen D-pad">
          <SegmentedControl
            aria-label="On-screen D-pad"
            options={TOUCH_OPTIONS}
            value={settings.touchControls}
            onValueChange={(v) => update({ touchControls: v as TouchControlsMode })}
          />
        </Field>
      </Card>

      <Card className="flex flex-col gap-4">
        <CardTitle className="mb-0">Data</CardTitle>
        <div className="flex flex-wrap gap-3">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="secondary">Reset settings</Button>
            </AlertDialogTrigger>
            <AlertDialogContent
              title="Reset settings?"
              description="Theme, skin and the other settings go back to their defaults. Your scores are kept."
              actionLabel="Reset"
              onAction={() => {
                reset()
                toast({ title: "Settings reset" })
              }}
            />
          </AlertDialog>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="danger">Clear scores</Button>
            </AlertDialogTrigger>
            <AlertDialogContent
              title="Clear all scores?"
              description="Every saved score on this device is deleted. This can't be undone."
              actionLabel="Clear"
              destructive
              onAction={() => {
                scoreRepository.clear()
                toast({ title: "Scores cleared" })
              }}
            />
          </AlertDialog>
        </div>
      </Card>
    </div>
  )
}
