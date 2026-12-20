import { api } from "./client"

/** The logged-in player, as the server sends it. The email is only ever sent to its owner. */
export type User = {
  id: string
  username: string
  email: string
  email_verified?: boolean
  created_at?: string
}

export type SignupInput = { username: string; email: string; password: string }
export type LoginInput = { login: string; password: string }
export type ResetInput = { email: string; code: string; password: string }

export const authApi = {
  signup: (body: SignupInput) => api<User>("/auth/signup", { method: "POST", body }),
  login: (body: LoginInput) => api<User>("/auth/login", { method: "POST", body }),
  me: () => api<User>("/auth/me"),
  logout: () => api<{ loggedOut: true }>("/auth/logout", { method: "POST" }),
  logoutAll: () => api<{ loggedOut: true }>("/auth/logout-all", { method: "POST" }),
  sendVerifyCode: (email: string) => api<{ sent: true }>("/auth/verify/send", { method: "POST", body: { email } }),
  /** Verifies the email and logs in. */
  verifyEmail: (body: { email: string; code: string }) => api<User>("/auth/verify", { method: "POST", body }),
  forgotPassword: (email: string) => api<{ sent: true }>("/auth/forgot-password", { method: "POST", body: { email } }),
  resetPassword: (body: ResetInput) => api<User>("/auth/reset-password", { method: "POST", body }),
}
