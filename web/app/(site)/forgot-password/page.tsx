import type { Metadata } from "next"
import { ForgotPasswordScreen } from "@/components/features/AuthScreens"

export const metadata: Metadata = { title: "Forgot password | Snake" }

export default function ForgotPasswordPage() {
  return <ForgotPasswordScreen />
}
