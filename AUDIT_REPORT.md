# AUDIT_REPORT.md — Phase 0 & Phase 2 Existing-System Audit

**Date**: 2026-11-29  
**Workspace Root**: `/app/applet`  
**Audit Mode**: Read-only discovery prior to any application code changes.

---

## 1. Repository & Environment Preflight

| Property | Verified Value |
| :--- | :--- |
| Repository root | `/app/applet` |
| Git status | Not initially a git repository (`git status` returned `fatal: not a git repository`). `git 2.34.1` binary is installed. |
| Tracked/untracked pre-existing files | 11 root entries: `.env.example`, `.gitignore`, `bun.lock`, `index.html`, `metadata.json`, `package.json`, `tsconfig.json`, `vite.config.ts`, `public/assets/aistudio/*` (4 attachments), `src/{App.tsx,index.css,main.tsx}`, `node_modules/` |
| Node.js / npm | `v22.23.5` / `10.9.9` |
| Built-in SQLite | `node:sqlite` (`DatabaseSync`, `StatementSync`) verified working |
| Python | `Python 3.11.2` |
| Browsers / Automation | `/usr/local/bin/playwright-cli` + headless Chromium (`/ms-playwright`) |
| System scheduler binaries | None (`crontab`, `systemctl`, `at` absent in container) |
| Configured env var names (redacted) | `APP_URL`, `APPLET_DIR`, `APPLET_ID`, `CSP_HEADER_VALUE`, `DEFAULT_APP_PORT`, `NG_ALLOWED_HOSTS`, `NODE_ENV`, `NODE_OPTIONS`, `PLAYWRIGHT_BROWSERS_PATH`, `PLAYWRIGHT_CLI_VERSION`, `PORT` |

### Existing Commands (`package.json`)
- Dev: `vite --port=3000 --host=0.0.0.0` (must be updated to `tsx server.ts` to host API + scheduler + Vite middleware)
- Build: `vite build`
- Lint / Type-check: `tsc --noEmit`
- Unit / Integration tests: None configured yet
- Migrations: None configured yet

---

## 2. Attachment Inventory & Integrity Audit

1. `/public/assets/aistudio/jobs_name_978c1a33.txt` (`sha256: 978c1a33c780e5fdb291746321f757216c50cbfb94114d6d3af38d9978eb0cf3`, 105 lines):
   - Authoritative list of 82 job title entries across 6 groups + 4 boolean search/exclusion queries in section 7.
   - Notable edge cases: en-dash vs hyphen (`–` vs `-`), inline parenthetical notes (`(en dash; ...)`, `(common at banks)`, `, written as one word`), compound `/` rows (`SDE I / SDE 1 / SDE-1`), Roman numeral `I` vs numeric `1` vs `L1`/`Level 1`, and exclusion terms (`senior`, `sr`, `staff`, `principal`, `lead`, `II`, `III`, `manager`).
2. `/public/assets/aistudio/attachment_0a099647.txt` (`sha256: 0a0996478bba20537dc92a559e068f9e34a406b45c53f2929fe21f3a63bb2dfd`, 395 lines):
   - Authoritative list of 395 source domain lines -> 366 unique entries (`29` intra-file duplicates).
   - Breakdown: 19 unique wildcard patterns (`*.icims.com`, etc.), 14 ATS API/platform roots (`boards-api.greenhouse.io`, `api.ashbyhq.com`, `api.lever.co`, `api.smartrecruiters.com`, etc.), 49 ATS tenant hosts (`*.myworkdayjobs.com`, `*.icims.com`, `*.oraclecloud.com`, etc.), 4 aggregator/feed hosts, 2 flagged ambiguous/typo hosts (`jobs.bitsotoatoms.com`, `bs.com`), and 278 direct employer career hosts.
3. `/public/assets/aistudio/claude_code_job_discovery_master_prompt_v2_transit_scope_a3f2a71b.md` (`sha256: a3f2a71b06ba169c6396902b87a3cb7a2d4048473263e4a241c3d1939ba2eb4b`, 931 lines):
   - Authoritative architecture, geographic transit corridor scope (Link 1 Line + Link 2 Line + adjacent communities), error-proof execution contract, and acceptance criteria.
4. `/public/assets/aistudio/Paste_November_29__2026_-_12_11PM_3cc5c814` (`sha256: 3cc5c81458358c5cc2b20c48493fca3f2671c579aa65e8ecd9a4a9bbf0a4322b`, 2523 lines):
   - Plain-text copy of the Master Prompt (reconciled; zero unique rules absent from the `.md` file).
5. **Missing visual map check**: No Sound Transit map PNG/JPG is present in `/public/assets/aistudio/`. Station corridor seeds are explicitly provided in Master Prompt §8.8.A and verified live against official Sound Transit GTFS feed `40_gtfs.zip` (`SC-Fall-2026.6`).

---

## 3. Existing Application Audit

- **Architecture**: Minimal React 19 + Vite 8 + Tailwind v4 client-only stub (`src/App.tsx` renders empty `<div></div>`). No backend (`server.ts`), no database, no adapters, no scheduler, no tests exist yet.
- **Security & Config**:
  - `.env.example` contains `GEMINI_API_KEY` and `APP_URL` template placeholders (no secrets).
  - `.gitignore` ignores `node_modules/`, `build/`, `dist/`, `coverage/`, `.env*`, but does **not** yet ignore SQLite DB files (`data/`, `*.sqlite*`), local downloaded evidence (`evidence/`), or `.playwright-cli/`.
  - `metadata.json` has empty `name` and `description` and `index.html` has placeholder `"My Google AI Studio App"`.
- **Gap Summary**: All required backend, SQLite seen-registry, URL validation, source adapters, title/geo matchers, 4-hour `America/Los_Angeles` scheduler, test suite, and local inspection UI must be designed and built from scratch under the smallest suitable architecture.
