# HANDOFF

Updated: 2026-11-30

## Task
SplitLedger: one TS monorepo, two recorded walkthroughs (VS Code: devcontainer
+ refactor/tests + multi-root debug; GitHub: CI matrix/cache + security scans +
reusable release). Design approved; spec committed.

## Done
- Design spec written and committed: `docs/superpowers/specs/2026-11-30-splitledger-design.md`
- Project root created (`expense-splitter/`); git history moved into it.
- Root instruction files added.

## Next
- User review of the spec (gate before planning).
- Then: writing-plans -> implementation plan (scaffold, Act A, Act B, verification).

## Decisions
- App name: SplitLedger; repo dir: expense-splitter.
- Stack: TypeScript, npm workspaces, Vitest, Node 18/20/22 matrix.
- Two code roots (core, cli) in a multi-root workspace.
- Public demo repo, fake data only.

## Commands
```
git -C expense-splitter status
git -C expense-splitter log --oneline
```
