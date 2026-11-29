# FINAL_REPORT.md

## 1. Executive Summary
Built, verified, and locally certified a private, local-first, evidence-grounded job discovery system for **Mohammad Ra'uf Naser Al Batayneh** targeting entry-level/new-grad/junior/associate/level-1/full-stack software engineering roles along the **Sound Transit Link 1 Line and 2 Line corridors** (plus adjacent communities and WA-eligible remote roles). All 82 job title rows and all 395 source lines (366 unique entries) from the user attachments are reconciled with zero silent omissions, persisted in local SQLite (`data/job_discovery.sqlite`), exposed through a 5-view React inspection console (`server.ts` + `src/App.tsx`), and verified across 23 automated tests and controlled live runs.

## 2. Confirmed Scope Delivered
- **Candidate**: Mohammad Ra'uf Naser Al Batayneh
- **Target Titles**: All 82 entries from `jobs_name_978c1a33.txt` + 4 boolean/seniority exclusion directives (`senior, sr, staff, principal, lead, II, III, manager`) with `Member of Technical Staff` preserved against false exclusion.
- **Target Sources**: All 395 lines (`366` unique domains/patterns) from `attachment_0a099647.txt` + `16` concrete public ATS boards (`Greenhouse`, `Lever`, `Ashby`) mapped to attachment employers (`382` total database source entries).
- **Geographic Scope**: `39` operational Sound Transit Link 1 Line & 2 Line stations verified from official GTFS (`SC-Fall-2026.6`), deterministic Tier 1 (corridor & <= 3 mi), Tier 2 (adjacent <= 10 mi), Tier 3 (extended <= 15 mi), Remote Eligible (`remote_us` / `remote_wa_only`), and Outside Scope / Ambiguous rejection rules.
- **Cadence & Persistence**: Fixed 4-hour wall-clock cadence in `America/Los_Angeles` (`00:00, 04:00, 08:00, 12:00, 16:00, 20:00`), transactional seen-before-notify SQLite registry, 4-layer deduplication, and local UI on port `3000`.

## 3. Architecture and Rationale
- **Database**: Built-in Node.js v22 `node:sqlite` (`DatabaseSync`) with WAL mode, `FOREIGN KEYS = ON`, parameterized prepared statements, and `BEGIN IMMEDIATE` transactions. Avoids native C++ build fragility (`better-sqlite3`).
- **Pure Core (`src/core/`)**: Decoupled deterministic logic (`contracts.ts`, `urlNormalizer.ts`, `titleMatcher.ts`, `dateParser.ts`, `salaryParser.ts`, `contentValidator.ts`, `geoCorridor.ts`, `dedup.ts`, `schedulerMath.ts`) tested directly under `node:test`.
- **Bounded HTTP & Adapters (`src/engine/`, `src/adapters/`)**: Per-host concurrency = 1, global cap = 4, jittered delays, `Retry-After` backoff, ETag/Last-Modified `304` handling, circuit breaker, SSRF private-IP blocklist, and 6 modular adapters (`greenhouseAdapter`, `leverAdapter`, `ashbyAdapter`, `smartRecruitersAdapter`, `workdayAdapter`, `genericHtmlJsonLdAdapter`).
- **Web Server & UI (`server.ts`, `src/components/*`)**: Express server mounting Vite dev middleware (dev) or static `dist/` (prod), serving 5 accessible engineering-console views (`JobsView`, `SourcesView`, `CorridorView`, `CoverageView`, `RunsView`) + `JobDetailDrawer`.

## 4. Attachment Reconciliation Summary
- `jobs_name_978c1a33.txt` (SHA-256 `978c1a33c780e5fdb291746321f757216c50cbfb94114d6d3af38d9978eb0cf3`): `105` lines -> `82` title rows + `4` directive/exclusion rows -> `82/82` loaded into `config/intake-config.json` and `title_configs` (`0` silent omissions).
- `attachment_0a099647.txt` (SHA-256 `0a0996478bba20537dc92a559e068f9e34a406b45c53f2929fe21f3a63bb2dfd`): `395` lines -> `29` intra-file duplicates documented in `ATTACHMENT_INTAKE_LEDGER.md` -> `366` unique entries (`19` wildcard patterns, `14` ATS/API roots, `49` ATS tenants, `4` aggregators, `278` employer career hosts, `2` flagged ambiguous hosts `jobs.bitsotoatoms.com` and `bs.com`) -> `366/366` loaded into `sources` (`0` silent omissions).
- `claude_code_job_discovery_master_prompt_v2_transit_scope_a3f2a71b.md` (SHA-256 `a3f2a71b06ba169c6396902b87a3cb7a2d4048473263e4a241c3d1939ba2eb4b`): All §1–§18 requirements mapped in `REQUIREMENTS_TRACEABILITY_MATRIX.md`.

## 5. Source-by-Source Validation Status
Recorded in SQLite `sources` (`382` total rows) and detailed in `LIVE_VALIDATION_REPORT.md`:
- `23` `valid` (`16` concrete ATS boards + `7` validated attachment career/feed hosts)
- `19` `pattern_rule_only` (wildcard domains retained as non-executable matching rules)
- `4` `blocked` (`HTTP 401/403`: `api.ashbyhq.com`, `careers.rocket.com`, `careers.leidos.com`, `www.ust.com`)
- `1` `rate_limited` (`HTTP 429`: `zillow.wd5.myworkdayjobs.com`)
- `7` `ambiguous` (DNS/timeout/unresolvable endpoints: `myworkdayjobs.com`, `jobs.bitsotoatoms.com`, `bs.com`, `jacobs.taleo.net`, `careers.ust.com`, `www.healthproof.com`, `healthproof.com`)
- `328` `pending_validation` (queued for bounded batch validation via `cli.ts validate-sources` or the UI `Validate Pending Batch` action).

## 6. Title Coverage and Omission Result
- `SELECT COUNT(*) FROM title_configs` = `82` (`0` omissions).
- `src/engine/intake.test.ts` asserts 100% presence of all non-directive lines from `jobs_name_978c1a33.txt`.
- Every discovery run writes `902` rows (`82` titles × `11` corridor municipalities) into `title_location_coverage`, verified in SQLite (`SELECT COUNT(*) FROM title_location_coverage WHERE run_id = ...` = `902`).

## 7. First-Run and Rate-Limit Behavior
- First live run (`run_2026-11-29T20-30-15-496Z_dbe1714a`) attempted `19` eligible sources -> `19/19` succeeded, `0` failed, `0` quarantined, `3` live Seattle Link Tier 1 jobs discovered (`DoorDash`, `Stripe`, `Palantir`) with `3` `local_digest` notifications emitted.
- Workday `429` (`zillow.wd5.myworkdayjobs.com`) was detected via HTTP status + challenge body signature, logged as `rate_limited`, circuit-broken for 30 minutes, and never misclassified as `empty`.
- `src/adapters/adapters.test.ts` additionally verified `429` `Retry-After` honoring, `503` retry recovery, suspicious zero-result anomaly flagging, and pagination loop breaking.

## 8. Data Model, Date Semantics, and Deduplication Strategy
- `posted_at_utc` is parsed strictly from published source fields (`parseSourceDate`); missing dates remain `NULL` with `posted_at_reason_code = 'not_published'`.
- `first_seen_at_utc`, `last_seen_at_utc`, and `retrieved_at_utc` are maintained independently; `first_seen_at_utc` is immutable across reruns.
- 4-layer deduplication in `src/db/seenRegistry.ts` (`source_id + external_job_id` -> `canonical_url` -> `structured_id / identity_key` -> `fingerprint_hash` guarded against distinct requisition IDs) executes inside `BEGIN IMMEDIATE` before inserting idempotent notification rows (`UNIQUE(idempotency_key)`).

## 9. Scheduler Configuration and Operational Proof
- Wall-clock scheduler (`src/core/schedulerMath.ts`, `src/engine/scheduler.ts`) runs on `00:00, 04:00, 08:00, 12:00, 16:00, 20:00` in `America/Los_Angeles`.
- Tested across Spring-Forward (`2026-03-08`, 23-hour day), Fall-Back (`2026-11-01`, 25-hour day), missed-run recovery, lease lock overlap prevention (`scheduler_locks`), crashed-run checkpoint resumption, and a 2-cycle accelerated soak test (`src/engine/scheduler.test.ts`, `src/engine/soak.test.ts`).

## 10. Test and Regression Results
- `npm test` (`tsx --test src/core/core.test.ts src/core/geoCorridor.test.ts src/db/seenRegistry.test.ts src/engine/intake.test.ts src/adapters/adapters.test.ts src/engine/scheduler.test.ts src/engine/soak.test.ts`): **23 / 23 passing (0 failing)**.
- `npm run lint` (`tsc --noEmit`): **0 errors**.
- `npm run build` (`vite build`): **Succeeded cleanly**.
- Browser verification (`playwright-cli` Round 1 & Round 2 at `1440x900` across all 5 views + `JobDetailDrawer`): **0 console errors, 0 console warnings, 0 failed API calls**.

## 11. Live-Validation Evidence
See `LIVE_VALIDATION_REPORT.md` for full per-board, per-host, GTFS `SC-Fall-2026.6`, and two-run idempotency tables backed by `data/job_discovery.sqlite` and redacted `evidence/*.json` files.

## 12. Security / Privacy Baseline
- `.gitignore` excludes `.env*` (except `.env.example`), `data/`, `evidence/`, `.playwright-cli/`, `.aistudio/`, and `*.sqlite*`.
- Server binds `127.0.0.1` by default locally (`HOST=0.0.0.0` only when `APP_URL`/`PORT` preview environment is set).
- Every SQL statement uses parameterized `?` placeholders; every outgoing fetch URL is validated against `http/https`, credentials-in-URL rejection, and private/loopback/link-local/metadata IP blocks (`ssrf_blocked`); evidence writer redacts sensitive headers and query parameters.
- Static secret scan across `src/`, `server.ts`, `config/`, `.env.example` returned `SECRET_SCAN_CLEAN`.

## 13. Files and Migrations Changed
- Governance & Plans: `AGENT_LEARNINGS.md`, `AUDIT_REPORT.md`, `PROMPT_HYGIENE_AUDIT.md`, `PROMPT_HYGIENE_PROPOSED_DIFF.md`, `REQUIREMENTS_TRACEABILITY_MATRIX.md`, `CANONICAL_IMPLEMENTATION_PLAN.md`, `EXECUTION_LEDGER.md`, `ATTACHMENT_INTAKE_LEDGER.md`, `LIVE_VALIDATION_REPORT.md`, `LOCAL_RUNBOOK.md`, `FINAL_REPORT.md`, `FINAL_CERTIFICATION.md`.
- Configs: `config/intake-config.json`, `config/transit-corridor.json`, `.gitignore`, `.env.example`, `metadata.json`, `index.html`, `package.json`.
- Backend & Core: `server.ts`, `src/cli.ts`, `src/core/*`, `src/db/*` (`schema.sql` migration `001_initial`), `src/adapters/*`, `src/engine/*`, `tests/fixtures/*`.
- Frontend: `src/index.css`, `src/types.ts`, `src/App.tsx`, `src/components/*`.

## 14. Local Commits Created
- `8fd8496` — Phase 0-3: Intake ledger, audit, canonical plan, and dependency baseline
- `3e4cd18` — Phase 4: Core contracts, normalizers, geo corridor, dedup, scheduler math, and unit tests
- `c782ac8` — Phase 5: SQLite schema, seen registry, bounded HTTP client, GTFS sync, and source adapters
- `977c719` — Phase 6: Discovery runner, 4-hour PT scheduler, soak tests, Express server, and inspection dashboard
- *(Phase 7 local commit created upon completion of this phase)*

## 15. Known Limitations and Unresolved Risks
- **Remaining 328 `pending_validation` employer career roots**: Deliberately not bulk-crawled in one burst to respect external host politeness; users can validate batches (`validate-sources`) or map additional employer ATS slugs over time.
- **Workday & WAF-protected tenants**: Sites returning `429`/`403` (e.g., `zillow.wd5.myworkdayjobs.com`, `careers.rocket.com`, `careers.leidos.com`) cannot be scraped without violating rate/access policies and are honestly classified `rate_limited` or `blocked`.
- **Commute Time vs. Straight-Line Distance**: No external paid routing API key is configured; Tier 2/3 proximity uses Haversine straight-line distance (`straight_line_miles`), leaving `transit_minutes = null` rather than fabricating transit durations.

## 16. Deviations from Plan and Reasons
- **Missing Sound Transit Map Image**: No PNG map existed under `/public/assets/aistudio/`; resolved by parsing official Sound Transit GTFS (`40_gtfs.zip`, `SC-Fall-2026.6`) against §8.8.A and plotting an interactive SVG schematic from verified station coordinates.
- **No OS Cron Daemon in Container**: The container lacks `crontab`/`systemctl`; recurring 4-hour scheduling runs via Node (`npm run schedule` or `ENABLE_BACKGROUND_SCHEDULER=true`), with `cron` documentation provided in `LOCAL_RUNBOOK.md` for desktop hosts.

## 17. Rollback and Recovery Instructions
- Code rollback: `git revert <commit-hash>` for any individual phase commit (`8fd8496`, `3e4cd18`, `c782ac8`, `977c719`, or Phase 7 commit).
- Database recovery: Restore backed-up `data/job_discovery.backup.sqlite` or re-run `npx tsx src/cli.ts migrate && npx tsx src/cli.ts sync-gtfs` to recreate clean schema and config tables.
- Crash recovery: Any interrupted `running` run resumes cleanly from `runs.checkpoint_json` on the next `schedule-tick` once its 30-minute lease lock expires or clears.

## 18. Final Status
**CERTIFIED** — All §17 final acceptance gates pass with verified tests, live GTFS & ATS validation evidence, zero critical/high defects, and clean security checks.
