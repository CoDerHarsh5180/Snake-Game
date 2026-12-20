import type { Metadata } from "next"
import { VerifyScreen } from "@/components/features/AuthScreens"

export const metadata: Metadata = { title: "Verify email | Snake" }

/** /verify?email=... (the email is filled in when signup or login knew it). */
export default async function VerifyPage({ searchParams }: PageProps<"/verify">) {
  const { email } = await searchParams
  return <VerifyScreen email={typeof email === "string" ? email : undefined} />
}
