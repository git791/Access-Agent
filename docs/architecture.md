# AccessAgent Runtime Architecture

## Chosen Stack

| Concern | Choice | Responsibility |
| --- | --- | --- |
| Isolated patch execution | Vercel Sandbox | Runs agent-generated edits and test commands in an isolated microVM. |
| Durable orchestration | Inngest | Coordinates audit, patch, verify, and retry steps with full run history. |
| Agent contracts | OpenAI Structured Outputs + Zod | Validates each role handoff before the next step runs. |
| Live dashboard | Server-Sent Events + Supabase Realtime | Streams trace events and persists reconnectable state. |
| Data and evidence | Supabase Postgres + Storage | Stores runs, findings, verdicts, and before/after screenshots. |
| Browser baseline | Playwright + `axe-core` | Captures rendered pages and static accessibility findings. |
| Pull request | Octokit | Creates a GitHub PR only after every fix is verified. |
| Hosting split | Vercel + Render | Vercel hosts the dashboard and ingress API; Render runs the Playwright Docker worker. |

## Non-Negotiable Safety Boundary

The Next.js application never runs patch commands on a developer machine or directly on `main`. Every patch runs inside a fresh Vercel Sandbox clone on a temporary `accessagent/run-*` branch. Credentials stay server-side, and browser screenshots are saved as private evidence in Supabase until published.

## Event Flow

1. `accessagent/audit.requested` starts an Inngest run on the Render worker.
2. The audit step crawls the target, runs `axe-core` and visual review, and builds a validated `AuditHandoff`.
3. The patch step sends findings to the patch role, applies edits inside Vercel Sandbox, runs tests, and produces a `PatchHandoff`.
4. The verify step audits the Vercel Preview Deployment and returns a `Verdict`. Failed or regressed verdicts loop back to patch (up to 3 attempts).
5. Verified findings are saved to Supabase and shown in the dashboard. A GitHub PR is opened only when all included verdicts are verified.

The canonical TypeScript contracts live in [lib/contracts.ts](../lib/contracts.ts). No agent passes unstructured text as executable state.
