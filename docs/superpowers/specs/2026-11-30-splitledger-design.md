# SplitLedger — Advanced VS Code + GitHub Demo Design

Date: 2026-11-30
Status: approved (design), pre-implementation

## 1. Purpose

Produce a single small application, **SplitLedger**, and record **two end-to-end
walkthroughs** on it that demonstrate advanced usage of VS Code and GitHub.
Each walkthrough is a realistic, multi-step task ending in a verifiable
deliverable, sized for a recorded-task submission.

- **Act A — VS Code** covers three bullets:
  - V1: develop inside a dev container, build the project and run tests inside it.
  - V2: refactor a multi-module codebase, add unit tests, run the full suite.
  - V3: multi-root workspace with task + debug configs, break a breakpoint in each root.
- **Act B — GitHub** covers three bullets:
  - G1: Actions pipeline with test matrix, dependency caching; dev push and tag release.
  - G2: Dependabot + code scanning + secret scanning; fix findings and re-run to clear.
  - G3: reusable release workflow that bumps version, writes changelog, attaches artifacts;
    merging a test PR produces a release.

The app is deliberately tiny; the effort is in the VS Code/GitHub configuration and
the proof that each setup works.

## 2. Domain and Data

SplitLedger splits shared expenses among a group and computes a minimal settlement.

- Money is stored as integer **cents**; no floats.
- Split strategies: `equal`, `exact` (per-person amounts), `percent`, `shares`.
- Remainder cents from division are distributed deterministically (largest-remainder,
  then stable order by member id) so results are reproducible.
- Balances: for each member, amount paid minus amount owed.
- Settle-up: greedy min-cash-flow producing a list of `{from, to, amountCents}`.

### Seeded data (fake, no PII)
Two fixtures under `fixtures/`:

- `roommates-2026.json`: 4 household members, ~35 expenses across rent, groceries,
  utilities, dinner, rides; mixed split types; a couple of refunds (negative amounts).
- `trip-marrakech.json`: 6 travelers, ~45 expenses; per-day entries; one person pays
  most, forcing multi-hop settlement.

Names are invented. No real accounts, credentials, or client data anywhere.

## 3. Repository Layout

```
splitledger/
  .devcontainer/devcontainer.json
  splitledger.code-workspace
  .vscode/tasks.json
  .vscode/launch.json
  .github/workflows/ci.yml
  .github/workflows/release-please.yml
  .github/workflows/build-artifacts.yml
  .github/workflows/codeql.yml
  .github/dependabot.yml
  packages/core/src/index.ts        # initial monolith (refactor target)
  packages/core/src/money.ts        # post-refactor
  packages/core/src/splits.ts
  packages/core/src/balances.ts
  packages/core/src/settle.ts
  packages/core/test/*.test.ts
  packages/cli/src/main.ts
  fixtures/roommates-2026.json
  fixtures/trip-marrakech.json
  scripts/verify.ts                 # reconcile self-check
  package.json                      # npm workspaces: packages/*
  tsconfig.base.json
  vitest.config.ts
  SECURITY.md
  CHANGELOG.md                      # managed by release-please
  out/                              # gitignored generated output
```

Two code roots (`packages/core`, `packages/cli`) are opened as a multi-root
workspace; `.github` may be added as a third folder for editing workflows.

## 4. Act A — VS Code Walkthrough

Ordered steps:

1. **Dev container (V1).** Open `splitledger.code-workspace`; run
   *Dev Containers: Reopen in Container*. Inside the container: `npm ci`,
   `npm run build`, `npm test`. Show Node/deps present only in container.
2. **Refactor (V2).** `packages/core/src/index.ts` starts as one ~250-line file
   holding money parsing, the four split strategies, balance computation, and
   settle-up. Split into `money.ts`, `splits.ts`, `balances.ts`, `settle.ts`;
   `index.ts` re-exports the public surface. No behavior change.
3. **Tests (V2).** Add unit tests for:
   - remainder-cent distribution across equal/percent/shares,
   - exact split that does not sum to total (rejected),
   - zero amount and negative (refund) amounts,
   - already-settled group (empty plan) and single-debtor settlement.
   Run the full suite; all green.
4. **Multi-root tasks + debug (V3).** `tasks.json` provides `build:core`,
   `test:core`, `run:cli`, `verify`. `launch.json` provides *Debug core tests*
   (root: core) and *Debug CLI* (root: cli). Set a breakpoint in `splits.ts`
   and in `cli/main.ts`; show the debugger stopping in each root.
5. **Deliverable + validation.** Run the CLI on `roommates-2026.json` to write
   `out/balances.csv` and `out/settlement.md`. `npm run verify` asserts:
   - sum of all net balances equals zero, and
   - applying the settlement plan zeroes every member balance, and
   - every expense's split sums to its amount.
   Print PASS/FAIL.

## 5. Act B — GitHub Walkthrough

Ordered steps:

1. **CI matrix + cache (G1).** `ci.yml`: `strategy.matrix.node = [18, 20, 22]`,
   `actions/setup-node` with `cache: npm`; steps lint → build → test. Runs on
   pull_request and on push to `dev`. Show a green 3-job matrix after pushing `dev`.
2. **Reusable release (G3).** `release-please.yml` runs on push to `main`,
   maintains a release PR that bumps `package.json` version and writes
   `CHANGELOG.md`; merging it tags `vX.Y.Z` and creates a GitHub Release.
   `build-artifacts.yml` is `on: workflow_call`; it builds, packs
   `splitledger-<version>.tar.gz`, writes `SHA256SUMS`, and uploads both to the
   release. Demonstrate by merging a test PR (`feat: add category totals to
   report`) → release PR → release `v0.1.x` with assets.
3. **Security (G2).**
   - Enable Dependabot (`npm`, `github-actions`, `docker` ecosystems).
   - Enable CodeQL default setup (JS/TS code scanning).
   - Enable secret scanning + push protection.
   - Seed exactly one finding per channel on a throwaway branch:
     - an outdated dependency with a published advisory → Dependabot PR,
     - an unescaped field in the report writer that CodeQL flags,
     - a clearly fake `AKIA...EXAMPLE` key (push protection blocks the push).
   - Fix each (bump dep, sanitize output, remove fake key + rotate nothing since fake),
     re-run, and show Dependabot/CodeQL/secret-scanning all at 0 open alerts.

## 6. Verification Summary

| Act | Deliverable | Self-check |
|-----|-------------|------------|
| A | refactored core + new tests + `out/balances.csv` + `out/settlement.md` | `npm test` green; `npm run verify` PASS (balances sum 0, plan zeroes all, splits tie out) |
| B | green matrix run, release with changelog + `tar.gz` + `SHA256SUMS`, security tab 0 open | CI green, release assets present, all scan channels show 0 open alerts |

## 7. Recording and Data Constraints (QC)

- **Public demo repository; 100% fake data.** No work/personal accounts, no real
  records, no real credentials. The only "secret" is a deliberately fake,
  non-functional key used to demo push protection.
- **No idle time:** pre-build the dev container, pre-run `npm ci`, and warm the
  Actions cache before recording. Container builds and long CI runs are trimmed
  to their results so no gap exceeds ~60s.
- **Time in the target app:** Act A stays in VS Code (browser only for the brief
  GitHub result review at the end, attributed). Act B stays in the GitHub UI.
- **No padding:** every action advances the deliverable; each act ends with the
  artifact and its self-check.

## 8. Assumptions (resolved defaults)

- Repository is **public** (free CodeQL + secret scanning + push protection).
  If private, GHAS must be enabled; scanning steps stay the same.
- Docker is available locally so the dev container can be built/reopened.
- The platform's manifest/events/zip template is supplied by the platform; the
  repo produces the deliverable artifacts and the recording, and the zip is
  assembled per that template at submission time.

## 9. Out of Scope

- No authentication, database, or deployment target.
- No UI beyond generated text/CSV/Markdown output.
- No custom CI runners, no self-hosted anything.
- Remote-SSH variant of V1 is not recorded (dev container variant chosen).
