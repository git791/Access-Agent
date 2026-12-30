# ECWoC 2027 Prepared Issues Backlog

This file lists all 20 prepared issues for **Elite Coders Winter of Code (ECWoC 2027)**.
You can publish all of them to GitHub automatically using `scripts/publish-issues.mjs`.

## Level 1 (Beginner / Good First Issue)

1. **[Docs]: Add environment variable reference table to `docs/env-reference.md`** (`level-1`, `good first issue`, `documentation`)
2. **[Docs]: Add API endpoint reference for `/api/health`, `/api/runs`, and `/api/inngest`** (`level-1`, `good first issue`, `documentation`)
3. **[Tests]: Add unit tests for Zod schemas in `lib/contracts.ts`** (`level-1`, `good first issue`, `testing`)
4. **[Tests]: Add unit tests for `runtimeConfiguration` and `ingressConfiguration` in `lib/config.ts`** (`level-1`, `good first issue`, `testing`)
5. **[Tests]: Add tie-breaking and edge-case tests for `mergeAndPrioritize` in `lib/prioritize.ts`** (`level-1`, `good first issue`, `testing`)
6. **[Enhancement]: Improve `/api/health` response with timestamp and uptime** (`level-1`, `good first issue`, `enhancement`)
7. **[Docs]: Document all five `/demo-target` pages and their intentional defects** (`level-1`, `good first issue`, `documentation`)

## Level 2 (Intermediate)

8. **[Security]: Harden `assertAuditableUrl` against trailing-dot localhost and IPv6 mapped IPv4** (`level-2`, `help wanted`, `security`, `bug`)
9. **[Enhancement]: Add timeout and error handling to `alertRunFailure` in `lib/alerts.ts`** (`level-2`, `help wanted`, `enhancement`)
10. **[Enhancement]: Remove em dash from PR body in `lib/pr.ts` and add unit tests** (`level-2`, `help wanted`, `enhancement`, `testing`)
11. **[Testing]: Add unit tests for `enforceAuditRateLimit` in `lib/rate-limit.ts`** (`level-2`, `help wanted`, `testing`)
12. **[Enhancement]: Add impact filter and search box to the dashboard findings list** (`level-2`, `help wanted`, `enhancement`)
13. **[Enhancement]: Add JSON and Markdown report export button for completed runs** (`level-2`, `help wanted`, `enhancement`)
14. **[Testing]: Add Playwright E2E tests for keyboard navigation across `/demo-target` and dashboard** (`level-2`, `help wanted`, `testing`)
15. **[Enhancement]: Add a run configuration summary panel showing active crawl caps** (`level-2`, `help wanted`, `enhancement`)

## Level 3 (Advanced)

16. **[Feature]: Add keyboard focus and modal trap checks to the browser audit in `lib/audit.ts`** (`level-3`, `help wanted`, `enhancement`)
17. **[Feature]: Improve source-file mapping before patch proposal in `lib/patch.ts`** (`level-3`, `help wanted`, `enhancement`)
18. **[Feature]: Add configurable WCAG policy gates (fail on Critical/Serious vs Moderate)** (`level-3`, `help wanted`, `enhancement`)
19. **[Feature]: Add per-page diff summary and retry feedback context between patch attempts** (`level-3`, `help wanted`, `enhancement`)
20. **[Feature]: Add provider rate-limit circuit breaker and structured retry metrics** (`level-3`, `help wanted`, `enhancement`)

See [.github/ecwoc-issues.json](../.github/ecwoc-issues.json) for the full body and acceptance criteria of every issue.
