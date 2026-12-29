"use client"

import Link from "next/link"
import { Avatar } from "@/components/ui/Avatar"
import { Button } from "@/components/ui/Button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu"
import { Skeleton } from "@/components/ui/Skeleton"
import { useToast } from "@/components/ui/Toast"
import { useSession } from "@/hooks/useSession"
import { ApiError } from "@/lib/api/client"
import { sessionStore } from "@/lib/api/session"

/** Right side of the header: "Log in" for guests, a menu with the username when logged in. */
export function AccountMenu() {
  const session = useSession()
  const { toast } = useToast()

  if (session.status === "loading") return <Skeleton className="h-8 w-24" />

  if (session.status === "guest") {
    return (
      <Button asChild size="sm" variant="secondary">
        <Link href="/login">Log in</Link>
      </Button>
    )
  }

  const { username } = session.user

  async function logout(everywhere: boolean) {
    try {
      await sessionStore.logout(everywhere)
      toast({ title: everywhere ? "Logged out on every device" : "Logged out" })
    } catch (err) {
      toast({
        title: "Couldn't log out",
        description: err instanceof ApiError ? err.message : undefined,
        variant: "danger",
      })
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="ghost" aria-label={`Account menu for ${username}`}>
          <Avatar size="sm" alt="" fallback={username.slice(0, 1)} className="size-6 border-0" />
          {username}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{username}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/friends">Friends</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/matches">Match history</Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => logout(false)}>Log out</DropdownMenuItem>
        <DropdownMenuItem destructive onSelect={() => logout(true)}>
          Log out everywhere
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
