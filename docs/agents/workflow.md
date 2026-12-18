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
- The owner squash-merges from the bottom up and deletes the merged branch.

## Staying up to date

Always rebase; never merge `main` or a lower branch into a branch. `git config pull.rebase true` makes `git pull` do the same.

- **After a lower PR changes:** rebase each branch above it onto its new parent.
- **After a PR is squash-merged:** `main` has its changes as one new commit, so the next branch must drop the originals. Note the merged branch's last commit, then run `git rebase --onto origin/main <that commit> <next branch>`. Rebase the rest of the stack the same way, and check that the next PR targets `main`.
- Rerun the checks on every rebased branch, then push with `git push --force-with-lease`. Never force-push `main`.
