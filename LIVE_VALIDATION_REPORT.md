# LIVE_VALIDATION_REPORT.md

**Executed**: 2026-11-29T20:25Z–20:31Z UTC (`12:25–12:31 PST`, `America/Los_Angeles`)  
**Database**: `data/job_discovery.sqlite` (`SQLite` via Node.js v22.23.5 `node:sqlite`)  
**Rate Policy Enforced**: Per-host concurrency = 1, global concurrency <= 4, >= 250–900 ms minimum per-host spacing + jitter, bounded redirects (<= 5), SSRF private-IP blocklist, ETag / Last-Modified conditional requests, and HTTP 429/403 non-bypass handling.

---

## 1. Live Sound Transit GTFS Sync (`sync-gtfs`)

- **Feed URL**: `https://www.soundtransit.org/GTFS-rail/40_gtfs.zip`
- **Feed Version**: `SC-Fall-2026.6` (archive size `3,154,345` bytes, `HTTP 200`)
- **Result**: `39` operational Link 1 Line & 2 Line stations verified (`status = 'open'`), including `N13` Pinehurst, `E01` Judkins Park, `E07` Mercer Island, `S03` Kent Des Moines, `S05` Star Lake, and `S07` Federal Way Downtown.
- **Database Assertion**: `SELECT COUNT(*), SUM(CASE WHEN status='open' THEN 1 ELSE 0 END) FROM transit_stations` -> `39` / `39`.

---

## 2. Live Source-by-Source Validation Matrix

Across all `382` database source entries (`366` deduplicated entries from `attachment_0a099647.txt` + `16` concrete ATS boards mapped directly to attachment domains):
- `23` validated `valid` (`16` concrete ATS boards + `7` live-reachable HTTP career/feed hosts)
- `19` `pattern_rule_only` (wildcard ATS rules e.g. `*.icims.com`)
- `4` `blocked` (`HTTP 401/403` without bypass)
- `1` `rate_limited` (`HTTP 429` Workday challenge respected)
- `7` `ambiguous` (DNS/timeout/unresolvable endpoints including flagged `bs.com` and `jobs.bitsotoatoms.com`)
- `328` `pending_validation` (remaining unprobed employer career domains left untouched to avoid bulk unrequested crawling; bounded batch validation available on demand via `cli.ts validate-sources` or UI).

### 2.1 Concrete ATS Boards (16 / 16 Live Validated & Crawled)

| Source ID | Company | Family | Entry URL | Run 1 HTTP | Total Postings | Title Matched | Geo In-Scope | Run 2 HTTP (Cache / Rerun) | Evidence Path |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `BOARD-ASHBY-COMMURE` | Commure | `ashby_api` | `https://api.ashbyhq.com/posting-api/job-board/commure?includeCompensation=true` | 200 | 72 | 0 | 0 | 304 (cache hit) | `evidence/BOARD-ASHBY-COMMURE_aede0cd83e.json` |
| `BOARD-ASHBY-DOPPEL` | Doppel | `ashby_api` | `https://api.ashbyhq.com/posting-api/job-board/doppel?includeCompensation=true` | 200 | 22 | 0 | 0 | 304 (cache hit) | `evidence/BOARD-ASHBY-DOPPEL_b976e769de.json` |
| `BOARD-ASHBY-PERPLEXITY` | Perplexity | `ashby_api` | `https://api.ashbyhq.com/posting-api/job-board/perplexity?includeCompensation=true` | 200 | 150 | 0 | 0 | 304 (cache hit) | `evidence/BOARD-ASHBY-PERPLEXITY_f4bcc884c5.json` |
| `BOARD-ASHBY-SNOWFLAKE` | Snowflake | `ashby_api` | `https://api.ashbyhq.com/posting-api/job-board/snowflake?includeCompensation=true` | 200 | 380 | 0 | 0 | 304 (cache hit) | `evidence/BOARD-ASHBY-SNOWFLAKE_f924dedbf6.json` |
| `BOARD-GH-AIRBNB` | Airbnb | `greenhouse_api` | `https://boards-api.greenhouse.io/v1/boards/airbnb/jobs?content=true` | 200 | 200 | 0 | 0 | 304 (cache hit) | `evidence/BOARD-GH-AIRBNB_e9fd53f425.json` |
| `BOARD-GH-AMPERITY` | Amperity | `greenhouse_api` | `https://boards-api.greenhouse.io/v1/boards/amperity/jobs?content=true` | 200 | 16 | 0 | 0 | 304 (cache hit) | `evidence/BOARD-GH-AMPERITY_ac5c24e4cd.json` |
| `BOARD-GH-DATABRICKS` | Databricks | `greenhouse_api` | `https://boards-api.greenhouse.io/v1/boards/databricks/jobs?content=true` | 200 | 889 | 2 | 0 | 304 (cache hit) | `evidence/BOARD-GH-DATABRICKS_82321530e3.json` |
| `BOARD-GH-DOORDASH` | DoorDash | `greenhouse_api` | `https://boards-api.greenhouse.io/v1/boards/doordashusa/jobs?content=true` | 200 | 401 | 1 | 1 | 304 (cache hit) | `evidence/BOARD-GH-DOORDASH_9c6b80f1cf.json` |
| `BOARD-GH-INSTACART` | Instacart | `greenhouse_api` | `https://boards-api.greenhouse.io/v1/boards/instacart/jobs?content=true` | 200 | 97 | 0 | 0 | 304 (cache hit) | `evidence/BOARD-GH-INSTACART_120522f1ea.json` |
| `BOARD-GH-OKTA` | Okta | `greenhouse_api` | `https://boards-api.greenhouse.io/v1/boards/okta/jobs?content=true` | 200 | 360 | 0 | 0 | 304 (cache hit) | `evidence/BOARD-GH-OKTA_1476fbe239.json` |
| `BOARD-GH-ROBLOX` | Roblox | `greenhouse_api` | `https://boards-api.greenhouse.io/v1/boards/roblox/jobs?content=true` | 200 | 257 | 1 | 0 | 304 (cache hit) | `evidence/BOARD-GH-ROBLOX_77a37bcdae.json` |
| `BOARD-GH-RUBRIK` | Rubrik | `greenhouse_api` | `https://boards-api.greenhouse.io/v1/boards/rubrik/jobs?content=true` | 200 | 238 | 0 | 0 | 304 (cache hit) | `evidence/BOARD-GH-RUBRIK_8632e21091.json` |
| `BOARD-GH-SAMSARA` | Samsara | `greenhouse_api` | `https://boards-api.greenhouse.io/v1/boards/samsara/jobs?content=true` | 200 | 310 | 0 | 0 | 304 (cache hit) | `evidence/BOARD-GH-SAMSARA_74a5d1c833.json` |
| `BOARD-GH-STRIPE` | Stripe | `greenhouse_api` | `https://boards-api.greenhouse.io/v1/boards/stripe/jobs?content=true` | 200 | 771 | 8 | 1 | 304 (cache hit) | `evidence/BOARD-GH-STRIPE_5cb421b73a.json` |
| `BOARD-LEVER-PALANTIR` | Palantir | `lever_api` | `https://api.lever.co/v0/postings/palantir?mode=json` | 200 | 305 | 23 | 1 | 200 (idempotent) | `evidence/BOARD-LEVER-PALANTIR_7aeee0c18b.json` |
| `BOARD-LEVER-SPOTIFY` | Spotify | `lever_api` | `https://api.lever.co/v0/postings/spotify?mode=json` | 200 | 98 | 0 | 0 | 200 (idempotent) | `evidence/BOARD-LEVER-SPOTIFY_eabb01131c.json` |

### 2.2 Sampled Attachment Hosts (`SRC-001` through `SRC-019`)

| Source ID | Raw Entry | Family | Classification | HTTP | Final URL | Redirects | Reason |
| :--- | :--- | :--- | :---: | :---: | :--- | :---: | :--- |
| `SRC-001` | `myworkdayjobs.com` | `ats_platform_root_or_api` | `ambiguous` | 0 | `https://myworkdayjobs.com` | 0 | Bare platform root fetch failed (expected without tenant path) |
| `SRC-002` | `boards-api.greenhouse.io` | `ats_platform_root_or_api` | `valid` | 200 | `https://www.greenhouse.com/` | 2 | Redirected to marketing host; skipped during crawl in favor of `BOARD-GH-*` |
| `SRC-003` | `api.ashbyhq.com` | `ats_platform_root_or_api` | `blocked` | 401 | `https://api.ashbyhq.com` | 0 | API root requires board slug path; mapped via `BOARD-ASHBY-*` |
| `SRC-004` | `api.lever.co` | `ats_platform_root_or_api` | `valid` | 200 | `https://www.lever.co/` | 2 | Redirected to marketing host; skipped during crawl in favor of `BOARD-LEVER-*` |
| `SRC-005` | `careers.rocket.com` | `employer_career_host` | `blocked` | 403 | `https://careers.rocket.com` | 0 | Access blocked (HTTP 403); not bypassed |
| `SRC-006` | `careers.leidos.com` | `employer_career_host` | `blocked` | 403 | `https://careers.leidos.com` | 0 | Access blocked (HTTP 403); not bypassed |
| `SRC-007` | `identity.digital` | `employer_career_host` | `valid` | 200 | `https://identity.digital` | 0 | Semantic career content verified (0 JSON-LD postings on root) |
| `SRC-008` | `www.identity.digital` | `employer_career_host` | `valid` | 200 | `https://www.identity.digital` | 0 | Semantic career content verified (0 JSON-LD postings on root) |
| `SRC-009` | `donuts.hrmdirect.com` | `ats_tenant` | `valid` | 200 | `https://apply.clearcompany.com/donuts?noheader=False` | 2 | ClearCompany redirect chain followed cleanly (0 JSON-LD postings) |
| `SRC-010` | `jobs.bitsotoatoms.com` | `ambiguous_or_suspect_typo` | `ambiguous` | 0 | `https://jobs.bitsotoatoms.com` | 0 | Flagged attachment typo failed DNS/TLS fetch |
| `SRC-011` | `bs.com` | `ambiguous_or_suspect_typo` | `ambiguous` | 0 | `https://bs.com` | 0 | Flagged short domain failed fetch |
| `SRC-012` | `jacobs.taleo.net` | `taleo_tenant` | `ambiguous` | 0 | `https://jacobs.taleo.net` | 0 | Bare Taleo tenant root failed transport |
| `SRC-013` | `www.ust.com` | `employer_career_host` | `blocked` | 403 | `https://www.ust.com` | 0 | Access blocked (HTTP 403); not bypassed |
| `SRC-014` | `careers.ust.com` | `employer_career_host` | `ambiguous` | 0 | `https://careers.ust.com` | 0 | Unresolvable/blocked subdomain |
| `SRC-015` | `www.healthproof.com` | `employer_career_host` | `ambiguous` | 0 | `https://www.healthproof.com` | 0 | Request aborted on 7s bounded timeout |
| `SRC-016` | `healthproof.com` | `employer_career_host` | `ambiguous` | 0 | `https://healthproof.com` | 0 | Request aborted on 7s bounded timeout |
| `SRC-017` | `worldscape.ai` | `employer_career_host` | `valid` | 200 | `https://worldscape.ai` | 0 | Semantic content verified (0 JSON-LD postings on root) |
| `SRC-018` | `raw.githubusercontent.com` | `aggregator_or_feed` | `valid` | 304 | `https://github.com/` | 1 | Redirected to GitHub root |
| `SRC-019` | `zillow.wd5.myworkdayjobs.com` | `workday_tenant` | `rate_limited` | 429 | `https://zillow.wd5.myworkdayjobs.com` | 0 | HTTP 429 Too Many Requests (`24,218` bytes challenge page); circuit-broken cleanly |

---

## 3. Sequential Live Discovery Runs & Idempotency Proof

- **Run 1 (`run_2026-11-29T20-30-15-496Z_dbe1714a`)**:
  - Attempted `19` sources -> `19` succeeded, `0` failed, `0` rate-limited, `0` quarantined.
  - Evaluated `4,722` live postings across Greenhouse/Lever/Ashby (`35` title-matched, `3` in-scope Seattle Link Tier 1 postings).
  - Inserted `3` new jobs (`jobsNew = 3`, `jobsUpdated = 0`), emitted `3` `local_digest` notifications, and wrote `902` `TITLE_LOCATION_COVERAGE_MATRIX` rows (`82` titles × `11` corridor municipalities).
- **Run 2 (`run_2026-11-29T20-30-25-642Z_9a40e91d`, immediate rerun)**:
  - Attempted `19` sources -> `19` succeeded (`14` returned `304 Not Modified` ETag/Last-Modified hits; `5` returned `200 OK`), `0` failed.
  - `jobsNew = 0`, `jobsUpdated = 1` (`BOARD-LEVER-PALANTIR`), `notificationsEmitted = 0` -> **0 duplicate jobs and 0 duplicate notifications**.

### Live Discovered In-Scope Postings

| ID | Source | Company | Title (Raw) | Geo Tier & Station | Miles | Salary Raw | Published (UTC) |
| :---: | :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| 6 | `BOARD-GH-DOORDASH` | DoorDash | `Software Engineer I, Entry-Level (Graduation Date: Fall 2026-Summer 2027) - US` | `tier_1` · Symphony (`C05`) | 0.21 | `$107,400—$158,000` | `2026-09-04T10:21:45.000Z` |
| 7 | `BOARD-GH-STRIPE` | Stripe | `Software Engineer, New Grad` | `tier_1` · Symphony (`C05`) | 0.21 | `null` (`not_published`) | `2026-08-31T22:22:27.000Z` |
| 8 | `BOARD-LEVER-PALANTIR` | Palantir | `Software Engineer, New Grad - Production Infrastructure` | `tier_1` · Symphony (`C05`) | 0.21 | `null` (`not_published`) | `2025-06-26T19:54:49.498Z` |
