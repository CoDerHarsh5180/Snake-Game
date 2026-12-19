"use client"

import { useState } from "react"
import { Button } from "@/components/ui/Button"
import { PageHeader } from "@/components/ui/PageHeader"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs"
import { useTopScores } from "@/hooks/useSettings"
import { DIFFICULTY_PRESETS, type DifficultyId } from "@/lib/engine"
import Link from "next/link"

const LEVELS = Object.values(DIFFICULTY_PRESETS)

function ScoreList({ difficulty }: { difficulty: DifficultyId }) {
  const scores = useTopScores(difficulty).slice(0, 10)
  if (scores.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3 py-6">
        <p className="font-body text-lg text-fg-muted">No scores yet on {DIFFICULTY_PRESETS[difficulty].label}.</p>
        <Button asChild size="sm">
          <Link href="/play/solo">Play</Link>
        </Button>
      </div>
    )
  }
  return (
    <ol className="flex flex-col">
      {scores.map((e, i) => (
        <li key={`${e.at}-${i}`} className="flex items-baseline gap-4 border-b-2 border-border py-2">
          <span className="w-8 font-mono text-2xl text-fg-muted">{i + 1}.</span>
          <span className="flex-1 font-mono text-3xl text-hud-text tabular-nums">{e.score}</span>
          <span className="font-body text-base text-fg-muted">{new Date(e.at).toLocaleDateString()}</span>
        </li>
      ))}
    </ol>
  )
}

/** Local top 10 per difficulty. The global leaderboard replaces the data source later (Phase 4). */
export function LocalLeaderboard() {
  const [level, setLevel] = useState<string>("normal")
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8">
      <PageHeader title="Leaderboard" description="Your best games on this device." />
      <Tabs value={level} onValueChange={setLevel}>
        <TabsList>
          {LEVELS.map((l) => (
            <TabsTrigger key={l.id} value={l.id}>
              {l.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {LEVELS.map((l) => (
          <TabsContent key={l.id} value={l.id}>
            <ScoreList difficulty={l.id} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}
