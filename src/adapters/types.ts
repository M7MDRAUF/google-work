import type { DiscoveredJob, ReasonCode, SourceStatus } from '../core/contracts';
import type { GeoConfig } from '../core/geoCorridor';
import type { TitleMatchResult } from '../core/titleMatcher';
import type { BoundedHttpClient } from '../engine/httpClient';

export interface SourceRecord {
  id: string;
  raw_entry: string;
  normalized_host: string;
  entry_url: string | null;
  company_name: string;
  source_family: string;
  request_mode: string;
  disposition: string;
  status: SourceStatus;
  etag: string | null;
  last_modified: string | null;
  historical_job_count: number;
}

export interface AdapterContext {
  httpClient: BoundedHttpClient;
  geoConfig: GeoConfig;
  matchTitle: (rawTitle: string) => TitleMatchResult;
  nowUtc: string;
  maxJobsPerSource?: number;
}

export interface AdapterQuarantineItem {
  rawUrl: string | null;
  reasonCode: ReasonCode;
  errorDetail: string;
  rawSnippet?: string;
}

export interface AdapterExecutionResult {
  sourceId: string;
  status: SourceStatus;
  httpStatus: number;
  etag: string | null;
  lastModified: string | null;
  jobsFoundTotal: number;
  jobsMatchedTitle: number;
  jobsMatchedGeo: number;
  discoveredJobs: DiscoveredJob[];
  quarantined: AdapterQuarantineItem[];
  suspiciousZeroFlag: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  evidencePath: string | null;
  durationMs: number;
}

export interface SourceAdapter {
  readonly family: string;
  readonly requestMode: 'direct_http' | 'api_feed' | 'browser_render';
  readonly ratePolicyDescription: string;
  readonly paginationRules: string;
  fetchAndExtract(source: SourceRecord, ctx: AdapterContext): Promise<AdapterExecutionResult>;
}
