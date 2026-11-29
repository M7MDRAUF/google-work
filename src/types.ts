export type ActiveTab = 'jobs' | 'sources' | 'corridor' | 'coverage' | 'runs';

export interface OverviewResponse {
  candidate: string;
  timezone: string;
  wallClockHours: number[];
  nextScheduledSlotUtc: string;
  nextScheduledSlotKey: string;
  schedulerLock: {
    owner_id: string;
    acquired_at_utc: string;
    expires_at_utc: string;
  } | null;
  jobs: {
    total: number;
    tier1: number;
    tier2: number;
    tier3: number;
    remoteEligible: number;
    outsideScope: number;
    ambiguousGeo: number;
  };
  sources: {
    total: number;
    valid: number;
    invalid: number;
    rateLimited: number;
    blocked: number;
    requiresRendering: number;
    patternRuleOnly: number;
    ambiguous: number;
    pendingValidation: number;
  };
  corridor: {
    totalStations: number;
    openStations: number;
    feedVersion: string;
    lastVerifiedAtUtc: string | null;
  };
  coverage: {
    titleCount: number;
    totalPairs: number;
    coveredPairs: number;
  };
  lastRun: RunRecord | null;
}

export interface JobRow {
  id: number;
  source_id: string;
  external_job_id: string | null;
  canonical_url: string;
  application_url: string | null;
  title_raw: string;
  title_normalized: string;
  company_name: string;
  workplace_type: string;
  employment_type: string | null;
  seniority: string | null;
  salary_raw: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  salary_period: string | null;
  salary_reason_code: string;
  posted_at_utc: string | null;
  posted_at_raw: string | null;
  posted_at_reason_code: string;
  first_seen_at_utc: string;
  last_seen_at_utc: string;
  retrieved_at_utc: string;
  status: string;
  location_raw: string | null;
  location_city: string | null;
  location_state: string | null;
  nearest_station_id: string | null;
  nearest_station_name: string | null;
  straight_line_miles: number | null;
  transit_minutes: number | null;
  geo_tier: string;
  geo_matched_rule: string;
  location_verification_status: string;
  location_verification_reason: string;
  technologies_json: string;
  first_seen_run_id: string;
  last_seen_run_id: string;
}

export interface JobDetail extends JobRow {
  structured_id: string | null;
  identity_key: string;
  fingerprint_hash: string;
  raw_url: string;
  matched_title_config_ids_json: string;
  description_full: string;
  description_hash: string;
  responsibilities_json: string;
  qualifications_json: string;
  preferred_qualifications_json: string;
  employment_type_reason_code: string;
  seniority_reason_code: string;
  closing_at_utc: string | null;
  closed_at_utc: string | null;
  location_postal: string | null;
  location_country: string | null;
  location_lat: number | null;
  location_lon: number | null;
  geocoding_source: string | null;
  geocoding_confidence: string;
  provenance_json: string;
}

export interface SourceRecord {
  id: string;
  raw_entry: string;
  normalized_host: string;
  entry_url: string | null;
  company_name: string;
  source_family: string;
  request_mode: string;
  disposition: string;
  status: string;
  last_http_status: number | null;
  final_url: string | null;
  redirect_chain_json: string;
  content_type: string | null;
  non_ws_bytes: number | null;
  validation_reason: string;
  remediation_path: string | null;
  last_validated_at_utc: string | null;
  consecutive_failures: number;
  historical_job_count: number;
  is_enabled: number;
}

export interface TransitStation {
  station_id: string;
  name: string;
  lines_json: string;
  corridor: string;
  status: string;
  lat: number;
  lon: number;
  municipality: string;
  aliases_json: string;
  gtfs_feed_version: string;
  last_verified_at_utc: string;
  matched_job_count?: number;
}

export interface RunRecord {
  run_id: string;
  trigger_type: string;
  status: string;
  scheduled_slot_la: string | null;
  started_at_utc: string;
  ended_at_utc: string | null;
  total_sources_attempted: number;
  sources_succeeded: number;
  sources_rate_limited: number;
  sources_failed: number;
  jobs_discovered: number;
  jobs_new: number;
  jobs_updated: number;
  jobs_quarantined: number;
  notifications_emitted: number;
}

export function formatLaDateTime(utcIso: string | null | undefined): string {
  if (!utcIso) return 'Not published';
  const d = new Date(utcIso);
  if (Number.isNaN(d.getTime())) return utcIso;
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZoneName: 'short',
  }).format(d);
}

export function formatGeoTierLabel(tier: string): string {
  switch (tier) {
    case 'tier_1':
      return 'Tier 1 · Direct Corridor';
    case 'tier_2':
      return 'Tier 2 · Adjacent (<=15 mi)';
    case 'tier_3':
      return 'Tier 3 · Extended (<=25 mi)';
    case 'remote_eligible':
      return 'Remote Eligible (US/WA)';
    case 'outside_scope':
      return 'Outside Scope';
    case 'ambiguous':
      return 'Ambiguous Geo';
    default:
      return tier;
  }
}

export function formatWorkplaceLabel(wp: string): string {
  switch (wp) {
    case 'onsite':
      return 'On-site';
    case 'hybrid':
      return 'Hybrid';
    case 'remote_us':
      return 'Remote (US)';
    case 'remote_wa_only':
      return 'Remote (WA)';
    case 'remote_excluded_states':
      return 'Remote (Excluded WA)';
    case 'remote_contradicted':
      return 'Remote Contradicted';
    default:
      return 'Unspecified';
  }
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
