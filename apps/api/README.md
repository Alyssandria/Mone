# Mone API

Express serves one tRPC router at `/trpc`. Files are grouped by layer.

| Folder | Job | REST equivalent |
|---|---|---|
| `src/trpc/` | Sets up tRPC: the context each request gets, and the base procedures | Middleware, `req` |
| `src/routers/` | Says who may call a procedure and what input it takes, then calls a service | Routes and controllers |
| `src/schemas/` | Zod rules for input | Validation middleware |
| `src/services/` | Does the work: logic and database queries | Services |

`server.ts`, `app.ts` and `env.ts` start the app. `routers/index.ts` combines every router and exports the `AppRouter` type that the clients use.

## Rules

- **Imports go one way:** routers → services → `@mone/db` and `@mone/core`. Routers and services may import schemas. Services never import routers or `trpc/`.
- **Services are plain functions** that take only what they need, such as `{ db, now }`, not the whole context. To run several in one transaction, pass the transaction as `db`.
- **Services may throw `TRPCError`.** tRPC is the only API, so separate error classes would only add a mapping to maintain.
- **Skip the service** when a procedure is a line or two, like `health.ping`.
- **Use a subfolder** once a service or schema splits into distinct jobs, such as `services/auth/`. Until then, one file per feature.
- **Money rules** belong in `packages/core`, not here (ADR 0001).

## Example

```ts
// schemas/wallets.ts
export const walletId = z.object({ id: z.uuid() });

// services/wallets.ts
export async function archiveWallet({ db, now }: { db: Database; now: () => Date }, id: string) {
  // update the row, or throw a NOT_FOUND TRPCError
}

// routers/wallets.ts
archive: protectedProcedure.input(walletId).mutation(({ ctx, input }) => archiveWallet(ctx, input.id)),
```
