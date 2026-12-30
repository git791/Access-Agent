# AccessAgent

**A closed-loop web accessibility remediation agent.** AccessAgent audits a live website in a real browser, proposes source-level fixes in an isolated sandbox, re-renders the updated preview, and only opens a pull request after fresh browser evidence proves that the fixes work.

Most accessibility tools only report problems. AccessAgent goes further: it finds issues, tests code changes on a temporary branch, checks the deployed preview again, and attaches before/after screenshots as proof.

## Problem Statement and Objectives

### Problem
Teams often find accessibility bugs late, or get automated suggestions that break layouts or fail to fix the real rendered page.

### Objectives
- Audit live pages with a real browser (Playwright and `axe-core`) plus AI visual review.
- Make safe, minimal source-code edits on a disposable `accessagent/run-*` branch inside Vercel Sandbox, never touching `main`.
- Verify every fix on a deployed preview before opening a GitHub pull request.
- Keep all findings, screenshots, and run steps visible in a high-contrast dashboard.

## Team

- Mohammed Ayaan Adil Ahmed
- Elif Ipek Aktas

## What Is Implemented

| Capability | What AccessAgent Does |
| --- | --- |
| Rendered audit | Crawls an authorized same-origin site within page and depth limits, captures screenshots and an accessibility-tree snapshot, and runs `axe-core`. |
| Visual review | Sends screenshot, accessibility context, and static findings to an AI provider to spot visual barriers like low color contrast. |
| Safe source changes | Clones the target repository into Vercel Sandbox, works only on a new `accessagent/run-*` branch, and never writes to `main`. |
| Test and preview gate | Runs the configured repository test command, pushes the temporary branch, and waits for its Vercel Preview Deployment. |
| Verification | Re-audits the preview, compares before/after screenshots, stores evidence, and marks each finding as verified or needing review. |
| Pull request | Opens one GitHub PR only when every patch in the batch is verified, with evidence files attached. |
| Durable workflows | Uses Inngest for retries, long-running orchestration, scheduled rescans, and retention cleanup. |
| Evidence dashboard | Shows a live trace, findings, diffs, screenshots, contrast chips, stored evidence, and scheduled-rescan state. |

The built-in `/demo-target` route is intentionally inaccessible so you can safely test and demo the full audit loop. It is not an example of good accessibility.

## How It Works in One Minute

```text
Broken deployed page
       |
       v
Playwright + axe-core + visual inspection find real barriers
       |
       v
AI patch role proposes minimal source edits in an isolated sandbox branch
       |
       v
Configured tests pass -> branch gets a Vercel Preview Deployment
       |
       v
Playwright re-renders and re-audits that preview
       |
       +--> any unresolved or regressed issue: retry (max 3) or mark for human review
       |
       `--> every issue verified: evidence is committed and a GitHub PR is opened
```

Our core rule is simple: **a diff is not proof**. A finding is only marked verified after fresh browser evidence confirms the fix on the deployed preview.

## Architecture

```mermaid
flowchart LR
  U[Developer in AccessAgent dashboard] --> V[Vercel: Next.js dashboard and run API]
  V --> S[(Supabase: runs, findings, events, evidence)]
  V --> E[Inngest event API]
  E --> R[Render: Docker worker /api/inngest]
  R --> B[Playwright + axe-core]
  R --> A[AI provider: OpenAI production path]
  R --> X[Vercel Sandbox: isolated clone and patch]
  X --> G[GitHub temporary branch]
  G --> P[Vercel Preview Deployment]
  P --> B
  R --> S
  R --> G
```

### Deployment Responsibilities

| Service | Responsibility | Important Boundary |
| --- | --- | --- |
| Vercel | Public Next.js dashboard, GitHub sign-in, `POST /api/runs`, Vercel Preview Deployments, and Sandbox control plane. | Queues audit events; does **not** run the durable browser or AI workflow. |
| Render | Docker worker with Playwright Chromium and the Inngest function endpoint (`/api/inngest`). | Holds AI, signing, patching, GitHub, and preview credentials. |
| Inngest | Durable workflow execution, retries, cron triggers, and run timeline. | Must be synced to the **Render** endpoint, not the Vercel endpoint. |
| Supabase | GitHub OAuth sessions, Postgres run history, Realtime updates, private screenshot storage, and rate limiting. | Browser code uses only the publishable key; the secret key stays server-side. |
| GitHub | Repository source, short-lived patch branches, stored evidence, and final PR. | Fine-grained token needs Contents and Pull requests read/write access. |

### Important Inngest Rule

Disconnect the Inngest Vercel integration for this project. Otherwise, it can reset `/api/inngest` back to a Vercel URL after a Vercel deploy. Sync Inngest manually to your Render worker URL:

```text
https://<render-worker>.onrender.com/api/inngest
```

## How the System Flows

1. **UI and API Ingress:** The Next.js 15 / React 19 dashboard displays runs, findings, diffs, and screenshots. When a user starts an audit, `POST /api/runs` checks URL safety, enforces rate limits, creates a run in Supabase, and sends `accessagent/audit.requested` to Inngest.
2. **Durable Orchestration:** Inngest calls the Render worker (`audit-patch-verify`) across five stages: Crawl + audit, Visual inspection, Patch proposal, Re-render, and Verification (up to 3 attempts). Two cron jobs also run daily: `scheduled-rescan` (02:00 UTC) and `retention-cleanup` (02:30 UTC).
3. **Rendered Browser Audit:** Playwright Chromium crawls the same origin within page/depth caps, takes full-page screenshots, captures an accessibility-tree snapshot, and runs `@axe-core/playwright`.
4. **Static and Visual Findings:** `axe-core` gives deterministic rules results, while the AI visual reviewer inspects the screenshot and context using a strict Zod schema. Findings are merged and ranked by impact in `lib/prioritize.ts`.
5. **Provider Abstraction:** OpenAI Responses API is the production default (`OPENAI_VISION_MODEL`, `OPENAI_PATCH_MODEL`), and Gemini (`@google/genai`) is available as an isolated testing adapter.
6. **Isolated Patching and Tests:** Vercel Sandbox clones `ACCESSAGENT_REPO_URL`, creates an `accessagent/run-*` branch, applies validated `oldText`/`newText` edits, runs `git diff --check`, and runs `ACCESSAGENT_TEST_COMMAND` before pushing.
7. **Preview and Verification:** AccessAgent waits for the Vercel Preview Deployment of that branch and re-runs the browser audit against it.
8. **Evidence and Pull Request:** If every fix verifies and `ACCESSAGENT_PUBLISH_PR_EVIDENCE=true`, screenshots are saved to `.accessagent/evidence/<run-id>/` and one PR is opened against `GITHUB_BASE_BRANCH`.

For more details, see [docs/architecture.md](docs/architecture.md).

## Technology Stack

| Area | Technologies |
| --- | --- |
| Frontend and API | Next.js 15, React 19, TypeScript |
| Durable Workflows | Inngest |
| Browser Audit | Playwright, `@axe-core/playwright`, `axe-core`, `@sparticuz/chromium` |
| AI Providers | OpenAI Responses API (`openai`), Google GenAI (`@google/genai`) |
| Data and Auth | Supabase Postgres, Storage, Realtime, SSR Auth, GitHub OAuth |
| Sandboxed Execution | Vercel Sandbox |
| Preview Lookup | Vercel API |
| Git and PR Automation | Octokit (GitHub REST API) |
| Validation and Testing | Zod, TypeScript, Node test runner (`tsx`), Playwright E2E |
| Worker Runtime | Docker (Microsoft Playwright base image) on Render |

## Local Development

### Prerequisites

- Node.js 20+ and npm
- Optional for full live audits: Supabase project, Inngest app, Vercel project, Render worker, and OpenAI or Gemini API key

### Quick Start

```bash
copy .env.example .env.local
npm install
npm run dev
```

On macOS or Linux, use `cp .env.example .env.local`.

Open `http://localhost:3000`. You can explore the dashboard UI and `/demo-target` pages locally without starting a live cloud audit.

### Run Checks and Tests

```bash
npm run lint
npm run test
npm run test:e2e
npm run build
```

- `npm run lint` runs TypeScript type checking (`tsc --noEmit`).
- `npm run test` runs type checking and all unit tests in `tests/unit/`.
- `npm run test:e2e` runs Playwright end-to-end tests in `tests/smoke.spec.ts`.

## Configuration and Deployment

Copy `.env.example` to `.env.local` for local work. Never commit `.env.local` or any secret keys.

### Environment Variables on Vercel (Dashboard)

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public dashboard URL |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser-safe Supabase key |
| `SUPABASE_SECRET_KEY` | Server-side Supabase access |
| `INNGEST_EVENT_KEY` | Sends audit events to Inngest |
| `ACCESSAGENT_REQUIRE_AUTH` | Set to `true` to require GitHub sign-in |
| `ACCESSAGENT_MAX_PAGES`, `ACCESSAGENT_MAX_DEPTH`, `ACCESSAGENT_AUDITS_PER_HOUR` | Optional crawl and rate limits |

Do **not** put `INNGEST_SIGNING_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, GitHub tokens, or Vercel Sandbox credentials on Vercel.

### Environment Variables on Render (Worker)

Render uses `Dockerfile` and `render.yaml` with health check `/api/health`.

| Group | Variables |
| --- | --- |
| Inngest | `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY` |
| Supabase | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` |
| AI | `ACCESSAGENT_AI_PROVIDER`, `OPENAI_API_KEY` (or `GEMINI_API_KEY`), model names |
| Repository and PR | `ACCESSAGENT_REPO_URL`, `ACCESSAGENT_TEST_COMMAND`, `ACCESSAGENT_PUBLISH_PR_EVIDENCE`, `GITHUB_TOKEN`, `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_BASE_BRANCH` |
| Sandbox and Preview | `VERCEL_TOKEN`, `VERCEL_PROJECT_ID`, `VERCEL_TEAM_ID` |
| Limits and Alerts | `ACCESSAGENT_MAX_PAGES`, `ACCESSAGENT_MAX_DEPTH`, `ACCESSAGENT_MAX_ATTEMPTS`, `ACCESSAGENT_RETENTION_DAYS`, `ACCESSAGENT_ALERT_WEBHOOK_URL` |

### Supabase Setup

1. Run [supabase/migrations/001_initial.sql](supabase/migrations/001_initial.sql) in the Supabase SQL editor (enable RLS if prompted).
2. Enable GitHub OAuth in Supabase Auth if `ACCESSAGENT_REQUIRE_AUTH=true`.
3. Add both local and deployed `/auth/callback` URLs to Supabase Auth redirect settings.

### Troubleshooting

| Symptom | Likely Cause and Fix |
| --- | --- |
| Inngest resets to a Vercel URL | Disconnect the Vercel Inngest integration and resync to the Render `/api/inngest` URL. |
| `401 Event key not found` | Make sure Vercel and Render use the event key from the same Inngest environment. |
| Chromium errors on Vercel | Run the durable workflow on the Render Docker worker, not on Vercel. |
| Sandbox rejects a patch | The edit failed exact-match, `git diff --check`, or test gates. The workflow retries or marks it for review. |
| OpenAI 429 or quota error | Check that your OpenAI project has active billing and available quota. |

## Contributing and ECWoC 2027

We welcome open-source contributors, including participants in **Elite Coders Winter of Code (ECWoC 2027)**!

- Read [CONTRIBUTING.md](CONTRIBUTING.md) for local setup, branch naming, and pull request rules.
- Read [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before participating.
- Read [SECURITY.md](SECURITY.md) for vulnerability reporting rules.
- Check the **Issues** tab (or [docs/ecwoc-issues.md](docs/ecwoc-issues.md)) for tasks labeled `good first issue`, `level-1`, `level-2`, and `level-3`.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
