import { z } from "zod";

// Reusable pieces
const username = z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(20, "Username must be at most 20 characters")
    .refine((name) => !name.includes("@"), "Username cannot contain @");

const email = z.string().trim().email("Enter a valid email");

const passwordMax = 128;

// Rules for any new password (signup, reset).
const newPassword = z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(passwordMax, "Password is too long");

const code = z.string().trim().regex(/^\d{6}$/, "The code is 6 digits");

// Signup: strict rules for new accounts
export const signupSchema = z.object({ username, email, password: newPassword });

// Login: only "is something there?"
export const loginSchema = z.object({
    login: z.string().trim().min(1, "Enter your username or email"),
    password: z.string().min(1, "Enter your password").max(passwordMax, "Password is too long"),
});

export const verifySchema = z.object({ email, code });

// Resend a verification code, or ask for a password reset code.
export const emailSchema = z.object({ email });

export const resetPasswordSchema = z.object({ email, code, password: newPassword });
