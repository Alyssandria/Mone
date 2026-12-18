# Workflow

## Branches

- One branch per issue, named `<type>/<issue>-<slug>`, e.g. `feat/12-wallets`. Leave the number out when there is no issue.
- Never push directly to `main`.

## Commits

Semantic commits: `<type>(<scope>): <message>`, e.g. `feat(wallets): add opening balance`.

- **Types**: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `perf`
- **Scopes**: a package (`core`, `db`, `api`, `web`), a feature (`wallets`, `bills`), or `repo` for tooling
- Write the message in the imperative, in lower case, with no full stop.
- Add no AI co-author trailer or other AI attribution.

## Before every push

Run `pnpm test`, `pnpm typecheck` and `pnpm lint`, and fix what fails. The checks run locally only. Don't add GitHub Actions.

## Pull requests

- Keep each PR small and about one thing. Its title follows the commit format.
- The description has a short summary, where to start reading, how it was checked, and `Closes #<issue>` when it finishes an issue.
- Add no AI attribution footer.

## Stacks

- When work builds on an unmerged PR, branch from that PR's branch and target it as the base, so the diff shows only the new changes.
- Each description gives its place in the stack and the PR below it.
- After changing a lower PR, merge its branch up into each branch above it, then rerun the checks and push. Avoid force-pushing a branch under review.
- The owner merges from the bottom up, with merge commits. Squashing rewrites commits that the branches above still contain.
- After a PR merges, check that the next one now targets `main`, and retarget it if not.
