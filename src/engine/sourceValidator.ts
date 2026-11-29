import type { DatabaseSync } from 'node:sqlite';
import { classifyHttpResponse } from '../core/contentValidator';
import { validateAndNormalizeUrl } from '../core/urlNormalizer';
import { BoundedHttpClient } from './httpClient';

export interface ValidatedSourceReportItem {
  sourceId: string;
  entryUrl: string | null;
  status: string;
  httpStatus: number;
  finalUrl: string | null;
  redirectChain: string[];
  nonWsBytes: number;
  reason: string;
  remediationPath: string | null;
  evidencePath: string | null;
}

export async function validateSourcesBatch(
  db: DatabaseSync,
  options: {
    limit?: number;
    onlyPending?: boolean;
    sourceIds?: string[];
    httpClient?: BoundedHttpClient;
  } = {},
): Promise<ValidatedSourceReportItem[]> {
  const httpClient =
    options.httpClient ??
    new BoundedHttpClient({
      globalConcurrency: 4,
      defaultMinDelayMs: 250,
      defaultTimeoutMs: 7000,
    });

  let rows = db
    .prepare(
      `SELECT id, entry_url, status, disposition FROM sources WHERE status != 'pattern_rule_only' ORDER BY CASE WHEN id LIKE 'BOARD-%' THEN 0 ELSE 1 END, id`,
    )
    .all() as { id: string; entry_url: string | null; status: string; disposition: string }[];

  if (options.sourceIds && options.sourceIds.length > 0) {
    const set = new Set(options.sourceIds);
    rows = rows.filter((r) => set.has(r.id));
  } else if (options.onlyPending) {
    rows = rows.filter((r) => r.status === 'pending_validation' || r.status === 'ambiguous');
  }

  if (options.limit && options.limit > 0) {
    rows = rows.slice(0, options.limit);
  }

  const results: ValidatedSourceReportItem[] = [];
  const updateStmt = db.prepare(`
    UPDATE sources SET
      status = ?,
      last_http_status = ?,
      final_url = ?,
      redirect_chain_json = ?,
      content_type = ?,
      non_ws_bytes = ?,
      validation_reason = ?,
      remediation_path = ?,
      last_validated_at_utc = ?
    WHERE id = ?
  `);

  const concurrency = 4;
  let idx = 0;

  async function worker() {
    while (idx < rows.length) {
      const row = rows[idx++];
      if (!row.entry_url) {
        results.push({
          sourceId: row.id,
          entryUrl: null,
          status: 'invalid',
          httpStatus: 0,
          finalUrl: null,
          redirectChain: [],
          nonWsBytes: 0,
          reason: 'No entry URL configured',
          remediationPath: 'Provide an explicit https:// entry URL',
          evidencePath: null,
        });
        continue;
      }

      const urlCheck = validateAndNormalizeUrl(row.entry_url);
      if (!urlCheck.valid) {
        updateStmt.run(
          'invalid',
          0,
          null,
          '[]',
          '',
          0,
          urlCheck.error || urlCheck.reasonCode,
          'Fix malformed or blocked URL',
          new Date().toISOString(),
          row.id,
        );
        results.push({
          sourceId: row.id,
          entryUrl: row.entry_url,
          status: 'invalid',
          httpStatus: 0,
          finalUrl: null,
          redirectChain: [],
          nonWsBytes: 0,
          reason: urlCheck.error || urlCheck.reasonCode,
          remediationPath: 'Fix malformed or blocked URL',
          evidencePath: null,
        });
        continue;
      }

      const fetchRes = await httpClient.fetchBounded(row.entry_url, {
        maxRetries: 1,
        captureEvidence: true,
        evidenceTag: `val_${row.id}`,
      });

      const classified = classifyHttpResponse({
        requestedUrl: row.entry_url,
        finalUrl: fetchRes.finalUrl,
        redirectChain: fetchRes.redirectChain,
        httpStatus: fetchRes.httpStatus,
        contentType: fetchRes.contentType,
        body: fetchRes.body,
      });

      const reason = fetchRes.error ? `${fetchRes.error} (${classified.reason})` : classified.reason;
      const remediation =
        classified.status === 'valid'
          ? null
          : classified.status === 'requires_rendering'
            ? 'Requires JS rendering or direct ATS API mapping'
            : classified.status === 'rate_limited'
              ? 'Respect Retry-After and lower request cadence'
              : classified.status === 'blocked'
                ? 'Blocked by WAF/CAPTCHA/login wall; do not bypass; use official ATS API if available'
                : 'Inspect final URL or verify employer career subdomain';

      updateStmt.run(
        classified.status,
        fetchRes.httpStatus,
        fetchRes.finalUrl,
        JSON.stringify(fetchRes.redirectChain),
        fetchRes.contentType,
        classified.nonWsBytes,
        reason,
        remediation,
        new Date().toISOString(),
        row.id,
      );

      results.push({
        sourceId: row.id,
        entryUrl: row.entry_url,
        status: classified.status,
        httpStatus: fetchRes.httpStatus,
        finalUrl: fetchRes.finalUrl,
        redirectChain: fetchRes.redirectChain,
        nonWsBytes: classified.nonWsBytes,
        reason,
        remediationPath: remediation,
        evidencePath: fetchRes.evidencePath,
      });
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, Math.max(1, rows.length)) }, worker));
  return results;
}
