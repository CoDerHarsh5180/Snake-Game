import type { RequestHandler } from "express";
import { AppError } from "../errors";
import { readAccessToken } from "../utils/tokens";

export const requireAuth: RequestHandler = (req, res, next) => {
    const token = req.cookies.access_token;
    if (!token) {
        throw new AppError(401, "not_logged_in", "Please log in");
    }
    try {
        res.locals.userId = readAccessToken(token);
    } catch {
        throw new AppError(401, "invalid_token", "Your session has expired");
    }
    next();
};
