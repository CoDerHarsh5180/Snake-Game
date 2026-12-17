import { Plus, Settings, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Card, CardTitle } from "@/components/ui/Card"
import { ColorSwatch } from "@/components/ui/ColorSwatch"
import { IconButton } from "@/components/ui/IconButton"
import { Input } from "@/components/ui/Input"
import { Kbd } from "@/components/ui/Kbd"
import { Label } from "@/components/ui/Label"
import { Skeleton } from "@/components/ui/Skeleton"
import { Spinner } from "@/components/ui/Spinner"
import { Grid, Stack } from "@/components/ui/Stack"
import { VisuallyHidden } from "@/components/ui/VisuallyHidden"
import { Section, Sub } from "./Section"

const VARIANTS = ["primary", "secondary", "ghost", "danger"] as const
const SIZES = ["sm", "md", "lg"] as const

export function PrimitiveSections() {
  return (
    <>
      <Section id="button" title="Button">
        {VARIANTS.map((v) => (
          <Sub key={v} title={v}>
            <Stack direction="row" wrap align="center" gap={3}>
              {SIZES.map((s) => <Button key={s} variant={v} size={s}>{s} button</Button>)}
              <Button variant={v} disabled>Disabled</Button>
            </Stack>
          </Sub>
        ))}
        <Sub title="asChild (rendered as a link)">
          <Stack direction="row" gap={3}>
            <Button asChild variant="secondary"><a href="#button">Link button</a></Button>
          </Stack>
        </Sub>
      </Section>

      <Section id="icon-button" title="IconButton">
        <Stack direction="row" wrap align="center" gap={3}>
          {SIZES.map((s) => <IconButton key={s} size={s} aria-label={`Settings ${s}`} icon={<Settings className="size-4" />} />)}
          <IconButton variant="primary" aria-label="Add" icon={<Plus className="size-4" />} />
          <IconButton variant="danger" aria-label="Delete" icon={<Trash2 className="size-4" />} />
          <IconButton variant="secondary" aria-label="Disabled" disabled icon={<Settings className="size-4" />} />
        </Stack>
      </Section>

      <Section id="card" title="Card">
        <Grid cols={3} gap={4}>
          <Card><CardTitle>Raised</CardTitle><p className="font-body text-fg-muted">Default panel.</p></Card>
          <Card variant="outlined"><CardTitle>Outlined</CardTitle><p className="font-body text-fg-muted">No fill, no shadow.</p></Card>
          <Card variant="accent"><CardTitle>Accent</CardTitle><p className="font-body text-fg-muted">Glow for highlights.</p></Card>
        </Grid>
      </Section>

      <Section id="badge-kbd" title="Badge and Kbd">
        <Stack direction="row" wrap align="center" gap={3}>
          <Badge>Neutral</Badge>
          <Badge variant="accent">Accent</Badge>
          <Badge variant="success">Success</Badge>
          <Badge variant="warning">Warning</Badge>
          <Badge variant="danger">Danger</Badge>
        </Stack>
        <Stack direction="row" wrap align="center" gap={3}>
          <span className="font-body">Pause:</span><Kbd>Space</Kbd><Kbd>Esc</Kbd><Kbd>P</Kbd>
          <span className="font-body">Steer:</span><Kbd>↑</Kbd><Kbd>↓</Kbd><Kbd>←</Kbd><Kbd>→</Kbd>
        </Stack>
      </Section>

      <Section id="form" title="Input, Label, VisuallyHidden">
        <Grid cols={2} gap={6}>
          <Stack gap={2}>
            <Label htmlFor="d-name">Player name</Label>
            <Input id="d-name" placeholder="Type here" />
          </Stack>
          <Stack gap={2}>
            <Label htmlFor="d-bad">Invalid</Label>
            <Input id="d-bad" invalid defaultValue="Oops" />
          </Stack>
          <Stack gap={2}>
            <Label htmlFor="d-off">Disabled</Label>
            <Input id="d-off" disabled defaultValue="Locked" />
          </Stack>
          <Stack gap={2}>
            <Label htmlFor="d-search">
              <VisuallyHidden>Search (label hidden visually)</VisuallyHidden>
              Visible label with hidden extra text
            </Label>
            <Input id="d-search" placeholder="Screen readers also hear the hidden text" />
          </Stack>
        </Grid>
      </Section>

      <Section id="layout" title="Stack and Grid">
        <Sub title="Stack row, gap 3">
          <Stack direction="row" gap={3}>
            {[1, 2, 3].map((n) => <div key={n} className="bg-surface-raised border-2 border-border px-4 py-2 font-mono">{n}</div>)}
          </Stack>
        </Sub>
        <Sub title="Grid cols 4 (2 on narrow screens)">
          <Grid cols={4} gap={3}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <div key={n} className="bg-surface-raised border-2 border-border px-4 py-2 font-mono">{n}</div>)}
          </Grid>
        </Sub>
      </Section>

      <Section id="loading" title="Spinner and Skeleton">
        <Stack direction="row" align="center" gap={6}>
          <Spinner />
          <Stack gap={2} className="flex-1">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-16 w-full" />
          </Stack>
        </Stack>
      </Section>

      <Section id="swatch" title="ColorSwatch">
        <Grid cols={4} gap={4}>
          <ColorSwatch token="--accent" />
          <ColorSwatch token="--player-2" label="player-2" />
        </Grid>
      </Section>
    </>
  )
}
