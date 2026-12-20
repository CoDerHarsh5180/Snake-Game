import type { Metadata } from "next"
import { SignupScreen } from "@/components/features/AuthScreens"

export const metadata: Metadata = { title: "Sign up | Snake" }

export default function SignupPage() {
  return <SignupScreen />
}
