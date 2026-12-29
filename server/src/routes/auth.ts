import { hash, verify } from "@node-rs/argon2";
import { Router } from "express";
import { db } from "../db";
import { AppError } from "../errors";
import { requireAuth } from "../middleware/requireAuth";
import { sendOk } from "../response";
import { loginSchema, signupSchema } from "../Schema/authSchemas";
import { endGameConnection } from "../sockets";
import { emailOtp } from "../utils/otp";
import { clearAuthCookies, hashToken, logIn } from "../utils/tokens";
export const authRouter = Router();

authRouter.post("/signup", async (req, res) => {
    const result = signupSchema.safeParse(req.body);
    if (!result.success) {
        throw new AppError(400, "validation_failed", result.error.issues[0].message);
    }
    const { username, email, password } = result.data;

    const passwordHash = await hash(password);

    let user;
    try {
        const { rows } = await db.query(
            `INSERT INTO users (username, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING id, username, email, created_at`,
            [username, email, passwordHash],
        );
        user = rows[0];
    } catch (err: any) {
        if (err.code === "23505" && err.constraint === "users_username_unique") {
            throw new AppError(409, "username_taken", "That username is taken");
        }
        if (err.code === "23505" && err.constraint === "users_email_unique") {
            throw new AppError(409, "email_taken", "That email is already registered");
        }
        throw err;
    }

    // No login yet: the account only works once the email is verified (POST /auth/verify logs in).
    await emailOtp(user.id, user.email, "verify_email");
    sendOk(res, { ...user, email_verified: false }, 201);
});

authRouter.post('/login', async (req, res)=>{
    const result = loginSchema.safeParse(req.body)
    
    if(!result.success){
        throw new AppError(400, "validation_failed", result.error.issues[0].message);
    }
    const {login, password} = result.data;
    const {rows} = await db.query(
        `SELECT id, username, email, password_hash, email_verified
        from users
        where lower(username) = lower($1) or lower(email) = lower($1)`
        ,[login]
    );
    const user = rows[0]
    if (!user || !user.password_hash || !(await verify(user.password_hash, password))) {
        throw new AppError(401, "invalid_credentials", "Wrong login or password");
    }

    // Checked only after the password is right, so this can't be used to probe accounts.
    if (!user.email_verified) {
        await emailOtp(user.id, user.email, "verify_email"); // a fresh code (nothing during the cooldown)
        throw new AppError(403, "email_not_verified", "Verify your email first. We emailed you a code.");
    }

    await logIn(res, user.id);
    sendOk(res, { id: user.id, username: user.username, email: user.email, email_verified: true });
});

authRouter.post("/refresh", async (req, res) => {
    const token = req.cookies.refresh_token;
    if (!token) {
        throw new AppError(401, "not_logged_in", "Please log in");
    }

    // Delete the old token and get its owner in one query, so it can never be used twice.
    const { rows } = await db.query(
        `DELETE FROM refresh_tokens
         WHERE token_hash = $1
         RETURNING user_id, expires_at > now() AS still_valid`,
        [hashToken(token)],
    );
    const old = rows[0];
    if (!old || !old.still_valid) {
        clearAuthCookies(res);
        throw new AppError(401, "invalid_token", "Your session has expired, please log in again");
    }

    await logIn(res, old.user_id);
    sendOk(res, { refreshed: true });
});

// POST /auth/logout
authRouter.post("/logout", async (req, res) => {
    const token = req.cookies.refresh_token;
    if (token) {
        const { rows } = await db.query("DELETE FROM refresh_tokens WHERE token_hash = $1 RETURNING user_id", [
            hashToken(token),
        ]);
        // If the player is in a game on another device, that device is still logged in and reconnects.
        if (rows[0]) endGameConnection(rows[0].user_id);
    }
    clearAuthCookies(res);
    sendOk(res, { loggedOut: true });
});

// POST /auth/logout-all  
authRouter.post("/logout-all", requireAuth, async (_req, res) => {
    await db.query("DELETE FROM refresh_tokens WHERE user_id = $1", [res.locals.userId]);
    endGameConnection(res.locals.userId);
    clearAuthCookies(res);
    sendOk(res, { loggedOut: true });
});

// GET /auth/me   
authRouter.get("/me", requireAuth, async (_req, res) => {
    const { rows } = await db.query(
        "SELECT id, username, email, email_verified, created_at FROM users WHERE id = $1",
        [res.locals.userId],
    );
    if (!rows[0]) {
        throw new AppError(401, "not_logged_in", "Please log in");
    }
    sendOk(res, rows[0]);
});

