# PROMPT_HYGIENE_AUDIT.md

**Scope Audited**:
1. User-supplied Master Prompt: `/public/assets/aistudio/claude_code_job_discovery_master_prompt_v2_transit_scope_a3f2a71b.md`
2. Pasted duplicate prompt: `/public/assets/aistudio/Paste_November_29__2026_-_12_11PM_3cc5c814`
3. Repository instructions/configs: `.env.example`, `metadata.json`, `package.json`, `vite.config.ts` (note: no `CLAUDE.md`, `AGENTS.md`, `.claude/rules/**`, or MCP config files exist in `/app/applet`).

---

## Findings

| ID | Category | Location | Finding | Severity |
| :--- | :--- | :--- | :--- | :--- |
| PH-01 | Duplicated input | `Paste_November_29__2026_-_12_11PM_3cc5c814` | Full plain-text duplicate of `claude_code_job_discovery_master_prompt_v2_transit_scope_a3f2a71b.md` (with extra blank lines and repeated body), inflating context without new requirements. | Low |
| PH-02 | Missing external asset assumption | Master Prompt §8.8 | References "the user's attached Sound Transit map" as a visual attachment, whereas only text/markdown attachments exist in `/public/assets/aistudio/`. Mitigated because §8.8.A explicitly lists every station and mandates live Sound Transit GTFS verification. | Medium |
| PH-03 | Authority boundary / Git precondition | Master Prompt §4 & §15 | Assumes an existing Git repository (`git status --short`, branch/worktree, one commit per phase), whereas `/app/applet` starts without `.git`. | Medium |
| PH-04 | Unverified sub-agent / slash-command assumption | Master Prompt §6 | References Claude Code-specific `/claude-api prompt-audit` slash command and `CLAUDE.md` / `.claude/rules/**`, which are absent in this runtime. | Low |
| PH-05 | Host binding conflict | Master Prompt §10 vs Container Runtime | §10 specifies binding local services to loopback (`127.0.0.1`) by default, while AI Studio preview container requires port `3000` reachable on `0.0.0.0` in preview. Conservative resolution: default `HOST` to `127.0.0.1` for local workstation execution and allow explicit `HOST=0.0.0.0` (used when `APP_URL`/`PORT` container env is active). | Medium |
| PH-06 | Scope & scraping safety | Master Prompt §0, §1, §8.1 | Strong, well-aligned safety boundaries: explicitly forbids bypassing CAPTCHAs, login walls, paywalls, or robots restrictions; explicitly requires distinguishing `429`/blocked/empty from valid results. Zero unsafe-scraping directives found. | Info (Compliant) |
| PH-07 | Evidence & non-fabrication | Master Prompt §3.2, §8.4, §8.5, §8.9 | Strong anti-fabrication rules: forbids inventing `posted_at`, salary, location, or universal extraction accuracy %. | Info (Compliant) |

## Conclusion
No prompt-hygiene edits are applied automatically to the user's attached prompt files (attachments are immutable authoritative inputs). Proposed clarifications are documented in `PROMPT_HYGIENE_PROPOSED_DIFF.md`.
