# Supabase is only a Postgres host; the backend owns auth and data access

We use Supabase's free tier purely as a hosted Postgres database. Login and every data read or write go through our own Express + tRPC backend, which talks to Postgres through Drizzle using a direct connection string. Supabase Auth, the Supabase JS client and its auto-generated REST API are not used. That way the app isn't tied to Supabase: moving to any other Postgres host only means changing the connection string.

## Consequences

- We build auth ourselves as tRPC procedures. The mechanism (password hashing, sessions) is a separate decision.
- Supabase still exposes tables in the `public` schema through its REST API by default. Row-level security is enabled on every table with no policies, so that API can't read anything, and only the backend's direct connection can.
- Nothing in the browser holds a Supabase key.

## Considered Options

- **Supabase Auth + the client reading through row-level security:** rejected. It ties login and data access to Supabase.
