import { parseCookie } from "cookie";
import type { CookieOptions, Request, Response } from "express";
import type { SessionCookie } from "../services/auth/sessions";

const NAME = "mone_session";

/** Keeps the session token in a cookie that scripts can't read and other sites can't send (ADR 0007). */
export function browserSessionCookie(req: Request, res: Response, { secure }: { secure: boolean }): SessionCookie {
  const options: CookieOptions = { httpOnly: true, sameSite: "strict", secure, path: "/" };
  return {
    read: () => parseCookie(req.headers.cookie ?? "")[NAME],
    write: (token, expires) => res.cookie(NAME, token, { ...options, expires }),
    clear: () => res.clearCookie(NAME, options),
  };
}
