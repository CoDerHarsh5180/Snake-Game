"use client"

import { useState } from "react"
import { PageHeader } from "@/components/ui/PageHeader"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs"
import { ControlsSettings, DataSettings, GameSettings, LookSettings, SoundSettings } from "./settings/panels"

const TABS = [
  { id: "look", label: "Look", panel: <LookSettings /> },
  { id: "game", label: "Game", panel: <GameSettings /> },
  { id: "controls", label: "Controls", panel: <ControlsSettings /> },
  { id: "sound", label: "Sound", panel: <SoundSettings /> },
  { id: "data", label: "Data", panel: <DataSettings /> },
]

/** Everything the player can change, saved on this device. */
export function SettingsScreen() {
  const [tab, setTab] = useState("look")
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8">
      <PageHeader title="Settings" description="Saved on this device." />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          {TABS.map((t) => (
            <TabsTrigger key={t.id} value={t.id}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {TABS.map((t) => (
          <TabsContent key={t.id} value={t.id} className="flex flex-col gap-6">
            {t.panel}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}
