"use client"

import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/Dialog"
import { Kbd } from "@/components/ui/Kbd"

/**
 * Shown when the snake dies. It can only be left with a button (no Esc / close), because
 * the player has to choose: play again or go back to the menu.
 */
export function GameOverPanel({
  open,
  score,
  best,
  onRestart,
  onQuit,
}: {
  open: boolean
  score: number
  /** Best score BEFORE this game, so "New best" can be shown. */
  best: number
  onRestart: () => void
  onQuit: () => void
}) {
  const isNewBest = score > best
  return (
    <Dialog open={open}>
      <DialogContent title="Game over" hideClose>
        <div className="flex flex-col items-center gap-2 py-2">
          <span className="font-body text-sm uppercase tracking-wide text-fg-muted">Final score</span>
          <span className="font-mono text-7xl leading-none text-hud-text tabular-nums">{score}</span>
          {isNewBest ? (
            <Badge variant="accent">New best</Badge>
          ) : (
            <span className="font-body text-base text-fg-muted">Best: {best}</span>
          )}
        </div>
        <DialogFooter className="justify-between">
          <Button variant="ghost" onClick={onQuit}>Menu</Button>
          {/* autoFocus: Space (the primary key) should press this, not "Menu". */}
          <Button autoFocus onClick={onRestart}>
            Play again <Kbd className="text-fg">Space</Kbd>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
