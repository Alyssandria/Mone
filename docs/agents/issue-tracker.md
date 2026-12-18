# Issue tracker: GitHub

Issues and specs for this repo live as GitHub issues. Use the `gh` CLI from inside the repo.

## Conventions

- A spec is one issue. Its implementation issues are sub-issues of it.
- Each implementation issue has acceptance criteria and a `Blocked by: #NN` line when it depends on another.
- Triage state is a label, such as `ready-for-agent`. Create the label if it doesn't exist.
- Discussion goes in issue comments.
- The repo is public: keep personal financial details out of issues and PRs.

## When a skill says "publish to the issue tracker"

Create a GitHub issue with `gh issue create`.

## When a skill says "fetch the relevant ticket"

Run `gh issue view <number> --comments`.

## Wayfinding operations

Used by `/wayfinder`. The **map** is an issue with one **child** issue per ticket.

- **Map**: an issue labeled `wayfinder:map` (the Notes / Decisions-so-far / Fog body).
- **Child ticket**: a sub-issue of the map, with the question in the body and a type label: `wayfinder:research`, `wayfinder:prototype`, `wayfinder:grilling` or `wayfinder:task`.
- **Blocking**: a `Blocked by: #NN, #NN` line near the top. A ticket is unblocked when every issue it lists is closed.
- **Frontier**: the map's open, unblocked, unassigned children; lowest number wins.
- **Claim**: assign the issue before any work.
- **Resolve**: comment with the answer, close the issue, then add a context pointer (gist + link) under `## Decisions so far` in the map.
