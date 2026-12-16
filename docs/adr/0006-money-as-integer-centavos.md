# Money is stored and calculated as integer centavos

Every amount is an integer number of centavos: ₱1,234.50 is `123450`. It's a `bigint` column in Postgres, and in TypeScript a branded `Money` type from `packages/core`, so a plain number can't be passed where money is expected. Pesos only appear when formatting for display. Integer math is exact and needs no library, and JS numbers stay exact well beyond any personal balance (about ₱90 trillion). Splitting an amount hands out the leftover centavos one by one.

## Considered Options

- **`numeric(14,2)` + a decimal library:** exact, but every calculation goes through library calls and values cross the API as strings.
- **dinero.js:** handles multiple currencies we deliberately don't support, and is heavy for pesos only.
- **Floating-point pesos:** rejected. `0.1 + 0.2 ≠ 0.3`, so totals drift.
