# Turborepo monorepo with a shared domain core

Mone starts as a web app (a Vite + React PWA in `apps/web` with an Express API in `apps/api`), and a native Expo app is planned later. We use a pnpm + Turborepo monorepo so that both clients can share one implementation of the money rules (cutoffs and paydays, balances, Safe to Spend) and the API types. The money rules live in a framework-free TypeScript package, `packages/core`, which neither app may duplicate.

## Considered Options

- **Separate repos per app:** rejected. The domain rules would be copied into each app, and the copies would drift apart.
- **Next.js full-stack app:** rejected. There's nothing to render on the server, and a separate API is what the future native app needs to call.
