import { hash } from "@node-rs/argon2";
import { Router } from "express";
import { db } from "../db";
import { AppError } from "../errors";
import { sendOk } from "../response";
import { emailSchema, resetPasswordSchema, verifySchema } from "../Schema/authSchemas";
import { endGameConnection } from "../sockets";
import { checkOtp, emailOtp, WRONG_CODE } from "../utils/otp";
import { logIn } from "../utils/tokens";

// Routes that use the 6-digit email codes. Mounted under /auth.
export const emailCodesRouter = Router();

// No requireAuth on any of these: they are for people who can't log in yet (email not verified)
// or any more (forgot password). The email + the emailed code prove who they are instead.

// POST /auth/verify/send   { email }   Email a new verification code.
// Always answers the same (unknown email, already verified, cooldown), like forgot-password.
emailCodesRouter.post("/verify/send", async (req, res) => {
    const result = emailSchema.safeParse(req.body);
    if (!result.success) {
        throw new AppError(400, "validation_failed", result.error.issues[0].message);
    }

    const { rows } = await db.query(
        "SELECT id, email FROM users WHERE lower(email) = lower($1) AND NOT email_verified",
        [result.data.email],
    );
    if (rows[0]) await emailOtp(rows[0].id, rows[0].email, "verify_email");
    sendOk(res, { sent: true });
});

// POST /auth/verify   { email, code }   Verifies the email and logs the user in.
emailCodesRouter.post("/verify", async (req, res) => {
    const result = verifySchema.safeParse(req.body);
    if (!result.success) {
        throw new AppError(400, "validation_failed", result.error.issues[0].message);
    }
    const { email, code } = result.data;

    const { rows } = await db.query("SELECT id, username, email FROM users WHERE lower(email) = lower($1)", [email]);
    const user = rows[0];
    // Unknown email: the same error as a wrong code. (Already verified: no code exists, same error.)
    if (!user) throw new AppError(400, "invalid_code", WRONG_CODE);

    await checkOtp(user.id, "verify_email", code);
    await db.query("UPDATE users SET email_verified = true WHERE id = $1", [user.id]);

    await logIn(res, user.id);
    sendOk(res, { id: user.id, username: user.username, email: user.email, email_verified: true });
});

// POST /auth/forgot-password   { email }
// Always answers the same, whether the email has an account or not, so nobody can use it
// to find out which emails are registered.
emailCodesRouter.post("/forgot-password", async (req, res) => {
    const result = emailSchema.safeParse(req.body);
    if (!result.success) {
        throw new AppError(400, "validation_failed", result.error.issues[0].message);
    }

    const { rows } = await db.query("SELECT id, email FROM users WHERE lower(email) = lower($1)", [result.data.email]);
    if (rows[0]) {
        // During the cooldown nothing is sent, but the answer stays the same.
        await emailOtp(rows[0].id, rows[0].email, "reset_password");
    }
    sendOk(res, { sent: true });
});

// POST /auth/reset-password   { email, code, password }
// Sets the new password, logs out every device, then logs this one in.
emailCodesRouter.post("/reset-password", async (req, res) => {
    const result = resetPasswordSchema.safeParse(req.body);
    if (!result.success) {
        throw new AppError(400, "validation_failed", result.error.issues[0].message);
    }
    const { email, code, password } = result.data;

    const { rows } = await db.query(
        "SELECT id, username, email FROM users WHERE lower(email) = lower($1)",
        [email],
    );
    const user = rows[0];
    // Unknown email: the same error as a wrong code.
    if (!user) throw new AppError(400, "invalid_code", WRONG_CODE);

    await checkOtp(user.id, "reset_password", code);

    // The code arrived by email, so the email is proven too.
    await db.query("UPDATE users SET password_hash = $1, email_verified = true WHERE id = $2", [
        await hash(password),
        user.id,
    ]);
    await db.query("DELETE FROM refresh_tokens WHERE user_id = $1", [user.id]);
    endGameConnection(user.id);

    await logIn(res, user.id);
    sendOk(res, { id: user.id, username: user.username, email: user.email, email_verified: true });
});
