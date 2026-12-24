import { z } from "zod";

// A user id from the URL. Ids are bigints, which pg returns as strings, so it stays a string.
const userId = z.string().regex(/^[1-9]\d{0,17}$/, "Invalid user id");

// Only a lookup, so "is something there?" is enough (the strict rules are in signupSchema).
export const friendRequestSchema = z.object({
    username: z.string().trim().min(1, "Enter a username").max(20, "Username is too long"),
});

export const friendIdSchema = z.object({ id: userId });

// ?page=2 arrives as a string, so it is converted to a number first.
export const pageSchema = z.object({
    page: z.coerce.number("Invalid page").int("Invalid page").min(1, "Invalid page").max(10_000, "Invalid page").default(1),
});

export const changeStatusSchema = z.object({
    id: userId,
    status: z.enum(["accepted", "rejected"], "Status must be accepted or rejected"),
});
