"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useId, useState } from "react"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { Input, type InputProps } from "@/components/ui/Input"
import { Label } from "@/components/ui/Label"
import { ScreenCenter } from "@/components/ui/ScreenCenter"
import { useToast } from "@/components/ui/Toast"
import { useSession } from "@/hooks/useSession"
import { authApi } from "@/lib/api/auth"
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

function CodeField({ autoFocus }: { autoFocus?: boolean }) {
  return (
    <Field
      label="6-digit code"
      name="code"
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="\d{6}"
      maxLength={6}
      title="The 6 digits from the email"
      autoFocus={autoFocus}
    />
  )
}

const errorMessage = (err: unknown) => (err instanceof ApiError ? err.message : "Something went wrong")

/** The /verify link, with the email filled in when we know it. */
const verifyHref = (email?: string) => (email ? `/verify?email=${encodeURIComponent(email)}` : "/verify")

/**
 * Frame for every account screen: title, form, error line, footer.
 * `onSubmit` may return a path to go to once it succeeds; otherwise the screen stays.
 * Logged-in visitors are sent to the menu (every account screen is for guests).
 */
function AuthCard({
  title,
  description,
  submitLabel,
  onSubmit,
  footer,
  children,
}: {
  title: string
  description?: React.ReactNode
  submitLabel: string
  onSubmit: (form: FormData) => Promise<string | void>
  footer?: React.ReactNode
  children: React.ReactNode
}) {
  const router = useRouter()
  const session = useSession()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Already logged in when the page opened (not "just logged in by this form").
  useEffect(() => {
    if (!busy && session.status === "user") router.replace("/")
  }, [busy, session.status, router])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const next = await onSubmit(new FormData(event.currentTarget))
      if (next) router.replace(next)
      else setBusy(false)
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <ScreenCenter>
      <Card className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex flex-col gap-3">
          <h1 className="font-display text-lg uppercase text-accent">{title}</h1>
          {description ? <p className="font-body text-fg-muted">{description}</p> : null}
        </div>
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
        {footer ? <div className="flex flex-col items-center gap-2 font-body text-fg-muted">{footer}</div> : null}
      </Card>
      <p className="max-w-sm font-body text-fg-muted">
        No account needed to play: guests keep their scores on this device.
      </p>
    </ScreenCenter>
  )
}

const text = (form: FormData, name: string) => String(form.get(name) ?? "")

const linkClass = "text-accent underline"

export function LoginScreen() {
  return (
    <AuthCard
      title="Log in"
      submitLabel="Log in"
      onSubmit={async (form) => {
        const login = text(form, "login")
        try {
          await sessionStore.login({ login, password: text(form, "password") })
          return "/"
        } catch (err) {
          // Right password, email not verified yet: the server just emailed a code.
          if (err instanceof ApiError && err.code === "email_not_verified") {
            return verifyHref(login.includes("@") ? login : undefined)
          }
          throw err
        }
      }}
      footer={
        <>
          <Link href="/forgot-password" className={linkClass}>
            Forgot password?
          </Link>
          <span>
            New here?{" "}
            <Link href="/signup" className={linkClass}>
              Create an account
            </Link>
          </span>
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
      onSubmit={async (form) => {
        const email = text(form, "email")
        await authApi.signup({ username: text(form, "username"), email, password: text(form, "password") })
        return verifyHref(email)
      }}
      footer={
        <span>
          Have an account?{" "}
          <Link href="/login" className={linkClass}>
            Log in
          </Link>
        </span>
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

/**
 * After signup (or a login refused because the email isn't verified). The right code verifies the
 * email and logs the player in. `email` comes from the URL when the previous screen knew it.
 */
export function VerifyScreen({ email: initialEmail = "" }: { email?: string }) {
  const { toast } = useToast()
  const [email, setEmail] = useState(initialEmail)

  async function resend() {
    if (!email) return toast({ title: "Enter your email first", variant: "danger" })
    await authApi.sendVerifyCode(email).catch(() => {})
    toast({ title: "If that email needs verifying, a new code is on its way" })
  }

  return (
    <AuthCard
      title="Verify email"
      description="Enter the 6-digit code we emailed you. It works for 10 minutes. You can log in once your email is verified."
      submitLabel="Verify"
      onSubmit={async (form) => {
        await sessionStore.verifyEmail(email, text(form, "code"))
        toast({ title: "Email verified", description: "You're logged in.", variant: "success" })
        return "/"
      }}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={resend}>
            Send a new code
          </Button>
          <Link href="/login" className={linkClass}>
            Back to log in
          </Link>
        </>
      }
    >
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoFocus={!initialEmail}
      />
      <CodeField autoFocus={!!initialEmail} />
    </AuthCard>
  )
}

/** Two steps: email → code + new password. A reset logs out every other device. */
export function ForgotPasswordScreen() {
  const { toast } = useToast()
  const [email, setEmail] = useState<string | null>(null)

  if (email === null) {
    return (
      <AuthCard
        title="Forgot password"
        description="Enter your account's email and we'll send you a code."
        submitLabel="Send code"
        onSubmit={async (form) => {
          const value = text(form, "email")
          await authApi.forgotPassword(value)
          setEmail(value)
        }}
        footer={
          <Link href="/login" className={linkClass}>
            Back to log in
          </Link>
        }
      >
        <Field label="Email" name="email" type="email" autoComplete="email" autoFocus />
      </AuthCard>
    )
  }

  async function resend() {
    await authApi.forgotPassword(email!).catch(() => {})
    toast({ title: "If that email has an account, a new code is on its way" })
  }

  return (
    <AuthCard
      title="New password"
      description={
        <>
          If <span className="text-fg">{email}</span> has an account, we sent it a code.
        </>
      }
      submitLabel="Set password"
      onSubmit={async (form) => {
        await sessionStore.resetPassword({ email, code: text(form, "code"), password: text(form, "password") })
        toast({ title: "Password changed", description: "Other devices were logged out.", variant: "success" })
        return "/"
      }}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={resend}>
            Send a new code
          </Button>
          <button type="button" className={linkClass} onClick={() => setEmail(null)}>
            Use a different email
          </button>
        </>
      }
    >
      <CodeField autoFocus />
      <Field
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        maxLength={128}
      />
    </AuthCard>
  )
}
