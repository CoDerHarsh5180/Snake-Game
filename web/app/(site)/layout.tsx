import Link from "next/link"
import { AccountMenu } from "@/components/features/AccountMenu"
import { AppShell } from "@/components/ui/AppShell"
import { NavBar } from "@/components/ui/NavBar"

const NAV = [
  { href: "/play/solo", label: "Play" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/settings", label: "Settings" },
]

/** Frame for the real game screens. /design has its own shell and sits outside this group. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell header={<NavBar brand={<Link href="/">Snake</Link>} items={NAV} actions={<AccountMenu />} />}>
      {children}
    </AppShell>
  )
}
