"use client"

import { useState } from "react"
import { Menu, Pause } from "lucide-react"
import { Accordion, AccordionItem } from "@/components/ui/Accordion"
import { AlertDialog, AlertDialogContent, AlertDialogTrigger } from "@/components/ui/AlertDialog"
import { Avatar } from "@/components/ui/Avatar"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogTrigger } from "@/components/ui/Dialog"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu"
import { IconButton } from "@/components/ui/IconButton"
import { Label } from "@/components/ui/Label"
import { RadioCards } from "@/components/ui/RadioCards"
import { Reveal } from "@/components/ui/Reveal"
import { ScrollArea } from "@/components/ui/ScrollArea"
import { SegmentedControl } from "@/components/ui/SegmentedControl"
import { Select } from "@/components/ui/Select"
import { Slider } from "@/components/ui/Slider"
import { Grid, Stack } from "@/components/ui/Stack"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs"
import { useToast } from "@/components/ui/Toast"
import { Toggle } from "@/components/ui/Toggle"
import { Tooltip } from "@/components/ui/Tooltip"
import { Section, Sub } from "./Section"

const FONTS = [
  { value: "pixel", label: "Pixel" },
  { value: "mono", label: "Mono" },
  { value: "clean", label: "Clean", disabled: true },
]

export function InteractiveSections() {
  const { toast } = useToast()
  const [speed, setSpeed] = useState(40)
  const [difficulty, setDifficulty] = useState("normal")

  return (
    <>
      <Section id="dialog" title="Dialog and AlertDialog">
        <Stack direction="row" wrap gap={3}>
          <Dialog>
            <DialogTrigger asChild><Button>Open dialog</Button></DialogTrigger>
            <DialogContent title="Paused" description="Take a breath. The game resumes after a 3-2-1 countdown.">
              <DialogFooter>
                <DialogClose asChild><Button variant="secondary">Quit</Button></DialogClose>
                <DialogClose asChild><Button>Resume</Button></DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <AlertDialog>
            <AlertDialogTrigger asChild><Button variant="danger">Reset settings</Button></AlertDialogTrigger>
            <AlertDialogContent
              title="Reset settings?"
              description="All your settings go back to their defaults. This can't be undone."
              actionLabel="Reset"
              destructive
              onAction={() => toast({ title: "Settings reset", variant: "danger" })}
            />
          </AlertDialog>
        </Stack>
      </Section>

      <Section id="menus" title="Tooltip, DropdownMenu, Select">
        <Stack direction="row" wrap align="center" gap={4}>
          <Tooltip content="Pause (Space)">
            <IconButton variant="secondary" aria-label="Pause" icon={<Pause className="size-4" />} />
          </Tooltip>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary"><Menu className="size-4" /> Menu</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Profile</DropdownMenuLabel>
              <DropdownMenuItem>Customize</DropdownMenuItem>
              <DropdownMenuItem>Settings</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem destructive>Sign out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Stack gap={2} className="w-56">
            <Label htmlFor="d-font">Font</Label>
            <Select id="d-font" options={FONTS} defaultValue="pixel" />
          </Stack>
        </Stack>
      </Section>

      <Section id="toast" title="Toast">
        <Stack direction="row" wrap gap={3}>
          <Button variant="secondary" onClick={() => toast({ title: "New high score!", description: "1280 points" })}>Default</Button>
          <Button variant="secondary" onClick={() => toast({ title: "Saved", variant: "success" })}>Success</Button>
          <Button variant="secondary" onClick={() => toast({ title: "Connection lost", description: "Trying again…", variant: "danger" })}>Danger</Button>
        </Stack>
      </Section>

      <Section id="tabs" title="Tabs and Accordion">
        <Tabs defaultValue="controls">
          <TabsList>
            <TabsTrigger value="controls">Controls</TabsTrigger>
            <TabsTrigger value="sound">Sound</TabsTrigger>
            <TabsTrigger value="rules">Rules</TabsTrigger>
          </TabsList>
          <TabsContent value="controls">Arrows and WASD steer the snake.</TabsContent>
          <TabsContent value="sound">Music and effects volume.</TabsContent>
          <TabsContent value="rules">Walls, speed and food.</TabsContent>
        </Tabs>
        <Accordion type="single" collapsible defaultValue="a">
          <AccordionItem value="a" title="How do I pause?">Press Space, Esc or P. The game also pauses when you switch tabs.</AccordionItem>
          <AccordionItem value="b" title="Can I remap keys?">Yes. Every binding can be changed in Settings.</AccordionItem>
          <AccordionItem value="c" title="Is there multiplayer?">Online only, on one shared board, one player per device.</AccordionItem>
        </Accordion>
      </Section>

      <Section id="choices" title="SegmentedControl, RadioCards, Toggle, Slider">
        <Sub title="SegmentedControl">
          <Stack gap={2} align="start">
            <SegmentedControl
              aria-label="Difficulty"
              value={difficulty}
              onValueChange={setDifficulty}
              options={[{ value: "easy", label: "Easy" }, { value: "normal", label: "Normal" }, { value: "hard", label: "Hard" }, { value: "insane", label: "Insane" }]}
            />
            <span className="font-mono text-lg text-fg-muted">value: {difficulty}</span>
          </Stack>
        </Sub>
        <Sub title="RadioCards">
          <RadioCards
            aria-label="Snake skin"
            defaultValue="classic"
            options={[
              { value: "classic", title: "Classic", description: "Plain green blocks.", preview: <div className="h-6 w-full bg-player-1" /> },
              { value: "cyber", title: "Cyber", description: "Cool cyan.", preview: <div className="h-6 w-full bg-player-2" /> },
              { value: "gold", title: "Gold", description: "Warm amber.", preview: <div className="h-6 w-full bg-player-3" /> },
            ]}
          />
        </Sub>
        <Grid cols={2} gap={6}>
          <Sub title="Toggle">
            <Stack gap={3}>
              <Toggle label="Sound" defaultChecked />
              <Toggle label="Haptics" />
              <Toggle label="Disabled" disabled />
            </Stack>
          </Sub>
          <Sub title="Slider">
            <Slider label="Speed" showValue value={speed} onValueChange={setSpeed} />
          </Sub>
        </Grid>
      </Section>

      <Section id="data" title="Avatar, ScrollArea, Reveal">
        <Stack direction="row" align="center" gap={4}>
          <Avatar alt="Player one" fallback="P1" size="sm" />
          <Avatar alt="Player two" fallback="P2" />
          <Avatar alt="Player three" fallback="P3" size="lg" />
        </Stack>
        <ScrollArea className="h-40 w-full max-w-sm border-2 border-border-strong bg-surface-raised">
          <ol className="p-3 font-mono text-lg">
            {Array.from({ length: 20 }, (_, i) => (
              <li key={i} className="flex justify-between border-b border-border py-1">
                <span>{i + 1}. Player {i + 1}</span><span className="text-hud-text">{2000 - i * 90}</span>
              </li>
            ))}
          </ol>
        </ScrollArea>
        <Reveal>
          <Card variant="accent">This card slides in when it scrolls into view.</Card>
        </Reveal>
      </Section>
    </>
  )
}
