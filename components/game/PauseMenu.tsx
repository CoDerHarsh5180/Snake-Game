"use client"

import { Button } from "@/components/ui/Button"
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/Dialog"
import { ControlsHint } from "./ControlsHint"

/**
 * Shown while paused. Esc (or the close button) resumes; the game then runs a 3-2-1 countdown.
 * While it is open the game ignores keys (focus rule), so it never reacts to the same key twice.
 */
export function PauseMenu({
  open,
  onResume,
  onRestart,
  onQuit,
}: {
  open: boolean
  onResume: () => void
  onRestart: () => void
  onQuit: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onResume()}>
      <DialogContent title="Paused" description="The game continues after a 3-2-1 countdown.">
        <ControlsHint />
        <DialogFooter>
          <Button variant="ghost" onClick={onQuit}>Quit</Button>
          <Button variant="secondary" onClick={onRestart}>Restart</Button>
          <Button autoFocus onClick={onResume}>Resume</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
