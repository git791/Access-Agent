import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const owner = process.env.GITHUB_OWNER || "git791";
const repo = process.env.GITHUB_REPO || "Access-Agent";
const dryRun = process.argv.includes("--dry-run");

function resolveToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;
  const ghCandidates = ["gh", "C:\\Program Files\\GitHub CLI\\gh.exe"];
  for (const bin of ghCandidates) {
    if (bin.includes("\\") && !existsSync(bin)) continue;
    try {
      const value = execFileSync(bin, ["auth", "token"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
      if (value) return value;
    } catch {
      // Try next candidate
    }
  }
  return "";
}

const token = resolveToken();

const labels = [
  { name: "ecwoc27", color: "0e8a16", description: "Elite Coders Winter of Code 2027" },
  { name: "level-1", color: "c2e0c6", description: "Beginner friendly task (ECWoC Level 1)" },
  { name: "level-2", color: "fef2c0", description: "Intermediate task (ECWoC Level 2)" },
  { name: "level-3", color: "f9d0c4", description: "Advanced task (ECWoC Level 3)" },
  { name: "good first issue", color: "7057ff", description: "Good for newcomers" },
  { name: "help wanted", color: "008672", description: "Extra attention is needed" },
  { name: "bug", color: "d73a4a", description: "Something is not working" },
  { name: "enhancement", color: "a2eeef", description: "New feature or request" },
  { name: "documentation", color: "0075ca", description: "Improvements or additions to documentation" },
  { name: "testing", color: "bfd4f2", description: "Unit or end-to-end test coverage" },
  { name: "security", color: "b60205", description: "Security hardening and validation" }
];

const issuesPath = resolve(process.cwd(), ".github/ecwoc-issues.json");
const issues = JSON.parse(readFileSync(issuesPath, "utf8"));

async function githubRequest(path, method = "GET", body) {
  const response = await fetch(`https://api.github.com/repos/${owner}/${repo}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json"
    },
    body: body ? JSON.stringify(body) : undefined
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub API ${method} ${path} failed (${response.status}): ${text}`);
  }
  return response.json();
}

async function ensureLabels() {
  const existing = await githubRequest("/labels?per_page=100");
  const existingNames = new Set(existing.map((item) => item.name.toLowerCase()));

  for (const label of labels) {
    if (existingNames.has(label.name.toLowerCase())) {
      console.log(`Label exists: ${label.name}`);
      continue;
    }
    await githubRequest("/labels", "POST", label);
    console.log(`Created label: ${label.name}`);
  }
}

async function createIssues() {
  const existing = await githubRequest("/issues?state=all&per_page=100");
  const existingTitles = new Set(existing.map((item) => item.title.toLowerCase()));

  for (const issue of issues) {
    if (existingTitles.has(issue.title.toLowerCase())) {
      console.log(`Issue exists, skipping: ${issue.title}`);
      continue;
    }
    const created = await githubRequest("/issues", "POST", {
      title: issue.title,
      body: issue.body,
      labels: issue.labels
    });
    console.log(`Created issue #${created.number}: ${created.title}`);
  }
}

if (dryRun) {
  console.log(`Dry run for ${owner}/${repo}`);
  console.log(`Labels to ensure: ${labels.map((l) => l.name).join(", ")}`);
  console.log(`Issues to create: ${issues.length}`);
  for (const [index, issue] of issues.entries()) {
    console.log(`${index + 1}. [${issue.labels.join(", ")}] ${issue.title}`);
  }
  process.exit(0);
}

if (!token) {
  console.error("No GitHub token found. Run 'gh auth login' or set GITHUB_TOKEN, or use --dry-run to preview.");
  process.exit(1);
}

await ensureLabels();
await createIssues();
console.log("Done publishing ECWoC 2027 labels and issues.");
