# Security Policy

## Reporting a Vulnerability

AccessAgent runs browser audits, AI calls, sandboxed commands, and GitHub pull request workflows. Security is very important to us.

If you find a security issue, please do **not** open a public GitHub issue. Instead, report it privately to the maintainers:

1. Use GitHub's "Report a vulnerability" button in the Security tab if enabled, or
2. Contact the repository owner (`git791`) directly with details and steps to reproduce the problem.

We will review your report, confirm the issue, and work on a fix before sharing details publicly.

## Security Rules for Contributors

When writing code or opening pull requests, please follow these rules:

- Never commit `.env.local`, API keys, Supabase secret keys, Vercel tokens, or GitHub tokens.
- Keep `SUPABASE_SECRET_KEY` and AI provider keys on the server or worker side only. Never expose them in browser code or `NEXT_PUBLIC_*` variables.
- Do not bypass URL safety checks in `lib/url-security.ts`. Target URLs must stay safe from SSRF and private-network access.
- Do not change sandbox or branch safety rules so that automated edits write directly to `main`.
