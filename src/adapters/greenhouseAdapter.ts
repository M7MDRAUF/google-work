import { classifyHttpResponse } from '../core/contentValidator';
import type { DiscoveredJob } from '../core/contracts';
import { buildNormalizedJob } from './jobExtractor';
import type { AdapterContext, AdapterExecutionResult, AdapterQuarantineItem, SourceAdapter, SourceRecord } from './types';

export const greenhouseAdapter: SourceAdapter = {
  family: 'greenhouse_api',
  requestMode: 'api_feed',
  ratePolicyDescription: '1 req/host, >=350ms delay + jitter, conditional ETag/Last-Modified',
  paginationRules: 'Single JSON board payload (?content=true); no pagination loop risk',

  async fetchAndExtract(source: SourceRecord, ctx: AdapterContext): Promise<AdapterExecutionResult> {
    const started = Date.now();
    if (!source.entry_url) {
      return {
        sourceId: source.id,
        status: 'invalid',
        httpStatus: 0,
        etag: null,
        lastModified: null,
        jobsFoundTotal: 0,
        jobsMatchedTitle: 0,
        jobsMatchedGeo: 0,
        discoveredJobs: [],
        quarantined: [],
        suspiciousZeroFlag: false,
        errorCode: 'invalid_url',
        errorDetail: 'Missing entry_url',
        evidencePath: null,
        durationMs: 0,
      };
    }

    const res = await ctx.httpClient.fetchBounded(source.entry_url, {
      etag: source.etag,
      lastModified: source.last_modified,
      captureEvidence: true,
      evidenceTag: source.id,
    });

    if (res.notModified) {
      return {
        sourceId: source.id,
        status: 'valid',
        httpStatus: 304,
        etag: res.etag ?? source.etag,
        lastModified: res.lastModified ?? source.last_modified,
        jobsFoundTotal: source.historical_job_count,
        jobsMatchedTitle: 0,
        jobsMatchedGeo: 0,
        discoveredJobs: [],
        quarantined: [],
        suspiciousZeroFlag: false,
        errorCode: null,
        errorDetail: '304 Not Modified (ETag/Last-Modified cache hit)',
        evidencePath: res.evidencePath,
        durationMs: Date.now() - started,
      };
    }

    const classification = classifyHttpResponse({
      requestedUrl: source.entry_url,
      finalUrl: res.finalUrl,
      redirectChain: res.redirectChain,
      httpStatus: res.httpStatus,
      contentType: res.contentType,
      body: res.body,
    });

    if (classification.status !== 'valid') {
      return {
        sourceId: source.id,
        status: classification.status,
        httpStatus: res.httpStatus,
        etag: res.etag,
        lastModified: res.lastModified,
        jobsFoundTotal: 0,
        jobsMatchedTitle: 0,
        jobsMatchedGeo: 0,
        discoveredJobs: [],
        quarantined: [],
        suspiciousZeroFlag: source.historical_job_count > 0 && classification.status === 'empty',
        errorCode: classification.reasonCode,
        errorDetail: res.error || classification.reason,
        evidencePath: res.evidencePath,
        durationMs: Date.now() - started,
      };
    }

    const payload = JSON.parse(res.body) as { jobs?: Record<string, unknown>[] };
    const jobsList = Array.isArray(payload.jobs) ? payload.jobs : [];
    const discoveredJobs: DiscoveredJob[] = [];
    const quarantined: AdapterQuarantineItem[] = [];
    let jobsMatchedTitle = 0;
    let jobsMatchedGeo = 0;

    for (const item of jobsList) {
      const title = typeof item.title === 'string' ? item.title : '';
      const rawUrl = typeof item.absolute_url === 'string' ? item.absolute_url : '';
      const locObj = item.location as { name?: string } | undefined;
      const rawLoc = typeof locObj?.name === 'string' ? locObj.name : null;
      const content = typeof item.content === 'string' ? item.content : '';
      const extId = item.id !== undefined && item.id !== null ? String(item.id) : null;

      if (!title || !rawUrl) {
        quarantined.push({
          rawUrl: rawUrl || null,
          reasonCode: 'parse_failed',
          errorDetail: 'Missing title or absolute_url in Greenhouse job item',
          rawSnippet: JSON.stringify(item).slice(0, 500),
        });
        continue;
      }

      const built = buildNormalizedJob(
        {
          sourceId: source.id,
          externalJobId: extId,
          structuredId: item.internal_job_id ? String(item.internal_job_id) : extId,
          rawUrl,
          applicationUrl: rawUrl,
          titleRaw: title,
          companyName: source.company_name,
          rawLocation: rawLoc,
          descriptionHtmlOrText: content,
          postedAtRaw: item.first_published ?? item.updated_at ?? null,
          provenanceSource: 'ats_api',
        },
        ctx,
      );

      if (built.titleMatched) jobsMatchedTitle++;
      if (built.geoMatched) jobsMatchedGeo++;
      if (built.quarantineReason) {
        quarantined.push({
          rawUrl,
          reasonCode: 'parse_failed',
          errorDetail: built.quarantineReason,
        });
      } else if (built.job) {
        discoveredJobs.push(built.job);
      }
    }

    const suspiciousZeroFlag = source.historical_job_count > 0 && jobsList.length === 0;
    return {
      sourceId: source.id,
      status: suspiciousZeroFlag ? 'ambiguous' : 'valid',
      httpStatus: res.httpStatus,
      etag: res.etag,
      lastModified: res.lastModified,
      jobsFoundTotal: jobsList.length,
      jobsMatchedTitle,
      jobsMatchedGeo,
      discoveredJobs,
      quarantined,
      suspiciousZeroFlag,
      errorCode: suspiciousZeroFlag ? 'ambiguous' : null,
      errorDetail: suspiciousZeroFlag ? 'Sudden zero-result change from historical baseline' : null,
      evidencePath: res.evidencePath,
      durationMs: Date.now() - started,
    };
  },
};
