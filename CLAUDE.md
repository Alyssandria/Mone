# CLAUDE.md

## Workflow

Work is tracked in GitHub issues and reviewed in (stacked) pull requests. Never push directly to `main`, and never merge a PR: the owner does. See `docs/agents/workflow.md`.

- Semantic commits: `feat(scope): message`. No AI attribution in commits or PRs.
- Check your diff against `CODING_STANDARDS.md` before opening a PR.
- Run `pnpm test`, `pnpm typecheck` and `pnpm lint` locally before every push. There is no GitHub Actions CI, by choice.

## Agent skills

### Issue tracker

Issues and specs live in GitHub issues. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
