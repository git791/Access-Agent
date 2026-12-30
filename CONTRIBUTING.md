# Contributing to AccessAgent

Welcome to **AccessAgent**! We are excited to have you contribute, especially if you are joining through **Elite Coders Winter of Code (ECWoC 2027)**.

This guide explains how to set up the project, pick an issue, and open a clean pull request.

## Communication

- **GitHub Issues:** Use issues to ask questions about a specific task or to request assignment.
- **GitHub Discussions:** Use discussions for general questions, ideas, or setup help.

## How ECWoC 2027 Issues Work

We label every issue so you can find tasks that match your skill level:

| Label | Meaning |
| --- | --- |
| `good first issue` | Great for first-time contributors |
| `level-1` | Beginner task (docs, small UI tweaks, unit tests, minor fixes) |
| `level-2` | Intermediate task (new API validation, dashboard features, integration tests) |
| `level-3` | Advanced task (browser audit logic, sandbox patching, orchestration, security) |
| `bug` | Something is broken and needs a fix |
| `enhancement` | A new feature or improvement |
| `documentation` | Docs, guides, comments, or examples |
| `help wanted` | Open for community contributors |

### Claiming an Issue

1. Browse the open issues and pick one that fits your level.
2. Leave a short comment on the issue asking to be assigned (for example: "I would like to work on this for ECWoC 2027").
3. Wait for a Project Admin or maintainer to assign the issue to you before starting, so two people do not do the same work.
4. If you get stuck or cannot finish, please leave a comment so someone else can take over.

## Local Setup

### Prerequisites

- Node.js 20 or newer
- npm
- Git

### Steps

1. **Fork** the repository to your GitHub account.
2. **Clone** your fork:

   ```bash
   git clone https://github.com/<your-username>/Access-Agent.git
   cd Access-Agent
   ```

3. **Install dependencies:**

   ```bash
   npm install
   ```

4. **Copy the environment template:**

   ```bash
   copy .env.example .env.local
   ```

   On macOS or Linux, use `cp .env.example .env.local`.

5. **Run the development server:**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` in your browser. You can explore the dashboard UI and `/demo-target` pages without setting up external cloud keys.

## Running Checks

Before you open a pull request, run these commands and make sure they pass:

```bash
npm run lint
npm run test
npm run build
```

If you changed UI pages or routes, also run the Playwright end-to-end tests if you have Playwright browsers installed:

```bash
npm run test:e2e
```

## Pull Request Process

1. **Create a new branch** from `main`:
   - For features: `feat/short-description`
   - For bug fixes: `fix/short-description`
   - For docs: `docs/short-description`

2. **Make small, focused changes.** Only touch the files needed for your issue.

3. **Write clear commit messages.** Examples:
   - `fix(url): block trailing dot localhost bypass`
   - `docs(readme): clarify local setup steps`
   - `test(prioritize): add edge case for tie breaking`

4. **Push your branch** to your fork and **open a Pull Request** against `main`.

5. **Fill out the Pull Request template** completely. Link the issue using `Closes #<issue-number>`.

6. **Respond to review feedback.** Maintainers will review your PR, suggest improvements if needed, and merge it once all checks pass.

Thank you for helping make web accessibility remediation better!
