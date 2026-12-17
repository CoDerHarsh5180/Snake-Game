"use client"

import { Settings } from "lucide-react"
import { AppShell } from "@/components/ui/AppShell"
import { Avatar } from "@/components/ui/Avatar"
import { Button } from "@/components/ui/Button"
import { IconButton } from "@/components/ui/IconButton"
import { NavBar } from "@/components/ui/NavBar"
import { PageHeader } from "@/components/ui/PageHeader"
import { ScreenCenter } from "@/components/ui/ScreenCenter"
import { Section, Sub } from "./Section"

const NAV = [
  { href: "#play", label: "Play" },
  { href: "#customize", label: "Customize" },
  { href: "#leaderboard", label: "Leaderboard" },
]

/** Layout components shown inside a bordered frame, since /design already has its own page shell. */
export function LayoutSections() {
  return (
    <Section id="page-layout" title="AppShell, NavBar, PageHeader, ScreenCenter">
      <Sub title="NavBar (activeHref=#customize) with actions slot">
        <div className="border-2 border-border-strong">
          <NavBar
            brand="Snake"
            items={NAV}
            activeHref="#customize"
            actions={
              <>
                <IconButton aria-label="Settings" icon={<Settings className="size-4" />} />
                <Avatar alt="You" fallback="ME" size="sm" />
              </>
            }
          />
        </div>
      </Sub>
      <Sub title="AppShell + PageHeader + ScreenCenter">
        <div className="h-96 overflow-auto border-2 border-border-strong">
          <AppShell
            className="min-h-full"
            header={<NavBar brand="Snake" items={NAV} activeHref="#play" />}
            footer={<footer className="border-t-2 border-border px-4 py-3 font-mono text-base text-fg-muted">v0.1</footer>}
          >
            <div className="mx-auto w-full max-w-5xl p-4">
              <PageHeader
                title="Settings"
                description="Controls, sound and rules."
                actions={<Button size="sm" variant="secondary">Reset</Button>}
              />
            </div>
            <ScreenCenter>
              <p className="font-display text-sm uppercase">Nothing here yet</p>
              <Button>Play</Button>
            </ScreenCenter>
          </AppShell>
        </div>
      </Sub>
    </Section>
  )
}
