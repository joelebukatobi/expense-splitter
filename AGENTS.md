# expense-splitter — Project Instructions

Canonical instructions. All tools read this file.

## What this is

SplitLedger: a small TypeScript npm-workspaces monorepo that splits group
expenses and computes a settlement. Built to demo advanced VS Code and GitHub
workflows across two recorded acts.

- Spec: `docs/superpowers/specs/2026-11-30-splitledger-design.md`
- Live state: `HANDOFF.md`
- Decision log: `COMMITS.md`

## Layout

```
packages/core   # money, split strategies, balances, settle-up (refactor target)
packages/cli    # reads a fixture, writes out/balances.csv + out/settlement.md
fixtures/       # fake, seeded group data
scripts/        # verify.ts (reconcile check)
.github/        # CI, release, CodeQL, Dependabot
.devcontainer/  # Node 20 dev container
```

## Conventions

- Money is integer cents. Never floats.
- Behavior changes need a unit test. Run the full suite before claiming done.
- Fake data only. Never commit real credentials or PII.

## Commands (once scaffolded)

```
npm ci
npm run build
npm test
npm run verify
```

## Session rules

- Read `HANDOFF.md` first, append state before switching tools or running low on context.
- Append one line per decision/commit to `COMMITS.md`.
- Keep the four root files present: AGENTS.md, CLAUDE.md, HANDOFF.md, COMMITS.md.
