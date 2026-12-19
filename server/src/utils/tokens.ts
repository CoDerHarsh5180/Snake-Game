import { createHash, randomBytes } from "node:crypto";
import type { CookieOptions, Response } from "express";
import jwt from "jsonwebtoken";
import { db } from "../db";

const ACCESS_TOKEN_MINUTES = 15;
const REFRESH_TOKEN_DAYS = 30;

function jwtSecret(): string {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("JWT_SECRET is missing in server/.env");
    return secret;
}

const baseCookie: CookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
};
const accessCookie: CookieOptions = { ...baseCookie, path: "/", maxAge: ACCESS_TOKEN_MINUTES * 60 * 1000 };
// Only sent to /auth/... routes (refresh, logout), not with every request.
const refreshCookie: CookieOptions = { ...baseCookie, path: "/auth", maxAge: REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000 };

/** A short-lived JWT that only says which user this is. */
export function createAccessToken(userId: string): string {
    return jwt.sign({ sub: userId }, jwtSecret(), { expiresIn: `${ACCESS_TOKEN_MINUTES}m` });
}

/** Checks an access token and returns the user id. Throws if it is fake or expired. */
export function readAccessToken(token: string): string {
    const payload = jwt.verify(token, jwtSecret());
    if (typeof payload === "string" || !payload.sub) throw new Error("Bad token payload");
    return payload.sub;
}

/** The database only stores this hash, so a leaked database can't be used to log in. */
export function hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
}

/** Makes a random refresh token, saves its hash, and returns the real token. */
export async function createRefreshToken(userId: string): Promise<string> {
    const token = randomBytes(32).toString("base64url");
    await db.query(
        `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
         VALUES ($1, $2, now() + make_interval(days => $3))`,
        [userId, hashToken(token), REFRESH_TOKEN_DAYS],
    );
    return token;
}

/** Gives the user a fresh pair of tokens in cookies. */
export async function logIn(res: Response, userId: string) {
    res.cookie("access_token", createAccessToken(userId), accessCookie);
    res.cookie("refresh_token", await createRefreshToken(userId), refreshCookie);
}

/** Removes both cookies (same path as when they were set, or the browser keeps them). */
export function clearAuthCookies(res: Response) {
    res.clearCookie("access_token", { ...baseCookie, path: "/" });
    res.clearCookie("refresh_token", { ...baseCookie, path: "/auth" });
}
