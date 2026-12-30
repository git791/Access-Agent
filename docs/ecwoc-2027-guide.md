# ECWoC 2027 Project Admin Submission Guide

Use this guide when submitting **AccessAgent** as a Project Admin for **Elite Coders Winter of Code (ECWoC 2027)**.

## Pre-Submission Checklist

- [x] Public GitHub repository: `https://github.com/git791/Access-Agent`
- [x] `README.md` with clear overview, problem statement, tech stack, and local setup steps
- [x] `CONTRIBUTING.md` with fork, branch, test, and PR workflow
- [x] `CODE_OF_CONDUCT.md` for community standards
- [x] `SECURITY.md` for responsible vulnerability reporting
- [x] `LICENSE` (MIT License)
- [x] `.github/ISSUE_TEMPLATE/` and `.github/PULL_REQUEST_TEMPLATE.md`
- [ ] Enable **GitHub Discussions** in your repository Settings on GitHub (recommended as a communication channel)
- [ ] Publish the 20 prepared issues to GitHub Issues (see "Publish Issues to GitHub" below)

## Ready-to-Use Submission Details

Copy these values into the ECWoC 2027 Project Admin registration form:

- **Project Name:** AccessAgent
- **Repository URL:** `https://github.com/git791/Access-Agent`
- **Short Description:** A closed-loop web accessibility remediation agent that audits live sites with Playwright and axe-core, patches code in an isolated sandbox branch, re-renders a preview, and opens a GitHub PR only after fresh browser evidence verifies the fix.
- **Problem Statement:** Developers often discover web accessibility issues late, or get automated code suggestions that never get tested on a real rendered page.
- **Objectives:**
  - Detect real accessibility barriers using Playwright, axe-core, and AI visual review.
  - Apply minimal source fixes safely inside Vercel Sandbox on a temporary branch.
  - Re-verify every fix on a deployed preview before opening a pull request.
- **Suggested Track:** AI/ML or Web and DevTools
- **Tech Stack Tags:** `Next.js`, `React`, `TypeScript`, `Playwright`, `axe-core`, `OpenAI`, `Gemini`, `Inngest`, `Supabase`, `Vercel Sandbox`
- **Communication Channel:** GitHub Issues and GitHub Discussions on `https://github.com/git791/Access-Agent`

## Issue Difficulty Tiers for ECWoC 2027

| Label | Tier | Typical Scope |
| --- | --- | --- |
| `level-1` + `good first issue` | Beginner | Docs, unit tests, small UI tweaks, minor fixes |
| `level-2` | Intermediate | New validations, dashboard features, API improvements, E2E tests |
| `level-3` | Advanced | Browser audit logic, sandbox patching, orchestration, security |

## Publish Issues to GitHub

We prepared 20 scoped issues in `.github/ecwoc-issues.json`. The script can use your GitHub CLI (`gh`) login automatically (or `GITHUB_TOKEN` if you prefer).

1. Run a dry run first to preview what will be created:

   ```bash
   node scripts/publish-issues.mjs --dry-run
   ```

2. Sign in with GitHub CLI if you are not signed in yet:

   ```bash
   gh auth login
   ```

3. Run the script to publish all labels and issues:

   ```bash
   node scripts/publish-issues.mjs
   ```

After running, check `https://github.com/git791/Access-Agent/issues` to confirm all 20 issues and labels appear cleanly.
