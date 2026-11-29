# CANONICAL_IMPLEMENTATION_PLAN.md

**Owner**: Lead Agent  
**Subject**: Local Evidence-Grounded Job Discovery System for Mohammad Ra'uf Naser Al Batayneh  
**Timezone Default**: `America/Los_Angeles`  
**Storage**: Local SQLite via Node.js v22 `node:sqlite` (`DatabaseSync`)

---

## 1. Current-State vs. Target Architecture

### Current-State Architecture (Verified)
- Minimal client-only Vite + React 19 + Tailwind v4 starter (`src/App.tsx` is empty).
- No SQLite database, no backend server, no source adapters, no scheduler, no tests, no `.git` history.
- Authoritative inputs reside in `/public/assets/aistudio/` (job titles list, 395-line domain list, Master Prompt v2).

### Target Architecture
1. **Configuration & Intake Layer (`config/`, `src/engine/intake.ts`)**:
   - Reconciles 100% of `jobs_name_978c1a33.txt` (82 raw titles, 4 boolean/exclusion rules) and `attachment_0a099647.txt` (395 raw lines -> 366 unique entries) into `config/intake-config.json`.
   - Seeds 39 Sound Transit Link 1 Line & 2 Line stations from live GTFS (`https://www.soundtransit.org/GTFS-rail/40_gtfs.zip`, `SC-Fall-2026.6`) into `config/transit-corridor.json` with refresh & changelog support.
2. **Pure Deterministic Core (`src/core/`)**:
   - `contracts.ts`: Zod runtime schemas, explicit enums, reason codes.
   - `urlNormalizer.ts`: URL validation, SSRF IP blocklist, tracking param stripping, canonical key generation.
   - `titleMatcher.ts`: Exact raw preservation + punctuation/en-dash/hyphen/spacing/level matching + senior-role exclusion filter.
   - `dateParser.ts`: UTC normalization, `America/Los_Angeles` display, strict null-on-missing (`not_published`).
   - `salaryParser.ts`: Raw text preservation + defensible min/max/currency/period parsing.
   - `contentValidator.ts`: Semantic classification (`valid`, `invalid`, `empty`, `blocked`, `rate_limited`, `requires_rendering`, `ambiguous`) detecting soft-404, login walls, consent walls, bot challenges, JS shells, expired postings.
   - `geoCorridor.ts`: Deterministic Haversine + municipality/subarea/corridor tiers (`tier_1`, `tier_2`, `tier_3`, `remote_eligible`, `outside_scope`, `ambiguous`), remote policy & office-contradiction checks, `TITLE_LOCATION_COVERAGE_MATRIX` builder.
   - `dedup.ts`: 4-layer identity resolution (`source+externalId` -> `canonicalUrl` -> `structuredId` -> `fingerprintHash`) & repost policy.
   - `schedulerMath.ts`: Fixed wall-clock 4-hour slots in `America/Los_Angeles` (`00:00, 04:00, 08:00, 12:00, 16:00, 20:00`), DST-aware slot calculation, missed-run recovery.
3. **Database & Seen Registry (`src/db/`)**:
   - SQLite (`data/job_discovery.sqlite`) with WAL mode, `FOREIGN KEYS = ON`, parameterized queries, schema migrations (`001_initial.sql`), transactional seen-before-notify boundary, unique indexes, quarantine, dedup decisions, coverage matrix, and lease locks.
4. **Source Adapters & Engine (`src/adapters/`, `src/engine/`)**:
   - Bounded HTTP client (`httpClient.ts`): per-host concurrency = 1, global cap = 4, jittered delay, explicit timeouts, `Retry-After` on 429/503, ETag/Last-Modified cache, circuit breaker, redacted logs.
   - Adapters: Greenhouse API, Lever API, Ashby API, SmartRecruiters API, Workday CXS, Generic HTML/JSON-LD `JobPosting`.
   - GTFS Sync (`gtfsSync.ts`), Discovery Runner (`runner.ts`), Scheduler Daemon (`scheduler.ts`).
5. **Local Server & Inspection Dashboard (`server.ts`, `src/`)**:
   - Express server on port 3000 (loopback default `127.0.0.1` for local desktop, `HOST=0.0.0.0` supported for containerized preview) serving `/api/*` and Vite/dist frontend.
   - Clean SaaS/Engineering Console UI (`Jobs`, `Sources`, `Transit Corridor`, `Titles & Coverage`, `Runs & Schedule`).

---

## 2. Verified Facts vs. Assumptions

- **Verified Facts**: Node v22.23.5 + `node:sqlite` + `node:test` + `tsx` + `express` + `playwright-cli` work; Sound Transit `40_gtfs.zip` (`SC-Fall-2026.6`) is live and lists 39 Link 1/2 Line stations including Pinehurst, Judkins Park, Mercer Island, Federal Way Downtown; Greenhouse/Lever/Ashby/SmartRecruiters JSON APIs return live HTTP 200; Workday CXS returns HTTP 429 challenge pages under automated requests.
- **Assumptions**:
  - Employer career domains without a mapped public ATS slug in `attachment_0a099647.txt` are validated directly via `genericHtmlJsonLdAdapter` for transport/semantic status, and concrete local employer ATS boards (Stripe, Databricks, DoorDash, Okta, Rubrik, Samsara, SeatGeek, Amperity, Airbnb, Instacart, Roblox, Snowflake, Perplexity, Ramp, Commure, Doppel, Palantir, Spotify, etc.) are linked directly to their attachment domains (`stripe.com`, `www.databricks.com`, `careersatdoordash.com`, `www.okta.com`, `www.rubrik.com`, `www.samsara.com`, `seatgeek.com`, `amperity.com`, `careers.airbnb.com`, `instacart.careers`, `careers.roblox.com`, `careers.snowflake.com`, `www.perplexity.ai`, `www.commure.com`, `www.doppel.com`, etc.) so first execution yields genuine live jobs on day one!
  - Road/transit routing APIs (requiring paid keys) are not configured locally; therefore Tier 2/3 distance uses Haversine distance explicitly labeled as straight-line fallback (`geocoding_source` / `straight_line_miles`, `transit_minutes = null` with `not_published`/`routing_unavailable` provenance) — never falsely claiming straight-line distance is transit commute time.

---

## 3. Architecture Decisions & Rejected Alternatives

| Decision | Choice | Rejected Alternative | Rationale |
| :--- | :--- | :--- | :--- |
| SQLite driver | Built-in `node:sqlite` (`DatabaseSync`) | `better-sqlite3` or `sql.js` | Native C++ compilation (`better-sqlite3`) risks ABI issues; `node:sqlite` is built into Node v22.23.5, synchronous, transactional, and supports prepared statements cleanly. |
| HTML & Schema validation | `cheerio` + `zod` (single batched install) | Custom regex HTML scraping / hand-rolled validation | Regex HTML scraping fails on nested JSON-LD/DOM structures; `zod` enforces contract-first boundaries at ingestion/quarantine. |
| 4-hour schedule semantics | Fixed local wall-clock slots (`00:00, 04:00, 08:00, 12:00, 16:00, 20:00` `America/Los_Angeles`) | 4h-after-completion floating drift | Fixed wall-clock slots keep predictable 4-hour cadence and clean DST transition semantics. |
| Browser automation | Direct HTTP / ATS APIs first; Playwright CLI only as optional/future fallback for explicit `requires_rendering` | Headless browser for all 366 sources | Direct HTTP/API is faster, lower-footprint, respects rate limits, and avoids triggering bot defenses unnecessarily. |

---

## 4. Phase Ordering & Immutable Task Cards

### Phase 0–3: Preflight, Intake, Audit & Canonical Plan
- **Task P0-01**: Environment preflight, dependency check, attachment hashing. Owner: Lead Agent. Status: `[x]`
- **Task P1-01**: Complete Attachment Intake Ledger (`ATTACHMENT_INTAKE_LEDGER.md`) & machine-readable config (`config/intake-config.json`, `config/transit-corridor.json`). Owner: Lead Agent. Status: `[x]`
- **Task P2-01**: Existing-system & prompt-hygiene audit (`AUDIT_REPORT.md`, `PROMPT_HYGIENE_AUDIT.md`, `PROMPT_HYGIENE_PROPOSED_DIFF.md`). Owner: Lead Agent. Status: `[x]`
- **Task P3-01**: Canonical plan & traceability matrix (`CANONICAL_IMPLEMENTATION_PLAN.md`, `REQUIREMENTS_TRACEABILITY_MATRIX.md`). Owner: Lead Agent. Status: `[x]`

### Phase 4: Foundation, Dependencies, Core Contracts & Pure Logic
- **Task P4-01**: Update `.gitignore` (protect `data/`, `evidence/`, `.playwright-cli/`, `*.sqlite*`), `.env.example`, `metadata.json`, `index.html`, initialize local Git baseline commit, and install `cheerio` + `zod`.
  - Write scope: `.gitignore`, `.env.example`, `metadata.json`, `index.html`, `package.json`.
  - Forbidden: Editing attachments under `public/assets/aistudio/`.
  - Acceptance: `npm run lint` passes; Git baseline commit created; `.gitignore` ignores `data/` and `evidence/`. Status: `[x]`
- **Task P4-02**: Implement `src/core/` pure modules (`contracts.ts`, `urlNormalizer.ts`, `titleMatcher.ts`, `dateParser.ts`, `salaryParser.ts`, `contentValidator.ts`, `geoCorridor.ts`, `dedup.ts`, `schedulerMath.ts`).
  - Write scope: `src/core/*.ts`.
  - Tests: `src/core/*.test.ts` via `npx --yes tsx --test`.
  - Acceptance: 100% unit tests pass covering all title punctuation/hyphen variants, geographic regression cases (§8.8.F), date/salary/URL/content/dedup/DST rules. Status: `[x]`

### Phase 5: SQLite Schema, Migrations, Seen Registry & Adapters
- **Task P5-01**: Implement SQLite migrations (`src/db/schema.sql`, `src/db/migrate.ts`, `src/db/database.ts`, `src/db/seenRegistry.ts`).
  - Acceptance: Unique constraints, FK constraints, transactional seen-before-notify ordering, repost policy, and quarantine writes verified by `src/db/seenRegistry.test.ts`. Status: `[x]`
- **Task P5-02**: Implement bounded HTTP client (`src/engine/httpClient.ts`), GTFS sync (`src/engine/gtfsSync.ts`), and 6 source adapters (`src/adapters/*.ts`).
  - Acceptance: Adapter & adversarial corpus tests (`tests/fixtures/*`, `src/adapters/adapters.test.ts`, `src/engine/adversarial.test.ts`) pass deterministically. Status: `[x]`

### Phase 6: Discovery Runner, 4-Hour Scheduler, Soak Validation & Local UI
- **Task P6-01**: Implement discovery runner (`src/engine/runner.ts`), 4-hour `America/Los_Angeles` scheduler (`src/engine/scheduler.ts`), and CLI (`src/cli.ts`).
  - Acceptance: Dry-run, idempotent rerun, 2-cycle accelerated clock soak test, overlap lock test, and restart recovery test (`src/engine/scheduler.test.ts`, `src/engine/soak.test.ts`) pass. Status: `[x]`
- **Task P6-02**: Implement Express backend (`server.ts`), update `package.json` scripts (`dev`, `start`, `test`, `run-once`, `schedule`), and build clean local UI (`src/App.tsx`, `src/components/*`).
  - Acceptance: `compile_applet`, `lint_applet`, full test suite, and `playwright-cli` browser verification (desktop 1440x900 + interactive journeys + 0 console/API errors) pass. Status: `[x]`

### Phase 7: Controlled Live Validation & Final Certification
- **Task P7-01**: Execute controlled live validation against GTFS + attachment-defined sources, record `LIVE_VALIDATION_REPORT.md`, run secret scan, write `LOCAL_RUNBOOK.md`, `FINAL_REPORT.md`, and `FINAL_CERTIFICATION.md` (only if all §17 gates pass). Status: `[x]`

---

## 5. Rollback & Blocker Criteria
- **Rollback**: Every phase corresponds to one focused local Git commit. Rollback of any phase is `git revert <phase-commit>` (or restoring `data/job_discovery.sqlite` backup before migration).
- **Genuine Blocker Criteria**: Missing user credentials required for authenticated sources, total outbound network loss blocking live GTFS/source validation, or irreconcilable contract conflict. Blocked items remain `[ ]` with a `BLOCKER_REPORT.md`.
