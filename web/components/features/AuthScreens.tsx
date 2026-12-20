"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useId, useState } from "react"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { Input, type InputProps } from "@/components/ui/Input"
import { Label } from "@/components/ui/Label"
import { ScreenCenter } from "@/components/ui/ScreenCenter"
import { useSession } from "@/hooks/useSession"
import { ApiError } from "@/lib/api/client"
import { sessionStore } from "@/lib/api/session"

function Field({ label, ...props }: InputProps & { label: string }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-2 text-left">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} required {...props} />
    </div>
  )
}

/** Frame shared by both screens: title, form, error line, link to the other screen. */
function AuthCard({
  title,
  submitLabel,
  onSubmit,
  footer,
  children,
}: {
  title: string
  submitLabel: string
  onSubmit: (form: FormData) => Promise<void>
  footer: React.ReactNode
  children: React.ReactNode
}) {
  const router = useRouter()
  const session = useSession()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Logged in (already, or just now): back to the menu.
  useEffect(() => {
    if (session.status === "user") router.replace("/")
  }, [session.status, router])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await onSubmit(new FormData(event.currentTarget))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong")
      setBusy(false)
    }
  }

  return (
    <ScreenCenter>
      <Card className="flex w-full max-w-sm flex-col gap-6">
        <h1 className="font-display text-lg uppercase text-accent">{title}</h1>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {children}
          {error ? (
            <p role="alert" className="text-left font-body text-danger">
              {error}
            </p>
          ) : null}
          <Button type="submit" disabled={busy}>
            {busy ? "Please wait…" : submitLabel}
          </Button>
        </form>
        <p className="font-body text-fg-muted">{footer}</p>
      </Card>
      <p className="max-w-sm font-body text-fg-muted">
        No account needed to play: guests keep their scores on this device.
      </p>
    </ScreenCenter>
  )
}

const text = (form: FormData, name: string) => String(form.get(name) ?? "")

export function LoginScreen() {
  return (
    <AuthCard
      title="Log in"
      submitLabel="Log in"
      onSubmit={(form) => sessionStore.login({ login: text(form, "login"), password: text(form, "password") })}
      footer={
        <>
          New here?{" "}
          <Link href="/signup" className="text-accent underline">
            Create an account
          </Link>
        </>
      }
    >
      <Field label="Email or username" name="login" autoComplete="username" autoFocus />
      <Field label="Password" name="password" type="password" autoComplete="current-password" />
    </AuthCard>
  )
}

export function SignupScreen() {
  return (
    <AuthCard
      title="Sign up"
      submitLabel="Create account"
      onSubmit={(form) =>
        sessionStore.signup({
          username: text(form, "username"),
          email: text(form, "email"),
          password: text(form, "password"),
        })
      }
      footer={
        <>
          Have an account?{" "}
          <Link href="/login" className="text-accent underline">
            Log in
          </Link>
        </>
      }
    >
      {/* Light checks here; the server's zod schema has the final say and its message is shown. */}
      <Field
        label="Username"
        name="username"
        autoComplete="username"
        minLength={3}
        maxLength={20}
        pattern="[^@]+"
        title="3 to 20 characters, no @"
        autoFocus
      />
      <Field label="Email" name="email" type="email" autoComplete="email" />
      <Field label="Password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} />
    </AuthCard>
  )
}
