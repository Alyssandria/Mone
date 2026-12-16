# Auth is our own tRPC procedures with database-backed sessions

Login is a handful of tRPC procedures in `apps/api`: `auth.login`, `auth.logout`, `auth.me` and `auth.changePassword`. They use email + password hashed with Argon2id. A successful login creates a random session token sent as an httpOnly cookie. Only its hash is stored in a `sessions` table, with a 30-day expiry that renews as the session is used. Failed logins are rate-limited (5 per 15 minutes per IP and per email), with one generic error message. There is no public sign-up: the single account is created by a CLI command. In development, Vite proxies `/trpc` to the API, so the cookie is same-origin, as it will be in production.

We chose this because it keeps login inside tRPC and independent of any vendor (ADR 0002), and because one user with email and password is small enough to own outright.

## Considered Options

- **Supabase Auth:** rejected in ADR 0002 because of vendor lock-in.
- **Better Auth:** capable, but it serves its own HTTP routes outside tRPC and brings OAuth and email verification we don't need.
- **JWTs:** rejected. A device can't be logged out early, and refresh-token handling adds complexity for no gain with one user.
