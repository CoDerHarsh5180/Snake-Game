"use client"

import Link from "next/link"
import { useId, useState } from "react"
import { AlertDialog, AlertDialogContent, AlertDialogTrigger } from "@/components/ui/AlertDialog"
import { Avatar } from "@/components/ui/Avatar"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { Input } from "@/components/ui/Input"
import { Label } from "@/components/ui/Label"
import { PageHeader } from "@/components/ui/PageHeader"
import { ScreenCenter } from "@/components/ui/ScreenCenter"
import { Spinner } from "@/components/ui/Spinner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs"
import { useToast } from "@/components/ui/Toast"
import { useFriends } from "@/hooks/useFriends"
import { useSession } from "@/hooks/useSession"
import { ApiError } from "@/lib/api/client"
import { friendsApi } from "@/lib/api/friends"

const errorMessage = (err: unknown) => (err instanceof ApiError ? err.message : "Something went wrong")
const day = (iso: string) => new Date(iso).toLocaleDateString()

/** /friends: guests are asked to log in, players see their friends and requests. */
export function FriendsScreen() {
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
          <h1 className="font-display text-lg uppercase text-accent">Friends</h1>
          <p className="font-body text-fg-muted">Log in to add friends.</p>
          <Button asChild>
            <Link href="/login">Log in</Link>
          </Button>
        </Card>
      </ScreenCenter>
    )
  }
  // Another account starts with fresh lists.
  return <Friends key={session.user.id} />
}

function Friends() {
  const { data, error, page, setPage, reload } = useFriends()
  const { toast } = useToast()
  const [tab, setTab] = useState("friends")
  const [busyId, setBusyId] = useState<string | null>(null)

  /** Runs one action on a player, then loads the lists again (also after an error: they may be out of date). */
  async function act(id: string, action: (id: string) => Promise<unknown>, done: string) {
    setBusyId(id)
    try {
      await action(id)
      toast({ title: done, variant: "success" })
    } catch (err) {
      toast({ title: "That didn't work", description: errorMessage(err), variant: "danger" })
    } finally {
      setBusyId(null)
      reload()
    }
  }

  function lists() {
    if (error) {
      return (
        <div className="flex flex-col items-start gap-3 py-6">
          <p role="alert" className="font-body text-danger">
            {error}
          </p>
          <Button size="sm" variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      )
    }
    if (!data) return <Spinner className="py-6" />

    const { friends, requests } = data
    const loadingPage = friends.page !== page
    return (
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="friends">Friends</TabsTrigger>
          <TabsTrigger value="received">Received ({requests.received.length})</TabsTrigger>
          <TabsTrigger value="sent">Sent ({requests.sent.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="friends">
          <PlayerList empty="No friends yet. Add one by username.">
            {friends.Friends.map((f) => (
              <PlayerRow key={f.id} username={f.username} detail={`Friends since ${day(f.accepted_at)}`}>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="sm" variant="ghost" disabled={busyId === f.id} aria-label={`Remove ${f.username}`}>
                      Remove
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent
                    title={`Remove ${f.username}?`}
                    description="You can send a new friend request later."
                    actionLabel="Remove"
                    destructive
                    onAction={() => act(f.id, friendsApi.remove, "Friend removed")}
                  />
                </AlertDialog>
              </PlayerRow>
            ))}
          </PlayerList>
          {friends.page > 1 || friends.has_next ? (
            <nav aria-label="Friends pages" className="flex items-center justify-between gap-3 pt-4">
              <Button
                size="sm"
                variant="secondary"
                disabled={loadingPage || friends.page === 1}
                onClick={() => setPage(friends.page - 1)}
              >
                Previous
              </Button>
              <span aria-live="polite" className="text-fg-muted">
                Page {friends.page}
              </span>
              <Button
                size="sm"
                variant="secondary"
                disabled={loadingPage || !friends.has_next}
                onClick={() => setPage(friends.page + 1)}
              >
                Next
              </Button>
            </nav>
          ) : null}
        </TabsContent>

        <TabsContent value="received">
          <PlayerList empty="No friend requests.">
            {requests.received.map((r) => (
              <PlayerRow key={r.id} username={r.username} detail={`Received ${day(r.created_at)}`}>
                <Button
                  size="sm"
                  disabled={busyId === r.id}
                  aria-label={`Accept ${r.username}`}
                  onClick={() => act(r.id, friendsApi.accept, `You and ${r.username} are friends`)}
                >
                  Accept
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busyId === r.id}
                  aria-label={`Decline ${r.username}`}
                  onClick={() => act(r.id, friendsApi.decline, "Request declined")}
                >
                  Decline
                </Button>
              </PlayerRow>
            ))}
          </PlayerList>
        </TabsContent>

        <TabsContent value="sent">
          <PlayerList empty="No requests waiting for an answer.">
            {requests.sent.map((r) => (
              <PlayerRow key={r.id} username={r.username} detail={`Sent ${day(r.created_at)}`}>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busyId === r.id}
                  aria-label={`Cancel request to ${r.username}`}
                  onClick={() => act(r.id, friendsApi.cancel, "Request cancelled")}
                >
                  Cancel
                </Button>
              </PlayerRow>
            ))}
          </PlayerList>
        </TabsContent>
      </Tabs>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8">
      <PageHeader title="Friends" description="Add players by their exact username." />
      <AddFriend
        onSent={() => {
          setTab("sent")
          reload()
        }}
      />
      {lists()}
    </div>
  )
}

function AddFriend({ onSent }: { onSent: () => void }) {
  const id = useId()
  const { toast } = useToast()
  const [username, setUsername] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await friendsApi.send(username)
      toast({ title: "Friend request sent", variant: "success" })
      setUsername("")
      onSent()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <Label htmlFor={id}>Username</Label>
      <div className="flex gap-3">
        <Input
          id={id}
          required
          maxLength={20}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <Button type="submit" disabled={busy}>
          Add friend
        </Button>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="font-body text-danger">
          {error}
        </p>
      ) : null}
    </form>
  )
}

function PlayerList({ empty, children }: { empty: string; children: React.ReactNode[] }) {
  if (children.length === 0) return <p className="py-6 text-lg text-fg-muted">{empty}</p>
  return <ul className="flex flex-col">{children}</ul>
}

function PlayerRow({ username, detail, children }: { username: string; detail: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-3 border-b-2 border-border py-3">
      <Avatar size="sm" alt="" fallback={username.slice(0, 1)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-lg text-fg">{username}</span>
        <span className="text-sm text-fg-muted">{detail}</span>
      </div>
      <div className="flex items-center gap-2">{children}</div>
    </li>
  )
}
