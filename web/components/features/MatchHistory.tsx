"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { PageHeader } from "@/components/ui/PageHeader"
import { ScreenCenter } from "@/components/ui/ScreenCenter"
import { Spinner } from "@/components/ui/Spinner"
import { cn } from "@/components/ui/cn"
import { useSession } from "@/hooks/useSession"
import { ApiError } from "@/lib/api/client"
import { matchesApi, type MatchesPage, type PastMatch } from "@/lib/api/matches"
import { describeRules } from "@/lib/onlineRules"

/** /matches: guests are asked to log in, players see their finished online matches. */
export function MatchHistory() {
  const session = useSession()
  if (session.status === "loading") {
    return (
      <ScreenCenter>
        <Spinner />
      </ScreenCenter>
    )
  }
  if (session.status === "guest") {
    return (
      <ScreenCenter>
        <Card className="flex w-full max-w-sm flex-col items-center gap-6">
          <h1 className="font-display text-lg uppercase text-accent">Match history</h1>
          <p className="font-body text-fg-muted">Log in to see your online matches.</p>
          <Button asChild>
            <Link href="/login">Log in</Link>
          </Button>
        </Card>
      </ScreenCenter>
    )
  }
  return <History key={session.user.id} userId={session.user.id} />
}

function History({ userId }: { userId: string }) {
  const [page, setPage] = useState(1)
  const [attempt, setAttempt] = useState(0) // bumped to load again
  const [data, setData] = useState<MatchesPage | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let stale = false // a newer load started, or the screen closed
    matchesApi
      .list(page)
      .then((next) => {
        if (stale) return
        setData(next)
        setError(null)
      })
      .catch((err) => {
        if (!stale) setError(err instanceof ApiError ? err.message : "Something went wrong")
      })
    return () => {
      stale = true
    }
  }, [page, attempt])

  function content() {
    if (error) {
      return (
        <div className="flex flex-col items-start gap-3 py-6">
          <p role="alert" className="font-body text-danger">
            {error}
          </p>
          <Button size="sm" variant="secondary" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </Button>
        </div>
      )
    }
    if (!data) return <Spinner className="py-6" />
    if (data.matches.length === 0 && data.page === 1) {
      return (
        <div className="flex flex-col items-start gap-3 py-6">
          <p className="text-lg text-fg-muted">No online matches yet.</p>
          <Button asChild size="sm">
            <Link href="/play/online">Play online</Link>
          </Button>
        </div>
      )
    }
    const loading = data.page !== page
    return (
      <>
        <ul className="flex flex-col gap-4">
          {data.matches.map((m) => (
            <MatchCard key={m.id} match={m} userId={userId} />
          ))}
        </ul>
        {data.page > 1 || data.has_next ? (
          <nav aria-label="Match pages" className="flex items-center justify-between gap-3">
            <Button size="sm" variant="secondary" disabled={loading || data.page === 1} onClick={() => setPage(data.page - 1)}>
              Previous
            </Button>
            <span aria-live="polite" className="text-fg-muted">
              Page {data.page}
            </span>
            <Button size="sm" variant="secondary" disabled={loading || !data.has_next} onClick={() => setPage(data.page + 1)}>
              Next
            </Button>
          </nav>
        ) : null}
      </>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8">
      <PageHeader title="Match history" description="Your finished online matches." />
      {content()}
    </div>
  )
}

function MatchCard({ match, userId }: { match: PastMatch; userId: string }) {
  const me = match.players.find((p) => p.user_id === userId)
  const shared = match.players.filter((p) => p.place === 1).length > 1
  const seconds = Math.round(match.duration_ms / 1000)
  return (
    <li>
      <Card padding="sm" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {me?.place === 1 ? (
            <Badge variant={shared ? "neutral" : "success"}>{shared ? "Draw" : "Won"}</Badge>
          ) : (
            <Badge>Lost</Badge>
          )}
          <span className="font-body text-fg-muted">
            {new Date(match.ended_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
          </span>
          <span className="ml-auto font-mono text-xl text-fg-muted tabular-nums">
            {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
          </span>
        </div>
        <ol className="flex flex-col">
          {match.players.map((p) => (
            <li key={p.user_id} className={cn("flex items-baseline gap-3", p.user_id === userId ? "text-fg" : "text-fg-muted")}>
              <span className="w-6 font-mono text-xl">{p.place}.</span>
              <span className="min-w-0 flex-1 truncate font-body text-lg">{p.username}</span>
              <span className="font-mono text-2xl tabular-nums">{p.score}</span>
            </li>
          ))}
        </ol>
        <p className="font-body text-sm text-fg-muted">{describeRules(match.rules)}</p>
      </Card>
    </li>
  )
}
