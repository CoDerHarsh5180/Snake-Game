"use client"

import Link from "next/link"
import { useId, useState } from "react"
import { Countdown } from "@/components/game/Countdown"
import { OnlineRulesForm } from "@/components/game/OnlineRulesForm"
import { SkinPicker } from "@/components/game/SkinPicker"
import { Avatar } from "@/components/ui/Avatar"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogTrigger } from "@/components/ui/Dialog"
import { Input } from "@/components/ui/Input"
import { Label } from "@/components/ui/Label"
import { useToast } from "@/components/ui/Toast"
import { useSettings } from "@/hooks/useSettings"
import { ApiError } from "@/lib/api/client"
import { MAX_ROOM_PLAYERS, MIN_ROOM_PLAYERS, ROOM_CODE_LENGTH, type Room } from "@/lib/api/rooms"
import { DEFAULT_ONLINE_RULES, sanitizeOnlineRules, type OnlineRules } from "@/lib/engine"
import { describeRules } from "@/lib/onlineRules"
import { BOARD_BACKGROUNDS } from "@/lib/render/skins"

// Scrolls inside itself on small screens, with a scrollbar in the theme's colors.
const TALL_DIALOG = "max-h-[90dvh] max-w-2xl overflow-y-auto [scrollbar-color:var(--border-strong)_transparent]"

const errorMessage = (err: unknown) => (err instanceof ApiError ? err.message : "Something went wrong")

/** Not in a room yet: create one, or join a friend's by code. */
export function RoomEntry({
  onCreate,
  onJoin,
}: {
  onCreate: () => Promise<unknown>
  onJoin: (code: string) => Promise<unknown>
}) {
  const id = useId()
  const [code, setCode] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <Button size="lg" disabled={busy} onClick={() => run(onCreate)}>
        Create room
      </Button>
      <form
        className="flex flex-col gap-2 text-left"
        onSubmit={(e) => {
          e.preventDefault()
          void run(() => onJoin(code))
        }}
      >
        <Label htmlFor={id}>Room code</Label>
        <div className="flex gap-3">
          <Input
            id={id}
            required
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            className="font-mono text-2xl tracking-widest"
            value={code}
            onChange={(e) => {
              // Codes are often pasted with spaces around them.
              const letters = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "")
              setCode(letters.slice(0, ROOM_CODE_LENGTH))
            }}
            invalid={!!error}
            aria-describedby={error ? `${id}-error` : undefined}
          />
          <Button type="submit" variant="secondary" disabled={busy || code.length < ROOM_CODE_LENGTH}>
            Join
          </Button>
        </div>
        {error ? (
          <p id={`${id}-error`} role="alert" className="font-body text-danger">
            {error}
          </p>
        ) : null}
      </form>
      <Link href="/matches" className="self-center font-body text-accent underline">
        Match history
      </Link>
    </div>
  )
}

/** The host edits a copy and saves it, so the others don't see every small step of a slider. */
function RulesDialog({ rules, onSave }: { rules: OnlineRules; onSave: (rules: OnlineRules) => Promise<unknown> }) {
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(rules)

  async function save() {
    try {
      await onSave(sanitizeOnlineRules(draft))
      setOpen(false)
    } catch (err) {
      toast({ title: "Couldn't change the rules", description: errorMessage(err), variant: "danger" })
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft(rules)
        setOpen(next)
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">
          Change rules
        </Button>
      </DialogTrigger>
      <DialogContent title="Match rules" className={TALL_DIALOG}>
        <OnlineRulesForm rules={draft} onChange={setDraft} />
        <DialogFooter>
          <Button variant="ghost" onClick={() => setDraft(DEFAULT_ONLINE_RULES)}>
            Reset
          </Button>
          <Button onClick={save}>Save rules</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Changes the skin in the player's settings; the room follows it. */
function SkinDialog() {
  const { settings, update } = useSettings()
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">
          Change skin
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Your skin"
        description="In a match, the head always has your player color."
        className={TALL_DIALOG}
      >
        <SkinPicker
          value={settings.skin}
          onChange={(skin) => update({ skin })}
          background={BOARD_BACKGROUNDS[settings.background]}
        />
        <DialogFooter>
          <DialogClose asChild>
            <Button>Done</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** In a room: the code to share, who is here, start (host only) and a way out. */
export function RoomLobby({
  room,
  countdown,
  userId,
  onLeave,
  onStart,
  onRules,
}: {
  room: Room
  countdown: number | null
  userId: string
  onLeave: () => Promise<unknown>
  /** Shows its own errors. */
  onStart: () => Promise<unknown>
  onRules: (rules: OnlineRules) => Promise<unknown>
}) {
  const { toast } = useToast()
  const [leaving, setLeaving] = useState(false)
  const [starting, setStarting] = useState(false)
  const playing = room.status === "playing"
  const isHost = room.hostId === userId
  const enoughPlayers = room.players.length >= MIN_ROOM_PLAYERS

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(room.code)
      toast({ title: "Code copied", variant: "success" })
    } catch {
      toast({ title: "Couldn't copy the code", variant: "danger" })
    }
  }

  async function start() {
    setStarting(true)
    await onStart()
    setStarting(false)
  }

  async function leave() {
    setLeaving(true)
    try {
      await onLeave()
    } catch (err) {
      toast({ title: "Couldn't leave the room", description: errorMessage(err), variant: "danger" })
      setLeaving(false)
    }
  }

  return (
    <div className="flex w-full flex-col gap-6">
      {playing ? (
        <div className="relative h-32">
          <Countdown value={countdown} />
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <p className="font-body text-fg-muted">Share this code with your friends.</p>
          <p className="font-mono text-5xl tracking-widest text-accent">{room.code}</p>
          <Button size="sm" variant="secondary" onClick={copyCode}>
            Copy code
          </Button>
        </div>
      )}
      <div className="flex flex-col text-left">
        <p role="status" className="font-body text-fg-muted">
          Players: {room.players.length} of {MAX_ROOM_PLAYERS}
        </p>
        <ul className="flex flex-col">
          {room.players.map((p) => (
            <li key={p.userId} className="flex items-center gap-3 border-b-2 border-border py-3">
              <Avatar size="sm" alt="" fallback={p.username.slice(0, 1)} />
              <span className="min-w-0 flex-1 truncate text-lg text-fg">
                {p.username}
                {p.userId === userId ? <span className="text-fg-muted"> (you)</span> : null}
              </span>
              {p.userId === room.hostId ? <Badge variant="accent">Host</Badge> : null}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-3">
        <p className="font-body text-fg-muted">Rules: {describeRules(room.rules)}.</p>
        {playing ? null : (
          <div className="flex flex-wrap justify-center gap-3">
            {isHost ? <RulesDialog rules={room.rules} onSave={onRules} /> : null}
            <SkinDialog />
          </div>
        )}
      </div>
      {playing ? null : isHost && enoughPlayers ? (
        <Button size="lg" disabled={starting} onClick={start}>
          Start match
        </Button>
      ) : (
        <p className="font-body text-fg-muted">
          {enoughPlayers ? "Waiting for the host to start." : "Waiting for one more player."}
        </p>
      )}
      <Button variant="ghost" disabled={leaving} onClick={leave}>
        Leave room
      </Button>
    </div>
  )
}
