---
description: 全流程开发 — 对齐、实现、门禁实证
---
// turbo-all

# Development Workflow

## 0. Intent & Scope Alignment
- Request vague or missing domain terms? Restate the goal and problem in plain words first (or load `.agents/skills/poteto-workflow/SKILL.md` / recommend `/grill-me` to clarify boundaries before writing code).
- Gather codebase facts BEFORE asking the user; never ask what `rg` or source files already answer.

## 1. Understand & Stack Gate
- Inspect targeted source files, existing tests, and `.agents/AGENTS.local.md` (Rule -> Enforcing Check table).
- If creating or expanding stack/database/deployment choices, resolve profile priority: user instruction > project docs (`AGENTS.md`, `README.md`, `docs/`) > existing code/package/lock evidence > project overlay > blocked.
- Never migrate frameworks, rewrite build tooling, or swap providers unless explicitly requested.

## 2. Plan & Delegation Gate
- Break complex work into small, verifiable units; follow `AGENTS.md#Delegation Gate` to resolve `native | managed | panel | human-loop` before editing.
- Subagent briefs must declare role, exact file ownership, verification command, and output format. Never run concurrent writers on overlapping files.

## 3. Implement (Root-Cause & Zero Bad Examples)
- Fix root causes instead of bolting on symptom guards or broad suppressions (`@vibe-escape: <reason>` only applies to the current or immediately following statement).
- Keep the codebase clean as agent context: delete superseded helpers and workaround comments so future agents do not copy temporary hacks.
- Use Lore Commit trailers (`Rejected:`) when abandoning non-obvious alternatives.

## 4. Verify (Mandatory — No Evidence = Not Complete)
Run the narrowest meaningful tests first, then enforce affected repository gates:
- Unit / component tests: `bun test <target>` (or `bun run test`)
- Type & boundary checks: `bun run typecheck` and `bun run check:architecture`
- Vibe & A11y governance: `bun run check:vibe-governance`
- Style / UI changes: `bun run check:styles` and `bun scripts/ui-state-evidence-check.ts` (plus browser verification when visual behavior changes)
- Package export changes: `bun run build:packages` before downstream example/consumer checks

## 5. Scope Discipline & Completion Gate
Before declaring done, verify:
- [ ] Requested behavior is fully implemented with zero scope reduction
- [ ] Diff is minimal, readable, and introduces no speculative abstractions or dead prose
- [ ] Affected deterministic checks pass with fresh command output
- [ ] Long or multi-agent runs record pointer-based evidence (`commit`, `file:line`, test/screenshot path) rather than narrative summaries
- [ ] Conventional Commits format (`feat:`, `fix:`, `refactor:`) used ONLY when the user explicitly requests a commit
