import Link from "next/link"
import { Button } from "@/components/ui/Button"
import { ScreenCenter } from "@/components/ui/ScreenCenter"

/** Main menu. */
export default function Home() {
  return (
    <ScreenCenter>
      <h1 className="font-display text-3xl uppercase text-accent sm:text-5xl">Snake</h1>
      <p className="max-w-prose font-body text-lg text-fg-muted">
        Eat, grow, don&apos;t crash. Arrow keys or WASD to steer, Space to pause.
      </p>
      <div className="flex flex-col gap-3">
        <Button asChild size="lg">
          <Link href="/play/solo">Play</Link>
        </Button>
        <Button asChild size="lg" variant="secondary">
          <Link href="/play/online">Play online</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/leaderboard">Leaderboard</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/settings">Settings</Link>
        </Button>
      </div>
    </ScreenCenter>
  )
}
