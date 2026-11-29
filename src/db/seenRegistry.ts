import type { DatabaseSync } from 'node:sqlite';
import { DiscoveredJobSchema, type DedupOutcome, type DiscoveredJob } from '../core/contracts';
import { computeJobIdentity, makeNotificationIdempotencyKey } from '../core/dedup';
import { withTransaction } from './database';

export interface SeenUpsertResult {
  jobId: number;
  outcome: DedupOutcome;
  ruleApplied: string;
  isNew: boolean;
  notificationCreated: boolean;
}

const REPOST_NEW_REQ_DAYS = 30;

export function upsertSeenJobTransaction(
  db: DatabaseSync,
  options: {
    runId: string;
    job: DiscoveredJob;
    emitNotification: boolean;
    dryRun?: boolean;
  },
): SeenUpsertResult {
  const parsed = DiscoveredJobSchema.parse(options.job);
  const nowUtc = parsed.retrievedAtUtc || new Date().toISOString();
  const normalizedLocation = [parsed.location.normalizedCity, parsed.location.normalizedState]
    .filter(Boolean)
    .join(', ');

  const identity = computeJobIdentity({
    ...parsed,
    normalizedLocation,
  });

  return withTransaction(db, () => {
    // Layered identity lookup:
    // 1. source_id + external_job_id
    let existing = parsed.externalJobId
      ? (db
          .prepare(`SELECT id, status, closed_at_utc, external_job_id, canonical_url, first_seen_at_utc FROM jobs WHERE source_id = ? AND external_job_id = ?`)
          .get(parsed.sourceId, parsed.externalJobId) as Record<string, unknown> | undefined)
      : undefined;
    let ruleApplied = existing ? 'layer1_source_external_id' : '';

    // 2. canonical_url
    if (!existing) {
      existing = db
        .prepare(`SELECT id, status, closed_at_utc, external_job_id, canonical_url, first_seen_at_utc FROM jobs WHERE canonical_url = ?`)
        .get(parsed.canonicalUrl) as Record<string, unknown> | undefined;
      if (existing) ruleApplied = 'layer2_canonical_url';
    }

    // 3. structured_id / identity_key
    if (!existing && identity.structuredKey) {
      existing = db
        .prepare(`SELECT id, status, closed_at_utc, external_job_id, canonical_url, first_seen_at_utc FROM jobs WHERE structured_id = ? OR identity_key = ?`)
        .get(parsed.structuredId, identity.primaryIdentityKey) as Record<string, unknown> | undefined;
      if (existing) ruleApplied = 'layer3_structured_id';
    }

    // 4. conservative fingerprint (same company + title + location + description hash)
    // Only collapse when externalJobId does NOT conflict with another distinct requisition ID!
    if (!existing) {
      const fpRow = db
        .prepare(`SELECT id, status, closed_at_utc, external_job_id, canonical_url, first_seen_at_utc FROM jobs WHERE fingerprint_hash = ?`)
        .get(identity.fingerprintHash) as Record<string, unknown> | undefined;
      if (fpRow) {
        const sameOrMissingExt =
          !parsed.externalJobId ||
          !fpRow.external_job_id ||
          fpRow.external_job_id === parsed.externalJobId;
        if (sameOrMissingExt) {
          existing = fpRow;
          ruleApplied = 'layer4_content_fingerprint';
        }
      }
    }

    let jobId: number;
    let outcome: DedupOutcome;
    let isNew = false;

    if (!existing) {
      ruleApplied = 'new_identity_inserted';
      outcome = 'inserted_new';
      isNew = true;

      const info = db
        .prepare(`
          INSERT INTO jobs (
            source_id, external_job_id, structured_id, identity_key, fingerprint_hash,
            canonical_url, raw_url, application_url, title_raw, title_normalized,
            matched_title_config_ids_json, company_name, description_full, description_hash,
            responsibilities_json, qualifications_json, preferred_qualifications_json, technologies_json,
            workplace_type, employment_type, employment_type_reason_code, seniority, seniority_reason_code,
            salary_raw, salary_min, salary_max, salary_currency, salary_period, salary_reason_code,
            posted_at_utc, posted_at_raw, posted_at_reason_code, closing_at_utc,
            first_seen_at_utc, last_seen_at_utc, retrieved_at_utc, closed_at_utc, status,
            location_raw, location_city, location_state, location_postal, location_country,
            location_lat, location_lon, geocoding_source, geocoding_confidence,
            nearest_station_id, nearest_station_name, straight_line_miles, transit_minutes,
            geo_tier, geo_matched_rule, location_verification_status, location_verification_reason,
            provenance_json, first_seen_run_id, last_seen_run_id
          ) VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?, ?, ?
          )
        `)
        .run(
          parsed.sourceId,
          parsed.externalJobId,
          parsed.structuredId,
          identity.primaryIdentityKey,
          identity.fingerprintHash,
          parsed.canonicalUrl,
          parsed.rawUrl,
          parsed.applicationUrl,
          parsed.titleRaw,
          parsed.titleNormalized,
          JSON.stringify(parsed.matchedTitleConfigIds),
          parsed.companyName,
          parsed.descriptionFull,
          parsed.descriptionHash,
          JSON.stringify(parsed.responsibilities),
          JSON.stringify(parsed.qualifications),
          JSON.stringify(parsed.preferredQualifications),
          JSON.stringify(parsed.technologies),
          parsed.location.workplaceType,
          parsed.employmentType,
          parsed.employmentTypeReasonCode,
          parsed.seniority,
          parsed.seniorityReasonCode,
          parsed.salary.raw,
          parsed.salary.min,
          parsed.salary.max,
          parsed.salary.currency,
          parsed.salary.period,
          parsed.salary.reasonCode,
          parsed.postedAtUtc,
          parsed.postedAtRaw,
          parsed.postedAtReasonCode,
          parsed.closingAtUtc,
          nowUtc,
          nowUtc,
          nowUtc,
          null,
          parsed.status,
          parsed.location.rawText,
          parsed.location.normalizedCity,
          parsed.location.normalizedState,
          parsed.location.postalCode,
          parsed.location.country,
          parsed.location.lat,
          parsed.location.lon,
          parsed.location.geocodingSource,
          parsed.location.geocodingConfidence,
          parsed.location.nearestStationId,
          parsed.location.nearestStationName,
          parsed.location.straightLineMiles,
          parsed.location.transitMinutes,
          parsed.location.geoTier,
          parsed.location.matchedRule,
          parsed.location.verificationStatus,
          parsed.location.verificationReason,
          JSON.stringify(parsed.provenance),
          options.runId,
          options.runId,
        );
      jobId = Number(info.lastInsertRowid);
    } else {
      jobId = Number(existing.id);
      const closedAt = existing.closed_at_utc ? String(existing.closed_at_utc) : null;
      if (closedAt) {
        const daysClosed = (Date.parse(nowUtc) - Date.parse(closedAt)) / 86400000;
        if (daysClosed >= REPOST_NEW_REQ_DAYS) {
          outcome = 'repost_new_req';
          isNew = true;
          ruleApplied = `${ruleApplied}_repost_after_${REPOST_NEW_REQ_DAYS}d`;
        } else {
          outcome = 'repost_resurfaced_dup';
          isNew = false;
          ruleApplied = `${ruleApplied}_repost_within_${REPOST_NEW_REQ_DAYS}d`;
        }
      } else {
        outcome = 'updated_existing';
        isNew = false;
      }

      // Never overwrite first_seen_at_utc or invent posted_at_utc!
      db.prepare(`
        UPDATE jobs SET
          last_seen_at_utc = ?,
          retrieved_at_utc = ?,
          last_seen_run_id = ?,
          status = ?,
          closed_at_utc = CASE WHEN ? = 'active' THEN NULL ELSE closed_at_utc END
        WHERE id = ?
      `).run(
        nowUtc,
        nowUtc,
        options.runId,
        closedAt ? 'reposted' : parsed.status,
        parsed.status,
        jobId,
      );
    }

    // Record per-run observation (UNIQUE(run_id, job_id))
    db.prepare(`
      INSERT OR IGNORE INTO job_observations (
        run_id, job_id, observed_at_utc, source_url, is_new_in_run, dedup_rule
      ) VALUES (?, ?, ?, ?, ?, ?)
    `).run(options.runId, jobId, nowUtc, parsed.rawUrl, isNew ? 1 : 0, ruleApplied);

    // Record auditable dedup decision
    db.prepare(`
      INSERT INTO dedup_decisions (
        run_id, job_id, incoming_url, incoming_external_id, rule_applied, outcome, details_json, created_at_utc
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      options.runId,
      jobId,
      parsed.rawUrl,
      parsed.externalJobId,
      ruleApplied,
      outcome,
      JSON.stringify({ identityKey: identity.primaryIdentityKey, fingerprintHash: identity.fingerprintHash }),
      nowUtc,
    );

    // Seen-before-notify transactional guarantee + idempotent notification key
    let notificationCreated = false;
    if (isNew && options.emitNotification) {
      const eventKey = outcome === 'repost_new_req' ? `repost_${options.runId}` : 'first_seen';
      const idempKey = makeNotificationIdempotencyKey(jobId, eventKey);
      const notifInfo = db
        .prepare(`
          INSERT OR IGNORE INTO notifications (
            job_id, run_id, idempotency_key, channel, payload_json, created_at_utc, delivered_at_utc
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          jobId,
          options.runId,
          idempKey,
          options.dryRun ? 'dry_run' : 'local_digest',
          JSON.stringify({
            jobId,
            title: parsed.titleRaw,
            company: parsed.companyName,
            geoTier: parsed.location.geoTier,
            nearestStation: parsed.location.nearestStationName,
            canonicalUrl: parsed.canonicalUrl,
            postedAtUtc: parsed.postedAtUtc,
          }),
          nowUtc,
          options.dryRun ? null : nowUtc,
        );
      notificationCreated = Number(notifInfo.changes) > 0;
    }

    return {
      jobId,
      outcome,
      ruleApplied,
      isNew,
      notificationCreated,
    };
  });
}

export function quarantineMalformedJob(
  db: DatabaseSync,
  options: {
    runId: string;
    sourceId: string;
    rawUrl: string | null;
    reasonCode: string;
    errorDetail: string;
    rawPayloadSnippet?: string;
  },
): void {
  db.prepare(`
    INSERT INTO quarantine_records (
      run_id, source_id, raw_url, reason_code, error_detail, raw_payload_snippet, created_at_utc
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    options.runId,
    options.sourceId,
    options.rawUrl,
    options.reasonCode,
    options.errorDetail,
    options.rawPayloadSnippet ? options.rawPayloadSnippet.slice(0, 1000) : null,
    new Date().toISOString(),
  );
}
