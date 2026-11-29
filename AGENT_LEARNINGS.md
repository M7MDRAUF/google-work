# AGENT_LEARNINGS.md — Durable Project Memory

Only verified facts, runtime observations, failures, workarounds, and constraints are recorded here.

## Environment & Runtime Facts (Verified 2026-11-29)
- **Workspace root**: `/app/applet`. Not initially a Git repository (`git status` fails with `not a git repository`). `git 2.34.1` is available.
- **Node.js**: `v22.23.5`, npm `10.9.9`. Built-in `node:sqlite` (`DatabaseSync`, `StatementSync`) and `node:test` are available natively with zero native C++ compilation overhead.
- **Python**: `Python 3.11.2` available for read-only verification if needed.
- **Pre-installed tools**: `tsx ^4.21.0`, `express ^4.21.2`, `lucide-react ^0.546.0`, `react ^19.0.1`, `tailwindcss ^4.3.3`, `vite ^8.3.0`, and global `playwright-cli` with headless Chromium.
- **System schedulers**: `crontab`, `systemctl`, and `at` are not present in the container image; therefore, recurring 4-hour scheduling must be implemented as a timezone-aware Node scheduler daemon with SQLite lease/lock persistence (`scheduler_locks`), plus standalone CLI and optional host cron/systemd templates for local workstation deployment.
- **Dev server constraints**: Container requires port `3000` (`PORT=3000`, HMR disabled via `DISABLE_HMR=true`). Local desktop runs default to loopback (`127.0.0.1`) unless overridden by `HOST=0.0.0.0` in containerized previews.

## External Data & Source Behavior (Verified 2026-11-29)
- **Sound Transit Official GTFS Feed**: `https://www.soundtransit.org/GTFS-rail/40_gtfs.zip` returned `HTTP 200` (`3,154,345` bytes), `feed_version: SC-Fall-2026.6` (`20261101`–`20270326`).
  - Route `100479` (`1 Line`) runs Lynnwood City Center (`N23`) to Federal Way Downtown (`S07`), including infill station **Pinehurst** (`N13`), **Kent Des Moines** (`S03`), and **Star Lake** (`S05`).
  - Route `2LINE` (`2 Line`) runs Lynnwood City Center (`N23`) to Downtown Redmond (`E31`), including **Judkins Park** (`E01`) and **Mercer Island** (`E07`).
  - Total unique operational Link stations (`location_type=1`): **39**.
- **Public ATS JSON APIs**:
  - `boards-api.greenhouse.io/v1/boards/{slug}/jobs` returned `HTTP 200` JSON for `stripe`, `databricks`, `doordashusa`, `okta`, `rubrik`, `samsara`, `seatgeek`, `amperity`, `duolingo`, `instacart`, `airbnb`, `roblox`; returned `404` for unmapped guesses `redfin`, `digitalocean`, `remitly`, `hashicorp`, `stokespace` (confirming slugs must never be guessed without verification).
  - `api.ashbyhq.com/posting-api/job-board/{slug}` returned `HTTP 200` JSON for `snowflake`, `perplexity`, `ramp`, `doppel`, `commure`.
  - `api.lever.co/v0/postings/{slug}?mode=json` returned `HTTP 200` JSON for `palantir`, `spotify`.
  - `api.smartrecruiters.com/v1/companies/Visa/postings` returned `HTTP 200` JSON (`50` bytes empty list for Visa, verifying JSON schema structure).
  - Workday CXS endpoints (`remitly.wd5.myworkdayjobs.com`, `zillow.wd5.myworkdayjobs.com`) returned `HTTP 429` with HTML challenge pages (`28KB`), proving strict rate-limit/bot-challenge detection is essential and Workday must not be hammered.

## Attachment Discrepancies & Edge Cases Discovered
- `jobs_name_978c1a33.txt` contains 82 title rows across 6 categories plus 4 boolean search/exclusion strings in section 7. Some lines include inline explanatory notes (e.g., `(en dash; some search engines treat it differently from “-”)`, `, written as one word`, `(common at banks)`) and slash-delimited compound titles (`SDE I / SDE 1 / SDE-1`, `Member of Technical Staff I / MTS 1`, `Software Engineer Apprentice / Residency`). Raw text must be preserved verbatim while extracting clean searchable variants.
- `attachment_0a099647.txt` contains 395 lines with 29 duplicates (366 unique entries), 19 unique wildcard patterns (`*.icims.com`, etc. — unusable as direct fetch URLs, kept as ATS classification rules), and 2 suspicious/typo entries (`jobs.bitsotoatoms.com` at line 10 alongside `jobs.bitstoatoms.com` at line 309; `bs.com` at lines 11 and 288).
- No image attachment file of the Sound Transit map was included in `/public/assets/aistudio/`; instead, the authoritative station list is enumerated in `claude_code_job_discovery_master_prompt_v2_transit_scope_a3f2a71b.md` §8.8.A and cross-verified live against Sound Transit GTFS `SC-Fall-2026.6`.
- In this container, `git` requires `-c safe.directory=/app/applet` because directory ownership (`appuser`) differs from the executing UID (`root`).
- `"Member of Technical Staff I"` and `"Associate Member of Technical Staff"` (lines 43–44 of `jobs_name_978c1a33.txt`) contain the word `staff`, which must be masked before applying the `"staff"` seniority exclusion keyword.
