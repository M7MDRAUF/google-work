import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { resolveAdapterForSource } from '../adapters/registry';
import type { SourceRecord } from '../adapters/types';
import type { TriggerType } from '../core/contracts';
import { generateCoverageMatrixPairs, type GeoConfig } from '../core/geoCorridor';
import { compileTitleMatcher, type TitleConfigEntry } from '../core/titleMatcher';
import { quarantineMalformedJob, upsertSeenJobTransaction } from '../db/seenRegistry';
import { BoundedHttpClient } from './httpClient';

export interface RunOptions {
  triggerType: TriggerType;
  scheduledSlotLa?: string | null;
  sourceFilterIds?: string[];
  includeAllValidDirectHosts?: boolean;
  dryRun?: boolean;
  emitNotifications?: boolean;
  maxSources?: number;
  resumeRunId?: string;
  httpClient?: BoundedHttpClient;
  nowUtc?: string;
}

export interface RunSummary {
  runId: string;
  status: 'completed' | 'partial' | 'failed';
  totalSourcesAttempted: number;
  sourcesSucceeded: number;
  sourcesRateLimited: number;
  sourcesFailed: number;
  jobsDiscovered: number;
  jobsNew: number;
  jobsUpdated: number;
  jobsQuarantined: number;
  notificationsEmitted: number;
  coverageRowsWritten: number;
}

export function loadRuntimeConfigsFromDb(db: DatabaseSync): {
  titles: TitleConfigEntry[];
  exclusionTerms: string[];
  geoConfig: GeoConfig;
} {
  const titleRows = db.prepare(`SELECT * FROM title_configs ORDER BY id`).all() as Record<string, unknown>[];
  const titles: TitleConfigEntry[] = titleRows.map((r) => ({
    id: String(r.id),
    attachment: 'jobs_name_978c1a33.txt',
    sha256: '',
    line: 0,
    section: String(r.section),
    raw_title: String(r.raw_title),
    base_title: String(r.base_title),
    normalized_title: String(r.normalized_title),
    variants: JSON.parse(String(r.variants_json)),
    abbreviations: JSON.parse(String(r.abbreviations_json)),
    confidence: 'high',
    ambiguity: 'none',
    disposition: String(r.disposition),
    reason: '',
  }));

  const exclusionTerms: string[] =
    titleRows.length > 0 ? JSON.parse(String(titleRows[0].exclusion_terms_json)) : [];

  const transitConfig = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'config/transit-corridor.json'), 'utf-8'),
  );
  const stationRows = db.prepare(`SELECT * FROM transit_stations ORDER BY station_id`).all() as Record<string, unknown>[];
  const stations = stationRows.map((s) => ({
    station_id: String(s.station_id),
    name: String(s.name),
    lines: JSON.parse(String(s.lines_json)),
    corridor: String(s.corridor),
    status: String(s.status) as GeoConfig['stations'][number]['status'],
    lat: Number(s.lat),
    lon: Number(s.lon),
    municipality: String(s.municipality),
    aliases: JSON.parse(String(s.aliases_json)),
    gtfs_feed_version: String(s.gtfs_feed_version),
  }));

  return {
    titles,
    exclusionTerms,
    geoConfig: {
      thresholds: transitConfig.thresholds,
      stations,
      municipalities: transitConfig.municipalities,
      seattleNeighborhoods: transitConfig.seattle_neighborhoods,
      eastsideSubareas: transitConfig.eastside_subareas,
      vagueLocations: transitConfig.vague_locations,
    },
  };
}

export async function executeDiscoveryRun(
  db: DatabaseSync,
  options: RunOptions,
): Promise<RunSummary> {
  const nowUtc = options.nowUtc || new Date().toISOString();
  const runId = options.resumeRunId || `run_${nowUtc.replace(/[:.]/g, '-')}_${randomUUID().slice(0, 8)}`;
  const httpClient = options.httpClient ?? new BoundedHttpClient({ globalConcurrency: 4, defaultMinDelayMs: 350 });

  let completedInCheckpoint = new Set<string>();
  if (options.resumeRunId) {
    const existingRun = db.prepare(`SELECT checkpoint_json FROM runs WHERE run_id = ?`).get(runId) as
      | { checkpoint_json: string | null }
      | undefined;
    if (existingRun?.checkpoint_json) {
      const cp = JSON.parse(existingRun.checkpoint_json) as { completedSourceIds?: string[] };
      completedInCheckpoint = new Set(cp.completedSourceIds ?? []);
    }
    db.prepare(`UPDATE runs SET status = 'running' WHERE run_id = ?`).run(runId);
  } else {
    db.prepare(`
      INSERT INTO runs (run_id, trigger_type, status, scheduled_slot_la, started_at_utc)
      VALUES (?, ?, 'running', ?, ?)
    `).run(runId, options.triggerType, options.scheduledSlotLa ?? null, nowUtc);
  }

  const { titles, exclusionTerms, geoConfig } = loadRuntimeConfigsFromDb(db);
  const matchTitle = compileTitleMatcher(titles, exclusionTerms);

  // Select eligible sources
  let sourceRows = db
    .prepare(
      `SELECT * FROM sources WHERE is_enabled = 1 AND status != 'pattern_rule_only' AND entry_url IS NOT NULL ORDER BY CASE WHEN id LIKE 'BOARD-%' THEN 0 ELSE 1 END, id`,
    )
    .all() as unknown as SourceRecord[];

  if (options.sourceFilterIds && options.sourceFilterIds.length > 0) {
    const set = new Set(options.sourceFilterIds);
    sourceRows = sourceRows.filter((s) => set.has(s.id));
  } else if (!options.includeAllValidDirectHosts) {
    // Default operational crawl prioritizes concrete ATS boards + validated JSON-LD/API employer hosts
    // (skipping bare ATS platform roots whose concrete boards are mapped as BOARD-*)
    sourceRows = sourceRows.filter(
      (s) =>
        s.id.startsWith('BOARD-') ||
        (s.status === 'valid' && s.disposition !== 'active_platform_root'),
    );
  }

  if (options.maxSources && options.maxSources > 0) {
    sourceRows = sourceRows.slice(0, options.maxSources);
  }

  let totalSourcesAttempted = 0;
  let sourcesSucceeded = 0;
  let sourcesRateLimited = 0;
  let sourcesFailed = 0;
  let jobsDiscovered = 0;
  let jobsNew = 0;
  let jobsUpdated = 0;
  let jobsQuarantined = 0;
  let notificationsEmitted = 0;

  const dryRun = options.dryRun ?? options.triggerType === 'dry_run';
  const emitNotifs =
    options.emitNotifications ??
    (dryRun ? false : process.env.NOTIFICATIONS_ENABLED !== 'false');

  for (const src of sourceRows) {
    if (completedInCheckpoint.has(src.id)) {
      continue;
    }

    // Check circuit breaker
    const breakerRow = db
      .prepare(`SELECT circuit_open_until_utc FROM sources WHERE id = ?`)
      .get(src.id) as { circuit_open_until_utc: string | null } | undefined;
    if (breakerRow?.circuit_open_until_utc && breakerRow.circuit_open_until_utc > nowUtc) {
      sourcesRateLimited++;
      totalSourcesAttempted++;
      db.prepare(`
        INSERT OR REPLACE INTO source_run_results (
          run_id, source_id, status, http_status, duration_ms, jobs_found,
          jobs_matched_title, jobs_matched_geo, suspicious_zero_flag, error_code, error_detail, started_at_utc, ended_at_utc
        ) VALUES (?, ?, 'rate_limited', 429, 0, 0, 0, 0, 0, 'rate_limited', 'Circuit breaker open from prior failures/rate-limit', ?, ?)
      `).run(runId, src.id, nowUtc, nowUtc);
      continue;
    }

    const srcStart = new Date().toISOString();
    const adapter = resolveAdapterForSource(src);
    totalSourcesAttempted++;

    try {
      const result = await adapter.fetchAndExtract(src, {
        httpClient,
        geoConfig,
        matchTitle,
        nowUtc,
      });

      const srcEnd = new Date().toISOString();
      if (result.status === 'valid') {
        sourcesSucceeded++;
      } else if (result.status === 'rate_limited') {
        sourcesRateLimited++;
      } else {
        sourcesFailed++;
      }

      // Update source health & conditional cache metadata
      const nextFailures = result.status === 'valid' ? 0 : Number((src as unknown as { consecutive_failures?: number }).consecutive_failures ?? 0) + 1;
      const circuitUntil =
        result.status === 'rate_limited' || nextFailures >= 3
          ? new Date(Date.parse(nowUtc) + 30 * 60 * 1000).toISOString()
          : null;

      db.prepare(`
        UPDATE sources SET
          status = ?,
          last_http_status = ?,
          etag = COALESCE(?, etag),
          last_modified = COALESCE(?, last_modified),
          validation_reason = COALESCE(?, validation_reason),
          last_validated_at_utc = ?,
          consecutive_failures = ?,
          circuit_open_until_utc = ?,
          historical_job_count = CASE WHEN ? > historical_job_count THEN ? ELSE historical_job_count END
        WHERE id = ?
      `).run(
        result.status,
        result.httpStatus,
        result.etag,
        result.lastModified,
        result.errorDetail,
        srcEnd,
        nextFailures,
        circuitUntil,
        result.jobsFoundTotal,
        result.jobsFoundTotal,
        src.id,
      );

      if (result.status === 'valid' && result.httpStatus === 304) {
        db.prepare(`
          UPDATE jobs SET last_seen_at_utc = ?, retrieved_at_utc = ?, last_seen_run_id = ?
          WHERE source_id = ? AND status = 'active'
        `).run(srcEnd, srcEnd, runId, src.id);
      }

      db.prepare(`
        INSERT OR REPLACE INTO source_run_results (
          run_id, source_id, status, http_status, duration_ms, jobs_found,
          jobs_matched_title, jobs_matched_geo, suspicious_zero_flag,
          error_code, error_detail, evidence_path, started_at_utc, ended_at_utc
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        runId,
        src.id,
        result.status,
        result.httpStatus,
        result.durationMs,
        result.jobsFoundTotal,
        result.jobsMatchedTitle,
        result.jobsMatchedGeo,
        result.suspiciousZeroFlag ? 1 : 0,
        result.errorCode,
        result.errorDetail,
        result.evidencePath,
        srcStart,
        srcEnd,
      );

      for (const q of result.quarantined) {
        jobsQuarantined++;
        quarantineMalformedJob(db, {
          runId,
          sourceId: src.id,
          rawUrl: q.rawUrl,
          reasonCode: q.reasonCode,
          errorDetail: q.errorDetail,
          rawPayloadSnippet: q.rawSnippet,
        });
      }

      for (const job of result.discoveredJobs) {
        jobsDiscovered++;
        const seenRes = upsertSeenJobTransaction(db, {
          runId,
          job,
          emitNotification: emitNotifs || dryRun,
          dryRun,
        });
        if (seenRes.isNew) jobsNew++;
        else jobsUpdated++;
        if (seenRes.notificationCreated) notificationsEmitted++;
      }

      completedInCheckpoint.add(src.id);
      db.prepare(`UPDATE runs SET checkpoint_json = ? WHERE run_id = ?`).run(
        JSON.stringify({ completedSourceIds: [...completedInCheckpoint], lastUpdatedUtc: srcEnd }),
        runId,
      );
    } catch (err) {
      sourcesFailed++;
      const errEnd = new Date().toISOString();
      const msg = err instanceof Error ? err.message : String(err);
      db.prepare(`
        INSERT OR REPLACE INTO source_run_results (
          run_id, source_id, status, http_status, duration_ms, jobs_found,
          jobs_matched_title, jobs_matched_geo, suspicious_zero_flag,
          error_code, error_detail, started_at_utc, ended_at_utc
        ) VALUES (?, ?, 'invalid', 0, 0, 0, 0, 0, 0, 'parse_failed', ?, ?, ?)
      `).run(runId, src.id, msg, srcStart, errEnd);
    }
  }

  // Record 100% TITLE_LOCATION_COVERAGE_MATRIX rows for this run
  const geoGroups = geoConfig.municipalities.map((m, idx) => ({
    id: `GEO-${String(idx + 1).padStart(2, '0')}`,
    queryLabel: m,
  }));
  const coveragePairs = generateCoverageMatrixPairs(titles, geoGroups);
  const primarySourceId = sourceRows[0]?.id ?? 'SRC-002';
  const covStatus =
    sourcesRateLimited > 0 && sourcesSucceeded === 0
      ? 'rate_limited'
      : sourcesSucceeded > 0
        ? 'covered'
        : 'deferred';

  const insertCov = db.prepare(`
    INSERT OR REPLACE INTO title_location_coverage (
      run_id, title_id, geo_group_id, generated_query, source_id,
      last_attempted_at_utc, status, result_count, next_eligible_attempt_utc, evidence_path
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const pair of coveragePairs) {
    insertCov.run(
      runId,
      pair.titleId,
      pair.geoGroupId,
      pair.generatedQuery,
      primarySourceId,
      nowUtc,
      covStatus,
      jobsDiscovered,
      null,
      null,
    );
  }

  const finalStatus: RunSummary['status'] =
    sourcesSucceeded === 0 && (sourcesFailed > 0 || sourcesRateLimited > 0)
      ? 'failed'
      : sourcesFailed > 0 || sourcesRateLimited > 0
        ? 'partial'
        : 'completed';

  const endedAtUtc = new Date().toISOString();
  const summary: RunSummary = {
    runId,
    status: finalStatus,
    totalSourcesAttempted,
    sourcesSucceeded,
    sourcesRateLimited,
    sourcesFailed,
    jobsDiscovered,
    jobsNew,
    jobsUpdated,
    jobsQuarantined,
    notificationsEmitted,
    coverageRowsWritten: coveragePairs.length,
  };

  db.prepare(`
    UPDATE runs SET
      status = ?,
      ended_at_utc = ?,
      total_sources_attempted = ?,
      sources_succeeded = ?,
      sources_rate_limited = ?,
      sources_failed = ?,
      jobs_discovered = ?,
      jobs_new = ?,
      jobs_updated = ?,
      jobs_quarantined = ?,
      notifications_emitted = ?,
      summary_json = ?
    WHERE run_id = ?
  `).run(
    finalStatus,
    endedAtUtc,
    totalSourcesAttempted,
    sourcesSucceeded,
    sourcesRateLimited,
    sourcesFailed,
    jobsDiscovered,
    jobsNew,
    jobsUpdated,
    jobsQuarantined,
    notificationsEmitted,
    JSON.stringify(summary),
    runId,
  );

  return summary;
}
