import type { Metadata } from "next"
import { LoginScreen } from "@/components/features/AuthScreens"

export const metadata: Metadata = { title: "Log in | Snake" }

export default function LoginPage() {
  return <LoginScreen />
}
