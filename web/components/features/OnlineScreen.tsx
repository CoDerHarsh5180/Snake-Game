"use client"

import Link from "next/link"
import { useEffect } from "react"
import { RoomEntry, RoomLobby } from "@/components/features/Lobby"
import { OnlineMatch } from "@/components/features/OnlineMatch"
import { Badge, type BadgeProps } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { ScreenCenter } from "@/components/ui/ScreenCenter"
import { Spinner } from "@/components/ui/Spinner"
import { useToast } from "@/components/ui/Toast"
import { useGameSocket, type ConnectionStatus } from "@/hooks/useGameSocket"
import { useMatch } from "@/hooks/useMatch"
import { useRoom } from "@/hooks/useRoom"
import { useSession } from "@/hooks/useSession"
import { useSettings } from "@/hooks/useSettings"
import { ApiError } from "@/lib/api/client"
import { MIN_ROOM_PLAYERS, roomsApi } from "@/lib/api/rooms"

/** /play/online: guests are asked to log in, players create or join a room. */
export function OnlineScreen() {
  const session = useSession()

  if (session.status === "loading") {
    return (
      <ScreenCenter>
        <Spinner />
      </ScreenCenter>
    )
  }
  if (session.status === "guest") return <OnlineCard text="Log in to play online." login />
  // Another account needs its own connection.
  return <Connection key={session.user.id} userId={session.user.id} />
}

type Offline = Exclude<ConnectionStatus, "online">
const STATUS: Record<Offline, { label: string; variant: BadgeProps["variant"]; text: string }> = {
  connecting: { label: "Connecting", variant: "neutral", text: "Connecting to the game server." },
  offline: { label: "Offline", variant: "warning", text: "Can't reach the game server. Trying again." },
  replaced: { label: "Open elsewhere", variant: "neutral", text: "You are playing in another tab." },
}

function Connection({ userId }: { userId: string }) {
  const { status, takeOver } = useGameSocket()
  const { room, countdown, create, join, leave, start, setRules } = useRoom()
  const { match, steer, close } = useMatch()
  const { toast } = useToast()
  const { skin } = useSettings().settings

  // The others see the skin from this player's settings, also after a change or a reconnect.
  useEffect(() => {
    if (status === "online") roomsApi.setSkin(skin).catch(() => {}) // only looks: not worth an error
  }, [status, skin])

  async function startMatch() {
    try {
      await start()
    } catch (err) {
      const description = err instanceof ApiError ? err.message : undefined
      toast({ title: "Couldn't start the match", description, variant: "danger" })
    }
  }

  if (status !== "online") {
    const { label, variant, text } = STATUS[status]
    return (
      <OnlineCard badge={<Badge variant={variant}>{label}</Badge>} text={text}>
        {status === "replaced" ? <Button onClick={takeOver}>Play here</Button> : null}
      </OnlineCard>
    )
  }
  if (room && match) {
    const leaveMatch = () =>
      leave()
        .then(close)
        .catch(() => toast({ title: "Couldn't leave the room", variant: "danger" }))
    const canStart = room.status === "lobby" && room.hostId === userId && room.players.length >= MIN_ROOM_PLAYERS
    return (
      <OnlineMatch
        match={match}
        userId={userId}
        onSteer={steer}
        onRematch={canStart ? startMatch : null}
        onClose={close}
        onLeave={leaveMatch}
      />
    )
  }
  return (
    <OnlineCard>
      {room ? (
        <RoomLobby
          key={room.code}
          room={room}
          countdown={countdown}
          userId={userId}
          onLeave={leave}
          onStart={startMatch}
          onRules={setRules}
        />
      ) : (
        <RoomEntry onCreate={create} onJoin={join} />
      )}
    </OnlineCard>
  )
}

type OnlineCardProps = { badge?: React.ReactNode; text?: string; login?: boolean; children?: React.ReactNode }

function OnlineCard({ badge, text, login = false, children }: OnlineCardProps) {
  return (
    <ScreenCenter>
      <Card className="flex w-full max-w-sm flex-col items-center gap-6">
        <h1 className="font-display text-lg uppercase text-accent">Play online</h1>
        {text ? (
          <div role="status" className="flex flex-col items-center gap-3">
            {badge}
            <p className="font-body text-fg-muted">{text}</p>
          </div>
        ) : null}
        {children}
        {login ? (
          <Button asChild>
            <Link href="/login">Log in</Link>
          </Button>
        ) : null}
      </Card>
    </ScreenCenter>
  )
}
