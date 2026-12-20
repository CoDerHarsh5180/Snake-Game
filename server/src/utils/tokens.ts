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

const refreshCookie: CookieOptions = { ...baseCookie, path: "/auth", maxAge: REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000 };


export function createAccessToken(userId: string): string {
    return jwt.sign({ sub: userId }, jwtSecret(), { expiresIn: `${ACCESS_TOKEN_MINUTES}m` });
}


export function readAccessToken(token: string): string {
    const payload = jwt.verify(token, jwtSecret());
    if (typeof payload === "string" || !payload.sub) throw new Error("Bad token payload");
    return payload.sub;
}

export function hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
}

export async function createRefreshToken(userId: string): Promise<string> {
    const token = randomBytes(32).toString("base64url");
    await db.query(
        `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
         VALUES ($1, $2, now() + make_interval(days => $3))`,
        [userId, hashToken(token), REFRESH_TOKEN_DAYS],
    );
    return token;
}

export async function logIn(res: Response, userId: string) {
    res.cookie("access_token", createAccessToken(userId), accessCookie);
    res.cookie("refresh_token", await createRefreshToken(userId), refreshCookie);
}
export function clearAuthCookies(res: Response) {
    res.clearCookie("access_token", { ...baseCookie, path: "/" });
    res.clearCookie("refresh_token", { ...baseCookie, path: "/auth" });
}
