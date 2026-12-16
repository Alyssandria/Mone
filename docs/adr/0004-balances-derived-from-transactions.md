# Wallet balances are derived from transactions, corrected with Balance Adjustments

A Wallet's balance is never stored as an editable number. It is the Opening Balance plus every Income, Expense, Transfer and Balance Adjustment since. When the user types in the real balance, we record a Balance Adjustment for the difference instead of overwriting the number. An adjustment isn't counted as spending, and the user can later turn it into an Expense or Income. This keeps trends, the Spending Plan and Safe to Spend consistent with where money actually went, while still letting the app match reality.

## Considered Options

- **Balance entered directly (overwrite):** rejected. The app can't explain where money went, and trends would disagree with balances.
- **Treat the difference as an "Uncategorized" Expense:** rejected. Forgotten logs would quietly inflate spending trends.
