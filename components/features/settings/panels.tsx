"use client"

import { BackgroundPicker } from "@/components/game/BackgroundPicker"
import { DifficultyPicker } from "@/components/game/DifficultyPicker"
import { KeyBindingEditor } from "@/components/game/KeyBindingEditor"
import { RulesForm } from "@/components/game/RulesForm"
import { SkinPicker } from "@/components/game/SkinPicker"
import { AlertDialog, AlertDialogContent, AlertDialogTrigger } from "@/components/ui/AlertDialog"
import { Button } from "@/components/ui/Button"
import { Card, CardTitle } from "@/components/ui/Card"
import { Label } from "@/components/ui/Label"
import { SegmentedControl } from "@/components/ui/SegmentedControl"
import { Slider } from "@/components/ui/Slider"
import { useToast } from "@/components/ui/Toast"
import { Toggle } from "@/components/ui/Toggle"
import { useFeedback } from "@/hooks/useFeedback"
import { useSettings } from "@/hooks/useSettings"
import { BOARD_BACKGROUNDS, SNAKE_SKINS } from "@/lib/render/skins"
import {
  scoreRepository,
  type ControlScheme,
  type DpadSize,
  type FontId,
  type Handedness,
  type TouchControlsMode,
} from "@/lib/storage"
import { THEMES, type ThemeId } from "@/lib/themes"

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>
      {children}
      {hint ? <span className="font-body text-sm text-fg-muted">{hint}</span> : null}
    </div>
  )
}

const THEME_OPTIONS = THEMES.map((t) => ({ value: t.id, label: t.name }))
const FONT_OPTIONS = [
  { value: "theme", label: "Theme" },
  { value: "clean", label: "Clean" },
  { value: "mono", label: "Mono" },
]
const TOUCH_OPTIONS = [
  { value: "auto", label: "Auto" },
  { value: "on", label: "Always" },
  { value: "off", label: "Never" },
]
const SCHEME_OPTIONS = [
  { value: "dpad", label: "D-pad" },
  { value: "swipe", label: "Swipe" },
]
const SIZE_OPTIONS = [
  { value: "sm", label: "Small" },
  { value: "md", label: "Medium" },
  { value: "lg", label: "Large" },
]
const HAND_OPTIONS = [
  { value: "right", label: "Right" },
  { value: "left", label: "Left" },
]

export function LookSettings() {
  const { settings, update } = useSettings()
  return (
    <>
      <Card className="flex flex-col gap-5">
        <CardTitle className="mb-0">Theme and text</CardTitle>
        <Field label="Theme">
          <SegmentedControl
            aria-label="Theme"
            options={THEME_OPTIONS}
            value={settings.theme}
            onValueChange={(v) => update({ theme: v as ThemeId })}
          />
        </Field>
        <Field label="Font" hint="Theme = the fonts the theme comes with.">
          <SegmentedControl
            aria-label="Font"
            options={FONT_OPTIONS}
            value={settings.font}
            onValueChange={(v) => update({ font: v as FontId })}
          />
          <p className="font-display text-xs uppercase">Score 0123456789</p>
          <p className="font-body text-lg">The quick brown snake jumps over the lazy fence.</p>
        </Field>
        <Toggle
          label="Reduced motion"
          checked={settings.reducedMotion}
          onCheckedChange={(v) => update({ reducedMotion: v })}
        />
      </Card>
      <Card className="flex flex-col gap-4">
        <CardTitle className="mb-0">Snake skin</CardTitle>
        <SkinPicker
          value={settings.skin}
          background={BOARD_BACKGROUNDS[settings.background]}
          onChange={(skin) => update({ skin })}
        />
      </Card>
      <Card className="flex flex-col gap-4">
        <CardTitle className="mb-0">Board</CardTitle>
        <BackgroundPicker
          value={settings.background}
          skin={SNAKE_SKINS[settings.skin]}
          onChange={(background) => update({ background })}
        />
      </Card>
    </>
  )
}

export function GameSettings() {
  const { settings, update } = useSettings()
  return (
    <>
      <Card className="flex flex-col gap-4">
        <CardTitle className="mb-0">Difficulty</CardTitle>
        <DifficultyPicker
          value={settings.difficulty}
          customRules={settings.customRules}
          onChange={(difficulty) => update({ difficulty })}
        />
        <p className="font-body text-base text-fg-muted">
          Easy, Normal, Hard and Insane keep a leaderboard. Custom games don&apos;t, because their rules differ.
        </p>
      </Card>
      <Card className="flex flex-col gap-4">
        <CardTitle className="mb-0">Custom rules</CardTitle>
        <p className="font-body text-base text-fg-muted">
          {settings.difficulty === "custom"
            ? "These rules are used when you play."
            : "Used when the difficulty is Custom."}
        </p>
        <RulesForm rules={settings.customRules} onChange={(customRules) => update({ customRules })} />
        {settings.difficulty !== "custom" ? (
          <div>
            <Button size="sm" variant="secondary" onClick={() => update({ difficulty: "custom" })}>
              Play with these rules
            </Button>
          </div>
        ) : null}
      </Card>
    </>
  )
}

export function ControlsSettings() {
  const { settings, update } = useSettings()
  return (
    <>
      <Card className="flex flex-col gap-4">
        <CardTitle className="mb-0">Keyboard</CardTitle>
        <KeyBindingEditor bindings={settings.keyBindings} onChange={(keyBindings) => update({ keyBindings })} />
      </Card>
      <Card className="flex flex-col gap-5">
        <CardTitle className="mb-0">Touch</CardTitle>
        <Field label="Show touch controls" hint="Auto = on phones and tablets only.">
          <SegmentedControl
            aria-label="Show touch controls"
            options={TOUCH_OPTIONS}
            value={settings.touchControls}
            onValueChange={(v) => update({ touchControls: v as TouchControlsMode })}
          />
        </Field>
        <Field label="Steer with" hint="Swipe anywhere on the board, or tap the arrows below it.">
          <SegmentedControl
            aria-label="Steer with"
            options={SCHEME_OPTIONS}
            value={settings.controlScheme}
            onValueChange={(v) => update({ controlScheme: v as ControlScheme })}
          />
        </Field>
        {settings.controlScheme === "dpad" ? (
          <>
            <Field label="D-pad size">
              <SegmentedControl
                aria-label="D-pad size"
                options={SIZE_OPTIONS}
                value={settings.dpadSize}
                onValueChange={(v) => update({ dpadSize: v as DpadSize })}
              />
            </Field>
            <Field label="Hand" hint="Which side the D-pad sits on.">
              <SegmentedControl
                aria-label="Hand"
                options={HAND_OPTIONS}
                value={settings.handedness}
                onValueChange={(v) => update({ handedness: v as Handedness })}
              />
            </Field>
          </>
        ) : null}
        <Toggle
          label="Vibration (Android)"
          checked={settings.haptics}
          onCheckedChange={(haptics) => update({ haptics })}
        />
      </Card>
    </>
  )
}

export function SoundSettings() {
  const { settings, update } = useSettings()
  const { sound } = useFeedback()
  return (
    <Card className="flex flex-col gap-5">
      <CardTitle className="mb-0">Sound</CardTitle>
      <Toggle label="Sound effects" checked={settings.soundOn} onCheckedChange={(soundOn) => update({ soundOn })} />
      <Field label={`Volume: ${Math.round(settings.volume * 100)}%`}>
        <Slider
          label="Volume"
          min={0}
          max={100}
          step={5}
          disabled={!settings.soundOn}
          value={Math.round(settings.volume * 100)}
          onValueChange={(v) => update({ volume: v / 100 })}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" disabled={!settings.soundOn} onClick={() => sound("eat")}>Eat</Button>
        <Button size="sm" variant="secondary" disabled={!settings.soundOn} onClick={() => sound("turn")}>Turn</Button>
        <Button size="sm" variant="secondary" disabled={!settings.soundOn} onClick={() => sound("die")}>Crash</Button>
        <Button size="sm" variant="secondary" disabled={!settings.soundOn} onClick={() => sound("win")}>Win</Button>
      </div>
    </Card>
  )
}

export function DataSettings() {
  const { reset } = useSettings()
  const { toast } = useToast()
  return (
    <Card className="flex flex-col gap-4">
      <CardTitle className="mb-0">Data</CardTitle>
      <div className="flex flex-wrap gap-3">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="secondary">Reset settings</Button>
          </AlertDialogTrigger>
          <AlertDialogContent
            title="Reset settings?"
            description="Theme, skin, keys, rules and the other settings go back to their defaults. Your scores are kept."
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
  )
}
