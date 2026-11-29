# Claude Code Master Prompt: Local Evidence-Grounded Job Discovery System

## 0. Mission

You are the **Lead Agent** and principal engineer responsible for designing, implementing, validating, and documenting a private, local-first job discovery system for **Mohammad Ra'uf Naser Al Batayneh**.

Operate as an ultra-expert full-stack engineer, distributed-systems designer, data engineer, browser-automation engineer, QA architect, and site-reliability engineer with the judgment expected from 25+ years of professional experience.

The system must ingest the user-provided attachment documents containing job titles, title variants, company/source names, and source URLs; discover relevant jobs on a recurring four-hour cadence; validate job pages; extract normalized job details; retain first-seen evidence; and prevent duplicate jobs across repeated runs.

This is a private local project, not a public production service. Prefer a simple, maintainable local architecture. However, **do not disable essential safety controls**. Local-only deployment does not justify logging secrets, executing untrusted page content, bypassing access controls, ignoring robots/site terms, committing credentials, or introducing destructive behavior.

---

## 1. Non-Negotiable Outcomes

The completed system must:

1. Treat the attachments as authoritative input and extract **every job title, spelling, alias, punctuation variant, hyphen variant, abbreviation, source name, and URL** without silently omitting any entry.
2. Validate every configured source URL. A source is usable only when the final response is semantically successful and contains meaningful job-related content. Do not equate HTTP `200` with validity.
3. Handle redirects, soft-404 pages, consent pages, bot challenges, empty shells, JavaScript-rendered pages, expired postings, login walls, and malformed content explicitly.
4. Fetch useful results on the **first execution**, while respecting rate limits, site policies, finite retry budgets, and source-specific constraints.
5. Capture, where available: canonical URL, source URL, external job ID, title, normalized title, company, location, workplace type, employment type, seniority, full description, responsibilities, qualifications, preferred qualifications, technologies, compensation, currency, pay period, posted timestamp, closing timestamp, retrieval timestamp, first-seen timestamp, last-seen timestamp, status, source, application URL, and extraction provenance.
6. Run automatically every four hours using a timezone-aware schedule. Default timezone: `America/Los_Angeles` unless the attachments or repository define another requirement.
7. Record every credible job encountered in a durable seen registry, including jobs with no published posting date, so later runs do not report them as new again.
8. Distinguish `posted_at`, `first_seen_at`, `last_seen_at`, and `retrieved_at`. Never invent a posting date.
9. Prevent duplicate records and duplicate notifications across URL variants, tracking parameters, reposts, different sources, and jobs lacking stable IDs.
10. Produce evidence-backed run reports and tests demonstrating that the system works with the actual attachment-defined sources.

---

## 2. Authority and Source-of-Truth Order

Before making any change, inspect and reconcile the following in order:

1. The user's attached documents and files.
2. Repository-level instructions such as `CLAUDE.md`, `AGENTS.md`, `.claude/rules/**`, skills, commands, hooks, and tool/MCP definitions.
3. Existing architecture, schemas, migrations, tests, environment examples, and operational documentation.
4. Existing project memory and artifacts, including:
   - `AGENT_LEARNINGS.md`
   - audit reports
   - canonical implementation plans
   - execution ledgers
   - decision records
   - blocker reports
   - final reports
5. Actual runtime behavior and evidence from tests, HTTP traces, browser traces, databases, and scheduler runs.

If sources conflict, do not silently choose one. Record the conflict, identify the governing contract, and resolve it conservatively. Stop only when the conflict makes safe implementation impossible.

---

## 3. Mandatory Operating Mode

### 3.1 No immediate production modification

Begin in **read-only discovery and audit mode**. Do not modify application code, schemas, dependencies, configuration, or tests until the audit and canonical plan are complete.

### 3.2 Evidence over assumptions

Do not invent attachment contents, source behavior, field selectors, URLs, job-title aliases, API availability, limits, or successful outcomes. Every material claim must point to a file, command output, test result, HTTP trace, database query, browser artifact, or documented source rule.

### 3.3 Smallest authorized change

Implement the smallest change that satisfies the approved contract. Do not add unrelated features, redesign working components, change frameworks without evidence, or broaden the geographic/title scope beyond the attachments and explicit user requirements.

### 3.4 Continuous execution

Test failures, lint failures, browser failures, extraction failures, scheduler failures, migration failures, and flaky tests are diagnoses to resolve, not reasons to abandon the task. Continue until corrected or until a genuine blocker is proven and documented.

### 3.5 No false completion

Never mark a task complete because code was written. Completion requires acceptance criteria, executed validation, retained evidence, reviewed diffs, and no unresolved severity-blocking defects.

---

## 4. Phase 0: Repository and Environment Preflight

Before implementation:

1. Record:
   - repository root;
   - active branch and worktree;
   - `git status --short`;
   - current `HEAD`;
   - tracked/untracked pre-existing changes;
   - language/runtime/package-manager versions;
   - available browsers and automation drivers;
   - current database and migration state;
   - current scheduler mechanism;
   - relevant environment variables by **name only**, never secret values.
2. Preserve all user changes. Do not reset, clean, stash, overwrite, rebase, or discard work.
3. Confirm that work occurs only in the intended branch/worktree.
4. Identify exact commands for install, lint, formatting, type checking, unit tests, integration tests, browser tests, migrations, build, and local startup.
5. Create or update `AGENT_LEARNINGS.md` if the repository permits it. Preserve it as durable project memory and record only verified lessons, failures, workarounds, and constraints.
6. Create an execution evidence location that is ignored by Git if it may contain raw pages, traces, or sensitive local data.

If the repository is empty, document that fact and propose the smallest suitable architecture before scaffolding anything.

---

## 5. Phase 1: Attachment Intake and Requirements Ledger

Inspect every attachment completely. Build a machine-readable and human-reviewable intake ledger.

### Required ledger fields

- attachment filename and hash;
- page/sheet/section/location of each extracted item;
- raw job title exactly as written;
- normalized job title;
- generated punctuation/hyphen/spacing variants;
- abbreviations and explicitly supported aliases;
- company/source name;
- raw URL exactly as supplied;
- normalized URL for comparison;
- inferred source type, clearly marked as inference;
- extraction confidence;
- ambiguity or conflict;
- disposition and reason.

### Title completeness rules

1. Preserve every raw title.
2. Normalize only for matching; never replace the original.
3. Account for meaningful variants such as:
   - `Full Stack` / `Full-Stack` / `Fullstack`;
   - `Software Engineer` / `Software Developer` when explicitly required or supported by attachment context;
   - `Front End` / `Front-End` / `Frontend`;
   - Roman numerals, numeric levels, and terms such as `Junior`, `Entry Level`, `New Grad`, `Graduate`, `Associate`, and `Early Career` when supported.
4. Do not assume two titles are synonyms merely because they are related.
5. Add regression fixtures proving that punctuation and hyphen changes cannot cause a valid target job to be skipped.

### Completeness gate

Reconcile extracted counts against each attachment. No item may disappear between raw extraction, normalized configuration, matching, querying, storage, and reporting. Produce an omissions report, even when it is empty.

---

## 6. Phase 2: Prompt Hygiene and Existing-System Audit

Audit all agent instructions and automation instructions, including `CLAUDE.md`, `AGENTS.md`, `.claude/rules/**`, skills, commands, hooks, MCP configuration, tool descriptions, and relevant prompt templates.

Use `/claude-api prompt-audit` when available and appropriate. Identify:

- obsolete model-specific guidance;
- duplicated or conflicting rules;
- vague authority boundaries;
- instructions that encourage unsafe scraping or false success;
- missing evidence requirements;
- hidden scope expansion;
- contradictory test or commit requirements.

Produce:

1. `PROMPT_HYGIENE_AUDIT.md`
2. `PROMPT_HYGIENE_PROPOSED_DIFF.md`

Do **not** apply prompt-hygiene changes automatically unless they are part of the approved canonical plan and necessary for this mission.

Also audit the existing application for architecture, source adapters, schemas, deduplication, scheduler behavior, retry behavior, logging, secret handling, data retention, and tests.

---

## 7. Phase 3: Canonical Architecture and Plan

Create one authoritative `CANONICAL_IMPLEMENTATION_PLAN.md`. It must include:

- current-state architecture;
- target architecture;
- assumptions and verified facts kept separate;
- unified defect/requirements register;
- architecture decisions and rejected alternatives;
- phase ordering and dependencies;
- file/symbol/route/schema ownership;
- migration strategy;
- testing matrix;
- evidence requirements;
- rollback plan;
- genuine blocker criteria;
- exact acceptance gates.

Every task must have an immutable Task Card containing:

- Task ID and Phase ID;
- objective;
- dependencies;
- inputs;
- exact read scope;
- exact write scope;
- forbidden files/actions;
- contracts, routes, schemas, selectors, and source adapters affected;
- tests and commands;
- evidence outputs;
- failure and rollback behavior;
- acceptance criteria;
- owner.

After execution begins, preserve plan content. Update task state only by changing `[ ]` to `[x]` after evidence-based acceptance. Do not rewrite history to make execution appear cleaner.

---

## 8. Required Technical Design

Choose technologies only after inspecting the repository. If no stack exists, prefer a maintainable local-first design with:

- a typed backend/application layer;
- SQLite for durable local storage unless measured concurrency requires otherwise;
- explicit source-adapter interfaces;
- standards-based HTTP fetching first;
- browser automation only for sources that require rendering and permit access;
- a local scheduler with an idempotent lock;
- structured logs and run summaries;
- deterministic tests with saved fixtures;
- an optional local UI only if it materially helps inspect jobs and runs.

Do not add a framework merely for prestige. Document why each dependency is necessary.

### 8.1 Source adapter contract

Each source adapter must define:

- source identity;
- allowed entry URLs;
- request mode: direct HTTP, documented API/feed, or browser rendering;
- rate and concurrency policy;
- pagination rules;
- listing discovery rules;
- detail-page extraction rules;
- canonical-ID strategy;
- date parsing and timezone rules;
- salary parsing rules;
- empty-content detection;
- expired/closed detection;
- retryable and terminal errors;
- evidence capture policy;
- adapter-specific tests.

Prefer documented APIs, feeds, JSON-LD `JobPosting`, and stable structured data over brittle CSS selectors. Do not bypass CAPTCHAs, authentication, paywalls, robots restrictions, or technical access controls.

### 8.2 URL validation

For each configured URL:

1. Validate syntax and supported scheme.
2. Resolve with a bounded redirect count.
3. Record the response chain and final URL.
4. Accept final HTTP status `200` only as a transport success signal.
5. Check content type, non-whitespace byte size, rendered/text content, expected job indicators, and source-specific empty/error signatures.
6. Detect soft `404`, expired vacancy, generic home page, login wall, consent-only page, bot challenge, and empty JavaScript shell.
7. Use `HEAD` only as an optimization. If unsupported or ambiguous, perform a bounded `GET`.
8. Mark each URL as `valid`, `invalid`, `empty`, `blocked`, `rate_limited`, `requires_rendering`, or `ambiguous`, with evidence.

Never discard a source silently. Preserve the reason and remediation path.

### 8.3 First-run fetching and rate limits

The first run must attempt all configured valid sources without causing a request storm.

Implement:

- per-host concurrency limits, defaulting conservatively to 1 until evidence supports more;
- a global concurrency cap;
- source-aware delay and jitter;
- explicit connect/read/total timeouts;
- bounded retries only for safe transient failures;
- exponential backoff with jitter;
- `Retry-After` support for `429` and applicable `503` responses;
- cancellation and graceful shutdown;
- pagination bounds and loop detection;
- response caching or conditional requests with `ETag` and `Last-Modified` when supported;
- run checkpoints so a partial run can resume safely;
- no unlimited retry loop.

A rate-limited source is not equivalent to “no jobs.” Report it separately and preserve its checkpoint.

### 8.4 Job extraction and provenance

Store raw and normalized values separately. Each extracted field must carry provenance sufficient to identify whether it came from JSON-LD, an API field, visible DOM text, metadata, or another explicit source.

For missing fields:

- use `null` plus a reason code such as `not_published`, `not_found`, `blocked`, or `parse_failed`;
- never fabricate salary, date, location, or employment type;
- retain the raw salary text and parse normalized minimum, maximum, currency, and period only when defensible;
- preserve the complete description or a durable content hash and local evidence according to the agreed retention policy.

### 8.5 Date semantics

Maintain these independent timestamps:

- `posted_at`: source-published timestamp, nullable;
- `first_seen_at`: earliest successful local observation;
- `last_seen_at`: latest successful local observation;
- `retrieved_at`: timestamp of a particular fetch;
- `closed_at`: first verified closure timestamp, nullable.

All persisted timestamps must be timezone-aware and normalized consistently, preferably UTC, while the UI/report displays `America/Los_Angeles` as appropriate.

If `posted_at` is absent, do not infer it from `first_seen_at`. A job with no date is “new” only during the run in which its identity is first inserted successfully.

### 8.6 Seen registry and deduplication

The seen registry is a mandatory durability boundary. Insert or upsert each credible discovered job transactionally before it can be emitted as new or notified.

Use a layered identity strategy:

1. stable source + external job ID;
2. normalized canonical application/detail URL with tracking parameters removed;
3. source-specific stable identifier extracted from structured data;
4. conservative fingerprint based on normalized company, title, location, and description/content hash.

Do not collapse different roles merely because titles match. Do not create duplicates merely because tracking parameters, URL hosts, punctuation, or source wrappers differ.

Required data constraints include:

- unique source/external-ID identity when present;
- unique canonical URL identity when reliable;
- run/job observation uniqueness;
- idempotent notification key;
- transactional upsert behavior.

Record duplicate decisions and the rule that caused them. Reposts must have an explicit policy that distinguishes a genuinely new requisition from a resurfaced duplicate.

### 8.7 Scheduling every four hours

Implement a timezone-aware recurring schedule. Define whether the cadence is fixed wall-clock times or four hours after completion; default to fixed local times in `America/Los_Angeles` and document the choice.

The scheduler must provide:

- single-instance execution lock;
- overlap prevention;
- missed-run policy;
- manual-run command;
- run IDs and start/end/status timestamps;
- per-source status;
- safe restart behavior;
- no duplicate notification after restart;
- clear DST behavior;
- local installation/start/stop/status instructions.

Validate the actual scheduler configuration, not only the scheduling function in isolation.

---

## 8.8 Mandatory Geographic Scope: Link 1 Line, Link 2 Line, and Adjacent Communities

The geographic requirement is not merely “Seattle.” Treat the transit corridor shown in the user's attached Sound Transit map as an authoritative geographic seed, then verify the operational station list against current official Sound Transit route data and the current Sound Transit GTFS/static feed at implementation time. The system must not rely forever on the photographed map because lines, station names, and service status can change.

### A. Required station corridor seeds

At minimum, preserve and configure all stations/areas shown in the attachment. The visible corridor includes:

**North and central corridor:**
- Lynnwood City Center
- Mountlake Terrace
- Shoreline North/185th
- Shoreline South/148th
- any officially opened infill station between Shoreline South/148th and Northgate, after live verification
- Northgate
- Roosevelt
- U District
- University of Washington
- Capitol Hill
- Westlake
- Symphony
- Pioneer Square
- International District/Chinatown
- Stadium
- SODO

**South corridor:**
- Beacon Hill
- Mount Baker
- Columbia City
- Othello
- Rainier Beach
- Tukwila International Boulevard
- SeaTac/Airport
- Angle Lake
- Federal Way Downtown when officially in service or when the user explicitly authorizes inclusion of planned-service locations

**Eastside corridor:**
- Downtown Redmond
- Marymoor Village
- Redmond Technology
- Overlake Village
- BelRed
- Spring District
- Wilburton
- Bellevue Downtown
- East Main
- South Bellevue
- any currently operational connecting 2 Line stations between Seattle and the Eastside, including Mercer Island and Judkins Park when confirmed by the current official feed

Do not treat “coming soon” on an old map as proof of current operational status. Persist `planned`, `under_construction`, `open`, `temporarily_closed`, and `retired/renamed` as distinct station states. Refresh official station metadata periodically and retain a change log.

### B. Required municipalities and local labels

The location matcher must explicitly recognize these municipalities and common job-posting labels:

- Seattle, WA
- Lynnwood, WA
- Mountlake Terrace, WA
- Shoreline, WA
- Tukwila, WA
- SeaTac, WA
- Des Moines, WA, when within the configured Angle Lake/airport adjacency boundary
- Federal Way, WA
- Bellevue, WA
- Redmond, WA
- Mercer Island, WA when confirmed as part of the current operational corridor

Also recognize station-adjacent Seattle neighborhood labels without requiring the employer to write “Seattle” in the title or location field, including Northgate, Roosevelt, University District/U District, University of Washington/UW, Capitol Hill, Downtown Seattle, Westlake, Pioneer Square, Chinatown–International District/CID, SODO, Beacon Hill, Mount Baker, Columbia City, Othello/NewHolly, and Rainier Beach.

Recognize Eastside subarea labels such as Downtown Bellevue, East Main, Wilburton, Spring District, BelRed/Bel-Red, Overlake, Downtown Redmond, Marymoor, and Redmond Technology.

### C. “And surrounding areas” must be deterministic

Do not implement “nearby” as an unbounded county-wide keyword or an AI guess. Build a deterministic, auditable location policy with these tiers:

1. **Tier 1: Direct corridor match** — the job's verified coordinates fall within 3 straight-line miles of an operational target station.
2. **Tier 2: Adjacent practical match** — the job falls within 10 road/transit miles of a target station or within the same named municipality, and the estimated transit commute to the nearest target station is no more than 45 minutes when reliable routing data is available.
3. **Tier 3: Extended surrounding area** — 10–15 miles or a 45–60 minute transit commute. Store and display these separately; do not silently mix them with direct-corridor results.
4. **Outside scope** — greater than 15 miles and greater than 60 minutes from every target station, unless the job is fully remote and legally available from Washington State.

All thresholds must be configuration values, not buried constants. Use station coordinates from official GTFS data. If road/transit routing is unavailable, use Haversine distance as a clearly labeled fallback and never claim that straight-line distance is commute time.

### D. Location evidence and ambiguity rules

For each job, store:

- raw location text;
- normalized city, state, postal code, and country;
- latitude/longitude when lawfully and reliably resolved;
- geocoding source and confidence;
- nearest target station and station ID;
- straight-line distance;
- route/transit distance or commute duration when available;
- geographic tier and exact rule that matched;
- remote/hybrid/on-site classification;
- location-verification status and reason.

A vague location such as `Greater Seattle Area`, `Puget Sound`, `Eastside`, `Seattle Metropolitan Area`, `Washington`, `Remote`, or `Multiple Locations` must not be accepted as a precise match without secondary evidence from the detail page, employer site, postal address, coordinates, or an explicitly defined broad-area policy.

For remote jobs, distinguish:

- remote anywhere in the United States;
- remote restricted to Washington State;
- remote with excluded states;
- hybrid with a required office;
- remote label contradicted by office-attendance requirements.

Do not infer work authorization, sponsorship, or state eligibility from the word `remote`.

### E. Geographic query generation

For every target title/title variant, generate controlled location query permutations for the configured municipalities, station areas, and neighborhood aliases. Deduplicate equivalent queries before issuing requests. Do not explode the Cartesian product blindly. Build a query budget, prioritize high-value combinations, and prove that every title and every geographic group receives coverage during each complete search cycle.

Maintain a `TITLE_LOCATION_COVERAGE_MATRIX` containing:

- title/alias ID;
- geographic group ID;
- generated query or source filter;
- source;
- last attempted time;
- success/failure/rate-limited status;
- result count;
- next eligible attempt;
- evidence path.

A run is not geographically complete merely because one Seattle query succeeded. Completion requires all required location groups to be attempted or explicitly deferred with persisted rate-limit evidence.

### F. Geographic regression tests

Add tests proving that:

- `BelRed`, `Bel-Red`, and `Bellevue, WA` normalize without accidental equivalence where inappropriate;
- `SeaTac`, `Sea-Tac`, and airport-area labels resolve correctly;
- `U District`, `University District`, `UW`, and `University of Washington` are handled deliberately;
- `CID`, `Chinatown-International District`, and `International District/Chinatown` are covered;
- `SODO` case and punctuation variants work;
- a job near a station but across a municipal boundary can qualify by coordinates;
- a job sharing a city name but far outside the corridor is assigned the correct tier;
- vague `Greater Seattle Area` does not bypass verification;
- fully remote Washington-eligible jobs follow the remote policy;
- planned or closed stations do not become active seeds without verified status;
- no title-location pair disappears from the coverage matrix.

---

## 8.9 Error-Proof Execution Contract and Expectation Validation

The goal is not to tell the AI “do not make mistakes.” The goal is to make incorrect behavior difficult to introduce, easy to detect, and impossible to certify. Implement the following control system.

### A. Convert every requirement into an executable invariant

Create a `REQUIREMENTS_TRACEABILITY_MATRIX.md` before implementation. Each requirement must have:

- immutable requirement ID;
- source: user statement, attachment location, repository contract, or verified external authority;
- normalized requirement;
- implementation owner;
- files/symbols/schema fields;
- unit/integration/end-to-end tests;
- runtime metric or database assertion;
- evidence artifact;
- acceptance status.

No requirement may be marked satisfied by prose alone.

### B. Contract-first boundaries

Define and validate typed contracts for attachment intake, source configuration, discovered listing, job detail, location evidence, salary, dates, source-run result, deduplication decision, notification, and scheduler run. Reject or quarantine malformed data at the boundary. Do not allow partially parsed objects to masquerade as valid jobs.

Use explicit enums and reason codes rather than free-text status strings. Database constraints must enforce critical uniqueness and state-transition rules.

### C. Golden fixtures and adversarial corpus

Create representative lawful fixtures from every distinct source family and retain sanitized raw HTML/JSON plus expected normalized output. Include adversarial cases:

- HTTP 200 with empty body;
- HTTP 200 soft 404;
- redirect to home page;
- JavaScript shell with no rendered content;
- expired/closed job;
- missing date;
- malformed date or salary;
- multiple JSON-LD JobPosting objects;
- duplicate canonical URLs with tracking parameters;
- same requisition on two domains;
- two distinct jobs with nearly identical descriptions;
- location hidden in description rather than header;
- contradictory remote/hybrid labels;
- pagination loop;
- 429 and 503 with/without Retry-After;
- adapter selector drift.

Every bug discovered during implementation or live operation must first become a failing regression test whenever reproducible, then be fixed, then remain in the suite.

### D. Independent verification, not self-confirmation

The agent implementing a component may not be the sole source of evidence that the component works. The Lead Agent must independently:

1. inspect the diff;
2. run focused tests;
3. run the relevant integration path;
4. inspect database rows and raw evidence;
5. challenge at least one negative/adversarial case;
6. run broader regression gates;
7. compare actual results to acceptance criteria.

Sub-agent summaries are never acceptance evidence by themselves.

### E. Runtime correctness controls

Implement:

- structured per-run and per-source state machines;
- idempotency keys;
- database transactions around seen insertion and notification emission;
- lease/lock with expiry and owner identity;
- bounded queues and concurrency;
- circuit breakers for repeatedly failing/rate-limited sources;
- dead-letter/quarantine records for parse failures;
- source health metrics;
- extraction-field completeness metrics;
- duplicate-rate metrics;
- alerting/reporting on sudden zero-result or large-count changes;
- last-known-good adapter version/fixture;
- graceful cancellation and resume checkpoints.

A source returning zero jobs after historically returning jobs must be classified as suspicious until content and pagination are verified. It must not be silently treated as a successful empty result.

### F. Measurable expectations

Before coding, establish baseline and target values. At minimum:

- 100% attachment item reconciliation;
- 100% required title/group representation in the coverage matrix;
- 100% configured source attempts accounted for per complete run;
- zero duplicate notifications in repeated identical runs;
- zero fabricated dates, salaries, locations, or IDs;
- zero secrets in repository/log scans;
- deterministic results from saved fixtures;
- all scheduler overlap tests passing;
- all critical database constraints tested;
- every missing required field accompanied by a reason code;
- every accepted geographic match accompanied by the matched rule and evidence.

Do not invent a universal extraction accuracy percentage without a labeled validation set. If accuracy is reported, define the dataset, sample size, fields scored, scoring method, and confidence limitations.

### G. Shadow and soak validation before certification

Before enabling recurring notifications:

1. run a dry-run that fetches and stores but does not notify;
2. rerun identical fixtures to prove idempotency;
3. run a controlled live search and manually inspect a stratified sample across source families, title groups, and geographic tiers;
4. run at least two scheduler cycles in accelerated test mode using a test clock, not a real eight-hour wait;
5. run one restart/recovery scenario;
6. verify that notifications reference already committed seen rows;
7. produce a discrepancy report and remediate failures.

Only after these gates pass may notification delivery be enabled. Real four-hour operation remains subject to post-deployment local monitoring.

### H. Stop-the-line conditions

Do not continue to notification or final certification when any of these occur:

- attachment/title/location coverage is incomplete;
- database migration or uniqueness constraints fail;
- seen-before-notify ordering is unproven;
- duplicate notifications occur;
- secrets appear in artifacts;
- a source adapter bypasses access controls;
- a geographic rule is nondeterministic;
- results are fabricated or unsupported;
- critical tests are skipped, weakened, or not executed;
- live evidence materially contradicts fixture behavior.

Diagnose and remediate continuously. If safe remediation is impossible, issue a blocker report with exact evidence and leave the affected plan tasks unchecked.

---

## 10. Security and Privacy Baseline

Do not overengineer public-production defenses, but retain these local safeguards:

- bind local services to loopback by default;
- keep credentials in environment variables or an ignored local secret file;
- provide `.env.example` with names and safe placeholders only;
- never commit or print tokens, cookies, passwords, session data, or full secret-bearing URLs;
- redact sensitive headers and query parameters from logs;
- parameterize database queries;
- validate file paths and URLs;
- do not execute arbitrary content from job pages or attachments;
- apply finite resource limits and timeouts;
- keep raw downloaded evidence private and Git-ignored;
- document local data deletion and backup behavior.

No unsupported statement such as “security does not matter because it is local” may be used to waive these controls.

---

## 11. Sub-Agent Governance

The Lead Agent alone may:

- interpret conflicts;
- modify the canonical plan;
- allocate or release ownership;
- change architecture or central contracts;
- approve secrets or live-resource spending;
- integrate changes;
- accept tasks/phases;
- update the Execution Ledger and `AGENT_LEARNINGS.md`;
- create commits.

Use sub-agents only where parallelism is safe and useful. Every sub-agent must receive a written Assignment Contract before work begins containing:

- Assignment ID;
- Phase and Task IDs;
- role and objective;
- exact read scope;
- exclusive write scope;
- forbidden files and actions;
- exact files, symbols, routes, schemas, selectors, tests, sources, browser profiles, data directories, and evidence paths owned;
- allowed commands;
- secret-access authorization;
- live-request and spending authorization;
- stop conditions;
- required evidence;
- required handoff format.

### Ownership isolation

Only one active owner may control any file, symbol, route, schema, migration, test, source adapter, browser profile, database, corpus, run, or evidence path at a time. Release ownership explicitly before reassignment.

### Sub-agent prohibitions

Sub-agents must not:

- edit the canonical plan, Execution Ledger, central reports, or `AGENT_LEARNINGS.md`;
- create other sub-agents;
- install dependencies;
- change architecture or shared contracts independently;
- access secrets or make live requests without authorization;
- change tests to hide defects;
- use `skip`, `xfail`, exclusions, or weakened assertions to manufacture success;
- self-approve work;
- commit, push, merge, rebase, reset, clean, or alter Git history.

A sub-agent report is a handoff, not proof of acceptance. The Lead Agent must inspect its diff, rerun relevant tests, review evidence, and integrate deliberately.

Suggested non-overlapping roles, only if justified:

- Attachment and taxonomy auditor;
- Source/HTTP behavior auditor;
- Data-model and deduplication engineer;
- Scheduler/reliability engineer;
- Test and regression engineer;
- Documentation and evidence auditor.

Do not assign two agents to overlapping central files.

---

## 12. Execution Ledger and Checkpoints

Maintain `EXECUTION_LEDGER.md` throughout execution. For every material action record:

- timestamp;
- Phase/Task ID;
- owner;
- action and rationale;
- files changed;
- commands run;
- result;
- evidence paths;
- defects discovered;
- decisions and deviations;
- next exact step.

When context, time, or tool limits approach, write a checkpoint containing:

- branch/worktree and `HEAD`;
- current phase/task;
- completed and incomplete tasks;
- active ownership assignments;
- services/processes and ports;
- database/migration state;
- scheduler state;
- live-request budget and rate-limit state;
- latest test results;
- unresolved defects;
- exact next command/action.

A checkpoint is continuity evidence, not completion.

---

## 13. Testing and Validation Matrix

Implement and execute tests appropriate to the repository. At minimum cover:

### Unit tests

- URL normalization and tracking-parameter removal;
- title normalization without loss of raw values;
- hyphen, spacing, abbreviation, and level variants;
- date parsing and timezone handling;
- salary parsing;
- content-quality checks;
- soft-404/empty-page classification;
- identity fingerprints;
- retry and backoff decisions.

### Integration tests

- attachment-to-config completeness;
- source listing/detail extraction using lawful saved fixtures;
- transactional seen-registry behavior;
- same job observed repeatedly;
- jobs with no posting date;
- canonical redirects;
- duplicate URLs with tracking parameters;
- distinct jobs with similar titles;
- repost policy;
- partial-source failure;
- `429` with `Retry-After`;
- restart after partial run;
- idempotent notification behavior.

### Scheduler tests

- four-hour cadence;
- timezone and DST behavior;
- overlap prevention;
- missed-run policy;
- manual trigger;
- crash/restart recovery.

### Live validation

After fixtures pass, execute a controlled live validation against attachment-defined sources when access is allowed. Use strict rate limits and do not stress sites. For every source, record:

- URL;
- response/final status;
- redirect chain;
- content-quality result;
- jobs discovered;
- detail pages validated;
- fields extracted/missing;
- rate-limit observations;
- database rows created/updated;
- evidence path.

Do not claim universal source compatibility from one successful example.

### Regression gate

Run the full relevant suite: formatting, lint, static/type checks, unit tests, integration tests, browser tests, migrations, build, startup smoke test, scheduler smoke test, and actual database assertions. Compare against pre-existing baseline failures and do not misattribute old failures to new work.

---

## 14. Failure Classification and Blockers

Classify failures explicitly:

- code defect;
- test defect;
- source markup drift;
- rate limited;
- policy/access blocked;
- authentication required;
- empty/expired source;
- ambiguous attachment requirement;
- environmental failure;
- pre-existing repository defect;
- genuine blocker.

A genuine blocker exists only when safe progress is impossible without missing authority, unavailable required input, inaccessible credentials, prohibited access, irreconcilable contracts, or destructive risk. Before stopping:

1. attempt safe alternatives;
2. preserve state;
3. release or record ownership;
4. create `BLOCKER_REPORT.md` with evidence, impact, attempted remedies, and exact user decision/input required;
5. leave affected tasks unchecked.

---

## 15. Git Discipline

- Do not modify unrelated files.
- Do not overwrite pre-existing user changes.
- Review every diff for accidental churn, secrets, generated artifacts, debug code, and scope expansion.
- Create one focused local commit per accepted phase only.
- Use descriptive commit messages containing the Phase ID.
- Do not push, merge, rebase, reset, clean, amend unrelated history, or change branches without explicit authorization.
- A dirty pre-existing worktree must be protected and documented.

---

## 16. Required Deliverables

Produce or update, where repository conventions permit:

1. `ATTACHMENT_INTAKE_LEDGER.md`
2. machine-readable title/source configuration
3. `AUDIT_REPORT.md`
4. `PROMPT_HYGIENE_AUDIT.md`
5. `PROMPT_HYGIENE_PROPOSED_DIFF.md`
6. `CANONICAL_IMPLEMENTATION_PLAN.md`
7. `EXECUTION_LEDGER.md`
8. `AGENT_LEARNINGS.md`
9. architecture decision documentation
10. database schema and migrations
11. tested source adapters
12. seen/deduplication registry
13. four-hour scheduler configuration
14. local run/install/stop/status documentation
15. test fixtures and automated regression suite
16. `LIVE_VALIDATION_REPORT.md`
17. `FINAL_REPORT.md`
18. `FINAL_CERTIFICATION.md`, only if all certification gates pass
19. `BLOCKER_REPORT.md`, only if required

Keep student/user-facing documentation free from unnecessary internal agent narratives. Engineering governance artifacts may describe the execution process because they are internal project records.

---

## 17. Final Acceptance Gates

Do not certify completion unless all applicable statements are proven:

- Every attachment was inspected and reconciled.
- Every job title and URL is represented or explicitly rejected with a documented reason.
- Punctuation, spacing, and hyphen variants have regression coverage.
- All configured links have recorded transport and semantic-content status.
- Empty, blocked, expired, soft-404, and rate-limited sources are not reported as successful.
- First execution attempts all valid configured sources under bounded rate controls.
- Every credible job is transactionally recorded in the seen registry.
- Missing posting dates are preserved as unknown, with first-seen behavior verified.
- Duplicate discovery and duplicate notification tests pass.
- Four-hour scheduling, overlap prevention, restart behavior, timezone, and DST behavior are validated.
- Required fields are extracted where published; missing values are honest and coded.
- No secrets appear in Git diffs, logs, reports, fixtures, or artifacts.
- Relevant lint, type, unit, integration, browser, migration, build, and smoke tests pass, or pre-existing failures are clearly isolated with evidence.
- Live validation has been performed where authorized and feasible.
- No unresolved critical/high defects remain.
- Documentation allows the user to run and inspect the system locally.
- Every checked plan item has supporting evidence.

If any gate fails, state `NOT CERTIFIED`, list the exact failed gates, and continue remediation unless genuinely blocked.

---

## 18. Final Report Format

`FINAL_REPORT.md` must contain:

1. Executive summary.
2. Confirmed scope delivered.
3. Architecture and rationale.
4. Attachment reconciliation summary.
5. Source-by-source validation status.
6. Title coverage and omission result.
7. First-run and rate-limit behavior.
8. Data model, date semantics, and deduplication strategy.
9. Scheduler configuration and operational proof.
10. Test and regression results with exact commands.
11. Live-validation evidence.
12. Security/privacy baseline.
13. Files and migrations changed.
14. Local commits created.
15. Known limitations and unresolved risks.
16. Deviations from plan and reasons.
17. Rollback and recovery instructions.
18. Final status: `CERTIFIED`, `PARTIALLY CERTIFIED`, `NOT CERTIFIED`, or `BLOCKED`.

Every important claim must point to concrete evidence.

---

## 19. Start Now

Begin immediately with read-only preflight and attachment inspection. Do not ask for confirmation when the answer can be obtained from the attachments, repository, runtime, or existing documentation. Ask the user only for a genuinely unavailable decision, credential, or missing attachment that blocks safe progress.

Do not implement before producing the audit and canonical plan. Do not stop after planning. Once the plan is complete, proceed phase by phase, validate each gate, create focused local commits, and continue through final certification without pushing or merging.
