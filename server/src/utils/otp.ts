import { randomInt } from "node:crypto";
import { db } from "../db";
import { AppError } from "../errors";
import { mailer } from "../mailer";
import { hashToken } from "./tokens";

export type OtpPurpose = "verify_email" | "reset_password";

const MAX_ATTEMPTS = 5;

export const WRONG_CODE = "That code is wrong. Check it or ask for a new one.";

/**
 * Makes a new 6-digit code (replacing any old one) and returns it.
 * Returns null if a code was sent less than a minute ago (resend cooldown).
 */
export async function createOtp(userId: string, purpose: OtpPurpose): Promise<string | null> {
    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");

    // Insert, or replace the old code. The WHERE makes the replace do nothing during the
    // cooldown, and then no row comes back.
    const { rows } = await db.query(
        `INSERT INTO email_otps (user_id, purpose, code_hash, expires_at)
         VALUES ($1, $2, $3, now() + interval '10 minutes')
         ON CONFLICT (user_id, purpose) DO UPDATE
            SET code_hash = excluded.code_hash, attempts = 0,
                expires_at = excluded.expires_at, created_at = now()
            WHERE email_otps.created_at < now() - interval '60 seconds'
         RETURNING id`,
        [userId, purpose, hashToken(code)],
    );
    return rows.length > 0 ? code : null;
}

const EMAIL_TEXT: Record<OtpPurpose, { subject: string; text: string }> = {
    verify_email: { subject: "Verify your Snake account", text: "Your code to verify your email:" },
    reset_password: { subject: "Reset your Snake password", text: "Your code to reset your password:" },
};

/** Makes a code and emails it. Returns false (and sends nothing) during the cooldown. */
export async function emailOtp(userId: string, to: string, purpose: OtpPurpose): Promise<boolean> {
    const code = await createOtp(userId, purpose);
    if (!code) return false;
    const { subject, text } = EMAIL_TEXT[purpose];
    await mailer.send(to, subject, `${text} ${code}\n\nIt works for 10 minutes. If you didn't ask for it, ignore this email.`);
    return true;
}

/** Checks a code. Throws if it is wrong, expired or used up; on success the code is deleted. */
export async function checkOtp(userId: string, purpose: OtpPurpose, code: string) {
    // Count the try first, in the same query that reads the code, so parallel guesses
    // can't get past the limit.
    const { rows } = await db.query(
        `UPDATE email_otps SET attempts = attempts + 1
         WHERE user_id = $1 AND purpose = $2
         RETURNING code_hash, attempts, expires_at > now() AS still_valid`,
        [userId, purpose],
    );
    const otp = rows[0];

    if (!otp) {
        throw new AppError(400, "invalid_code", WRONG_CODE);
    }
    if (otp.attempts > MAX_ATTEMPTS) {
        throw new AppError(400, "too_many_attempts", "Too many wrong tries. Ask for a new code.");
    }
    if (!otp.still_valid) {
        throw new AppError(400, "code_expired", "That code has expired. Ask for a new one.");
    }
    if (otp.code_hash !== hashToken(code)) {
        throw new AppError(400, "invalid_code", WRONG_CODE);
    }

    // Right code: single use.
    await db.query("DELETE FROM email_otps WHERE user_id = $1 AND purpose = $2", [userId, purpose]);
}
