PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at_utc TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS title_configs (
  id TEXT PRIMARY KEY,
  raw_title TEXT NOT NULL,
  base_title TEXT NOT NULL,
  section TEXT NOT NULL,
  normalized_title TEXT NOT NULL,
  variants_json TEXT NOT NULL,
  abbreviations_json TEXT NOT NULL,
  exclusion_terms_json TEXT NOT NULL,
  disposition TEXT NOT NULL,
  created_at_utc TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS transit_stations (
  station_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  lines_json TEXT NOT NULL,
  corridor TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('open', 'planned', 'under_construction', 'temporarily_closed', 'retired_renamed')),
  lat REAL NOT NULL,
  lon REAL NOT NULL,
  municipality TEXT NOT NULL,
  aliases_json TEXT NOT NULL,
  gtfs_feed_version TEXT NOT NULL,
  last_verified_at_utc TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS station_changelog (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  station_id TEXT NOT NULL,
  change_type TEXT NOT NULL,
  old_value_json TEXT,
  new_value_json TEXT,
  detected_at_utc TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sources (
  id TEXT PRIMARY KEY,
  raw_entry TEXT NOT NULL,
  normalized_host TEXT NOT NULL,
  entry_url TEXT,
  company_name TEXT NOT NULL,
  source_family TEXT NOT NULL,
  request_mode TEXT NOT NULL CHECK(request_mode IN ('direct_http', 'api_feed', 'browser_render', 'pattern_only')),
  disposition TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('valid', 'invalid', 'empty', 'blocked', 'rate_limited', 'requires_rendering', 'ambiguous', 'pattern_rule_only', 'pending_validation')),
  last_http_status INTEGER,
  final_url TEXT,
  redirect_chain_json TEXT NOT NULL DEFAULT '[]',
  content_type TEXT,
  non_ws_bytes INTEGER,
  validation_reason TEXT NOT NULL,
  remediation_path TEXT,
  etag TEXT,
  last_modified TEXT,
  last_validated_at_utc TEXT,
  consecutive_failures INTEGER NOT NULL DEFAULT 0,
  circuit_open_until_utc TEXT,
  historical_job_count INTEGER NOT NULL DEFAULT 0,
  is_enabled INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS runs (
  run_id TEXT PRIMARY KEY,
  trigger_type TEXT NOT NULL CHECK(trigger_type IN ('manual', 'scheduled', 'dry_run', 'live_validation', 'soak_test')),
  status TEXT NOT NULL CHECK(status IN ('running', 'completed', 'partial', 'failed', 'cancelled')),
  scheduled_slot_la TEXT,
  started_at_utc TEXT NOT NULL,
  ended_at_utc TEXT,
  total_sources_attempted INTEGER NOT NULL DEFAULT 0,
  sources_succeeded INTEGER NOT NULL DEFAULT 0,
  sources_rate_limited INTEGER NOT NULL DEFAULT 0,
  sources_failed INTEGER NOT NULL DEFAULT 0,
  jobs_discovered INTEGER NOT NULL DEFAULT 0,
  jobs_new INTEGER NOT NULL DEFAULT 0,
  jobs_updated INTEGER NOT NULL DEFAULT 0,
  jobs_quarantined INTEGER NOT NULL DEFAULT 0,
  notifications_emitted INTEGER NOT NULL DEFAULT 0,
  checkpoint_json TEXT,
  summary_json TEXT
);

CREATE TABLE IF NOT EXISTS source_run_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL REFERENCES runs(run_id) ON DELETE CASCADE,
  source_id TEXT NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  http_status INTEGER,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  jobs_found INTEGER NOT NULL DEFAULT 0,
  jobs_matched_title INTEGER NOT NULL DEFAULT 0,
  jobs_matched_geo INTEGER NOT NULL DEFAULT 0,
  suspicious_zero_flag INTEGER NOT NULL DEFAULT 0,
  error_code TEXT,
  error_detail TEXT,
  evidence_path TEXT,
  started_at_utc TEXT NOT NULL,
  ended_at_utc TEXT NOT NULL,
  UNIQUE(run_id, source_id)
);

CREATE TABLE IF NOT EXISTS jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id TEXT NOT NULL REFERENCES sources(id),
  external_job_id TEXT,
  structured_id TEXT,
  identity_key TEXT NOT NULL,
  fingerprint_hash TEXT NOT NULL,
  canonical_url TEXT NOT NULL,
  raw_url TEXT NOT NULL,
  application_url TEXT,
  title_raw TEXT NOT NULL,
  title_normalized TEXT NOT NULL,
  matched_title_config_ids_json TEXT NOT NULL,
  company_name TEXT NOT NULL,
  description_full TEXT NOT NULL,
  description_hash TEXT NOT NULL,
  responsibilities_json TEXT NOT NULL,
  qualifications_json TEXT NOT NULL,
  preferred_qualifications_json TEXT NOT NULL,
  technologies_json TEXT NOT NULL,
  workplace_type TEXT NOT NULL CHECK(workplace_type IN ('onsite', 'hybrid', 'remote_us', 'remote_wa_only', 'remote_excluded_states', 'remote_contradicted', 'unknown')),
  employment_type TEXT,
  employment_type_reason_code TEXT NOT NULL,
  seniority TEXT,
  seniority_reason_code TEXT NOT NULL,
  salary_raw TEXT,
  salary_min REAL,
  salary_max REAL,
  salary_currency TEXT,
  salary_period TEXT,
  salary_reason_code TEXT NOT NULL,
  posted_at_utc TEXT,
  posted_at_raw TEXT,
  posted_at_reason_code TEXT NOT NULL,
  closing_at_utc TEXT,
  first_seen_at_utc TEXT NOT NULL,
  last_seen_at_utc TEXT NOT NULL,
  retrieved_at_utc TEXT NOT NULL,
  closed_at_utc TEXT,
  status TEXT NOT NULL CHECK(status IN ('active', 'expired', 'closed', 'reposted')),
  location_raw TEXT,
  location_city TEXT,
  location_state TEXT,
  location_postal TEXT,
  location_country TEXT,
  location_lat REAL,
  location_lon REAL,
  geocoding_source TEXT,
  geocoding_confidence TEXT NOT NULL,
  nearest_station_id TEXT,
  nearest_station_name TEXT,
  straight_line_miles REAL,
  transit_minutes REAL,
  geo_tier TEXT NOT NULL CHECK(geo_tier IN ('tier_1', 'tier_2', 'tier_3', 'remote_eligible', 'outside_scope', 'ambiguous')),
  geo_matched_rule TEXT NOT NULL,
  location_verification_status TEXT NOT NULL,
  location_verification_reason TEXT NOT NULL,
  provenance_json TEXT NOT NULL,
  first_seen_run_id TEXT NOT NULL REFERENCES runs(run_id),
  last_seen_run_id TEXT NOT NULL REFERENCES runs(run_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_source_external
  ON jobs(source_id, external_job_id) WHERE external_job_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_canonical_url ON jobs(canonical_url);
CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_identity_key ON jobs(identity_key);
CREATE INDEX IF NOT EXISTS idx_jobs_geo_tier ON jobs(geo_tier);
CREATE INDEX IF NOT EXISTS idx_jobs_fingerprint ON jobs(fingerprint_hash);

CREATE TABLE IF NOT EXISTS job_observations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL REFERENCES runs(run_id) ON DELETE CASCADE,
  job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  observed_at_utc TEXT NOT NULL,
  source_url TEXT NOT NULL,
  is_new_in_run INTEGER NOT NULL CHECK(is_new_in_run IN (0, 1)),
  dedup_rule TEXT NOT NULL,
  UNIQUE(run_id, job_id)
);

CREATE TABLE IF NOT EXISTS dedup_decisions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL REFERENCES runs(run_id) ON DELETE CASCADE,
  job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  incoming_url TEXT NOT NULL,
  incoming_external_id TEXT,
  rule_applied TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK(outcome IN ('inserted_new', 'updated_existing', 'repost_new_req', 'repost_resurfaced_dup')),
  details_json TEXT NOT NULL,
  created_at_utc TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  run_id TEXT NOT NULL REFERENCES runs(run_id) ON DELETE CASCADE,
  idempotency_key TEXT NOT NULL UNIQUE,
  channel TEXT NOT NULL CHECK(channel IN ('local_digest', 'dry_run')),
  payload_json TEXT NOT NULL,
  created_at_utc TEXT NOT NULL,
  delivered_at_utc TEXT
);

CREATE TABLE IF NOT EXISTS quarantine_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL REFERENCES runs(run_id) ON DELETE CASCADE,
  source_id TEXT NOT NULL,
  raw_url TEXT,
  reason_code TEXT NOT NULL,
  error_detail TEXT NOT NULL,
  raw_payload_snippet TEXT,
  created_at_utc TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS title_location_coverage (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL REFERENCES runs(run_id) ON DELETE CASCADE,
  title_id TEXT NOT NULL,
  geo_group_id TEXT NOT NULL,
  generated_query TEXT NOT NULL,
  source_id TEXT NOT NULL,
  last_attempted_at_utc TEXT NOT NULL,
  status TEXT NOT NULL,
  result_count INTEGER NOT NULL DEFAULT 0,
  next_eligible_attempt_utc TEXT,
  evidence_path TEXT,
  UNIQUE(run_id, title_id, geo_group_id, source_id)
);

CREATE TABLE IF NOT EXISTS scheduler_locks (
  lock_name TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  acquired_at_utc TEXT NOT NULL,
  expires_at_utc TEXT NOT NULL,
  heartbeat_at_utc TEXT NOT NULL
);
