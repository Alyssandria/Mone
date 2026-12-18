import { z } from "zod";

/** Emails are compared without capitals or stray spaces. */
export const emailSchema = z.string().max(254).trim().toLowerCase();
