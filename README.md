# AccessAgent

**A closed-loop web accessibility remediation agent.** AccessAgent audits a live website in a real browser, proposes source-level fixes in an isolated sandbox, re-renders the updated preview, and only opens a pull request after fresh browser evidence proves that the fixes work.

Most accessibility tools only list problems. AccessAgent completes the full loop: it finds real barriers, tests code changes on a temporary branch, checks the deployed preview again, and attaches before/after screenshots as proof.

## Team

- Mohammed Ayaan Adil Ahmed
- Elif Ipek Aktas

---

## Problem and Solution

### The Problem
1. **Late discovery:** Teams often find accessibility bugs (missing image `alt` text, unlabeled inputs, low color contrast, broken keyboard focus) only after shipping to production.
2. **Unverified AI fixes:** Standard AI coding tools suggest code edits without rendering the page. A patch can look valid in a diff and still fail on the live DOM, break layout, or introduce a new regression.
3. **Unsafe automation:** Giving an automated tool direct write access to `main` or a developer machine is risky.

### The Solution
AccessAgent turns accessibility fixing into a **verified, closed-loop pipeline**:
1. Crawl and audit the rendered site with **Playwright**, **axe-core**, and **AI visual inspection**.
2. Clone the target repo into an isolated **Vercel Sandbox** on a disposable `accessagent/run-*` branch.
3. Apply minimal, schema-validated edits and run the repository test suite.
4. Push the temporary branch, wait for its **Vercel Preview Deployment**, and re-audit the live preview.
5. Open one GitHub Pull Request (with before/after screenshots) **only if every fix is verified**.

---

## Why This Approach Is Better Than Alternatives

| Approach | Sees Live Rendered UI? | Tests & Builds Patch? | Re-Verifies Deployed Preview? | Safe from Touching `main`? |
| --- | --- | --- | --- | --- |
| **Static Linters / Scanners** (e.g., ESLint, Lighthouse) | Partial or none | No (reports only) | No | Yes (read-only) |
| **One-Shot AI Chat / Copilot** | No (reads source only) | Manual | Manual | Manual |
| **AccessAgent (Closed-Loop)** | **Yes** (Playwright + `axe-core` + Vision) | **Yes** (Vercel Sandbox + test command) | **Yes** (Re-audits Vercel Preview) | **Yes** (`accessagent/run-*` branch only) |

Why this matters: **a code diff is not proof.** By requiring a real browser re-audit on a real preview URL before opening a PR, AccessAgent prevents false-positive fixes and noisy pull requests.

---

## How Users Experience It

1. **Sign in and submit a URL:** The user opens the AccessAgent dashboard, enters a public website URL (or uses the built-in `/demo-target` route), and clicks **Start Audit**.
2. **Watch the live trace:** The dashboard streams progress across five clear stages:
   - `Crawl + audit`
   - `Visual inspection`
   - `Patch proposal`
   - `Re-render`
   - `Verification`
3. **Inspect evidence:** For every issue, the user sees the WCAG reference, impact level (`Critical`, `Serious`, `Moderate`), contrast chips, code diff, and before/after screenshots.
4. **Review the PR:** If every issue verifies, AccessAgent opens a clean GitHub PR with the evidence attached. If any issue cannot be proven fixed after 3 attempts, it is marked **Review** for a human instead of faking success.

### Demo and Screenshots

- **Built-in Demo Target:** Visit `/demo-target` when running locally (`http://localhost:3000/demo-target`) to explore five linked pages (`/demo-target`, `/catalog`, `/product`, `/checkout`, `/support`) with intentional accessibility defects.
- **Dashboard Preview:** Add your dashboard screenshot or walkthrough GIF in `docs/assets/` and embed it here (for example: `![AccessAgent Dashboard](docs/assets/dashboard.png)`).

---

## Core Logic (Non-Code Rules)

Before any code runs, AccessAgent enforces four strict product rules:

1. **Safe Target Gate:** Only public `http` or `https` URLs are allowed. Localhost (outside development), embedded credentials, and private network IP ranges are blocked before any browser launches.
2. **A Diff Is Not Proof:** An edit is never marked `Verified` just because the AI generated it or unit tests passed. Fresh browser evidence from the deployed preview is mandatory.
3. **Bounded Retry Loop:** Each run gets at most **3 patch attempts**. If an issue still fails or causes a regression, the loop stops and marks the item for human review.
4. **All-or-Nothing PR Gate:** A GitHub Pull Request is opened only when every finding in the batch reaches `Verified` status.

---

## System Architecture and Layers

AccessAgent is organized into five clean layers:

| Layer | Purpose | Key Files |
| --- | --- | --- |
| **1. Presentation & Ingress Layer** | Next.js 15 dashboard, GitHub OAuth, URL safety check, rate limiting, and event queueing. | `app/page.tsx`, `app/api/runs/route.ts`, `lib/url-security.ts`, `lib/rate-limit.ts` |
| **2. Durable Orchestration Layer** | Inngest workflows (`audit-patch-verify`, `scheduled-rescan`, `retention-cleanup`) with retries and step state. | `inngest/`, `app/api/inngest/route.ts` |
| **3. Browser & Visual Audit Layer** | Playwright Chromium crawler, `axe-core` static checks, accessibility-tree snapshot, and AI visual review. | `lib/audit.ts`, `lib/visual-audit.ts`, `lib/prioritize.ts` |
| **4. Isolated Patch & Preview Layer** | Vercel Sandbox repo clone, temporary `accessagent/run-*` branch, test gate, and Vercel Preview lookup. | `lib/patch.ts`, `lib/preview.ts`, `lib/ai-provider.ts` |
| **5. Persistence & PR Layer** | Typed Zod contracts, Supabase Postgres + Storage, operational alerts, and verified GitHub PR creation. | `lib/contracts.ts`, `lib/store.ts`, `lib/pr.ts`, `lib/alerts.ts` |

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

### Deployment Split (Vercel + Render)

| Service | Responsibility | Important Boundary |
| --- | --- | --- |
| **Vercel** | Public Next.js dashboard, GitHub sign-in, `POST /api/runs`, Vercel Preview Deployments, and Sandbox control plane. | Queues audit events; does **not** run the durable browser or AI workflow. |
| **Render** | Docker worker with Playwright Chromium and `/api/inngest`. | Holds AI, signing, patching, GitHub, and preview credentials. |
| **Inngest** | Durable workflow execution, retries, cron triggers, and run timeline. | Must be synced to the **Render** endpoint, not Vercel. |
| **Supabase** | GitHub OAuth sessions, Postgres run history, Realtime updates, private screenshot storage, and rate limiting. | Browser code uses only the publishable key; secret key stays server-side. |
| **GitHub** | Repository source, short-lived patch branches, stored evidence, and final PR. | Fine-grained token needs Contents and Pull requests read/write access. |

> **Important Inngest Rule:** Disconnect the Inngest Vercel integration for this project so it does not overwrite `/api/inngest` back to Vercel. Sync Inngest manually to `https://<render-worker>.onrender.com/api/inngest`.

---

## End-to-End Workflow

```text
Broken deployed page
       |
       v
1. POST /api/runs validates URL + rate limit -> queues Inngest event
       |
       v
2. Playwright + axe-core + AI visual inspection collect findings
       |
       v
3. mergeAndPrioritize() deduplicates and ranks Critical -> Serious -> Moderate
       |
       v
4. Vercel Sandbox clones repo on accessagent/run-* -> applies validated edits -> runs tests
       |
       v
5. Pushes branch -> waits for Vercel Preview Deployment
       |
       v
6. Playwright re-renders and re-audits the preview URL
       |
       +--> unresolved or regressed: retry (max 3) or mark Review
       |
       `--> all verified: upload before/after screenshots and open GitHub PR
```

For more architectural details, see [docs/architecture.md](docs/architecture.md).

---

## Core Code Snippets

These four snippets show the heart of AccessAgent's safety and verification design:

### 1. Typed Agent Contracts (`lib/contracts.ts`)
Every handoff between Audit, Patch, and Verify is strictly validated with Zod so agents never pass unverified freeform text as state:

```ts
export const IssueSchema = z.object({
  id: z.string(),
  title: z.string(),
  wcag: z.string(),
  impact: z.enum(["Critical", "Serious", "Moderate"]),
  helps: z.string(),
  selector: z.string().optional(),
  pageUrl: z.string().url().optional(),
  status: z.enum(["Found", "Verified", "Review"])
});

export const VerdictSchema = z.object({
  issueId: z.string(),
  resolved: z.boolean(),
  regression: z.boolean(),
  explanation: z.string(),
  afterScreenshotPath: z.string()
});
```

### 2. Deduplication and Impact Ranking (`lib/prioritize.ts`)
Static `axe-core` findings and AI visual findings are merged, deduplicated by WCAG rule and selector, and sorted so `Critical` barriers are fixed first:

```ts
const rank: Record<Issue["impact"], number> = { Critical: 0, Serious: 1, Moderate: 2 };

export function mergeAndPrioritize(staticIssues: Issue[], visualIssues: Issue[]) {
  const unique = new Map<string, Issue>();
  for (const issue of [...staticIssues, ...visualIssues]) {
    const key = `${issue.wcag}:${issue.selector ?? issue.title}`.toLowerCase();
    const previous = unique.get(key);
    if (!previous || rank[issue.impact] < rank[previous.impact]) unique.set(key, issue);
  }
  return [...unique.values()].sort(
    (left, right) => rank[left.impact] - rank[right.impact] || left.title.localeCompare(right.title)
  );
}
```

### 3. SSRF and Target URL Guard (`lib/url-security.ts`)
Blocks embedded credentials, non-HTTP protocols, and private-network IP addresses before launching Playwright:

```ts
export async function assertAuditableUrl(value: string) {
  const url = new URL(value);
  if (!/^https?:$/.test(url.protocol) || url.username || url.password)
    throw new Error("Use a plain http(s) URL without embedded credentials.");
  const local = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
  if (local && process.env.NODE_ENV !== "development")
    throw new Error("Local preview URLs are permitted only in development.");
  if (!local) {
    const addresses = await lookup(url.hostname, { all: true });
    if (addresses.some((item) => privateAddress(item.address)))
      throw new Error("Private-network targets cannot be audited.");
  }
  return url;
}
```

### 4. Strict Verified-Only PR Gate (`lib/pr.ts`)
A pull request cannot be opened unless every single fix in the batch is `Verified` and evidence publishing is explicitly enabled:

```ts
export async function createVerifiedPullRequest(branch: string, fixes: Issue[], runId: string, evidence: PullRequestEvidence[]) {
  if (!fixes.length || fixes.some((fix) => fix.status !== "Verified"))
    throw new Error("A pull request may contain verified fixes only.");
  if (process.env.ACCESSAGENT_PUBLISH_PR_EVIDENCE !== "true")
    throw new Error("Set ACCESSAGENT_PUBLISH_PR_EVIDENCE=true to explicitly permit PR screenshot uploads.");
  // Uploads before/after screenshots and creates the GitHub PR via Octokit
}
```

---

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

---

## Technical Glossary

| Term | Simple Meaning |
| --- | --- |
| **WCAG** | Web Content Accessibility Guidelines: the international standard for making websites usable by people with disabilities. |
| **`axe-core`** | An open-source rules engine that checks a live webpage DOM for common WCAG violations. |
| **Playwright** | A browser automation tool that opens a real Chromium browser, clicks elements, and takes screenshots. |
| **Accessibility Tree** | The structured tree of roles, names, and states that screen readers use to understand a webpage. |
| **SSRF** | Server-Side Request Forgery: an attack where a server is tricked into fetching internal or private network URLs. |
| **Vercel Sandbox** | An isolated cloud microVM where AccessAgent safely clones a repo, edits files, and runs tests. |
| **Preview Deployment** | A temporary live URL created by Vercel for a specific git branch so changes can be tested before merging. |
| **Inngest** | A durable workflow runner that manages multi-step background jobs, retries, and scheduled tasks. |
| **Zod** | A TypeScript schema library used to validate JSON inputs and AI outputs at runtime. |
| **Closed-Loop Verification** | Re-testing a proposed fix in the real environment after applying it, rather than assuming the edit worked. |

---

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

---

## Local Development

### Prerequisites

- Node.js 20+ and npm
- Optional for full live cloud audits: Supabase project, Inngest app, Vercel project, Render worker, and OpenAI or Gemini API key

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

---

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

---

## Contributing and ECWoC 2027

We welcome open-source contributors, including participants in **Elite Coders Winter of Code (ECWoC 2027)**!

- Read [CONTRIBUTING.md](CONTRIBUTING.md) for local setup, branch naming, and pull request rules.
- Read [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before participating.
- Read [SECURITY.md](SECURITY.md) for vulnerability reporting rules.
- Browse the **Issues** tab (or [docs/ecwoc-issues.md](docs/ecwoc-issues.md)) for tasks labeled `good first issue`, `level-1`, `level-2`, and `level-3`.
- Comment `/assign` on an open issue to claim it, or `/unassign` if you need to step back.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
