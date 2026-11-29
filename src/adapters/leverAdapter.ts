import { classifyHttpResponse } from '../core/contentValidator';
import type { DiscoveredJob } from '../core/contracts';
import { buildNormalizedJob } from './jobExtractor';
import type { AdapterContext, AdapterExecutionResult, AdapterQuarantineItem, SourceAdapter, SourceRecord } from './types';

export const leverAdapter: SourceAdapter = {
  family: 'lever_api',
  requestMode: 'api_feed',
  ratePolicyDescription: '1 req/host, >=350ms delay + jitter',
  paginationRules: 'Single JSON array response (?mode=json)',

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

    const list = JSON.parse(res.body) as Record<string, unknown>[];
    const discoveredJobs: DiscoveredJob[] = [];
    const quarantined: AdapterQuarantineItem[] = [];
    let jobsMatchedTitle = 0;
    let jobsMatchedGeo = 0;

    for (const item of list) {
      const title = typeof item.text === 'string' ? item.text : '';
      const rawUrl = typeof item.hostedUrl === 'string' ? item.hostedUrl : '';
      const cats = (item.categories as Record<string, unknown> | undefined) || {};
      const rawLoc = typeof cats.location === 'string' ? cats.location : null;
      const commitment = typeof cats.commitment === 'string' ? cats.commitment : null;
      const workplaceType = typeof item.workplaceType === 'string' ? item.workplaceType : null;
      const desc =
        (typeof item.descriptionPlain === 'string' ? item.descriptionPlain : '') ||
        (typeof item.description === 'string' ? item.description : '');

      if (!title || !rawUrl) {
        quarantined.push({
          rawUrl: rawUrl || null,
          reasonCode: 'parse_failed',
          errorDetail: 'Missing text or hostedUrl in Lever posting',
        });
        continue;
      }

      const built = buildNormalizedJob(
        {
          sourceId: source.id,
          externalJobId: typeof item.id === 'string' ? item.id : null,
          rawUrl,
          applicationUrl: typeof item.applyUrl === 'string' ? item.applyUrl : rawUrl,
          titleRaw: title,
          companyName: source.company_name,
          rawLocation: rawLoc,
          workplaceHint: workplaceType,
          descriptionHtmlOrText: desc,
          employmentTypeRaw: commitment,
          postedAtRaw: item.createdAt ?? null,
          provenanceSource: 'ats_api',
        },
        ctx,
      );

      if (built.titleMatched) jobsMatchedTitle++;
      if (built.geoMatched) jobsMatchedGeo++;
      if (built.quarantineReason) {
        quarantined.push({ rawUrl, reasonCode: 'parse_failed', errorDetail: built.quarantineReason });
      } else if (built.job) {
        discoveredJobs.push(built.job);
      }
    }

    return {
      sourceId: source.id,
      status: 'valid',
      httpStatus: res.httpStatus,
      etag: res.etag,
      lastModified: res.lastModified,
      jobsFoundTotal: list.length,
      jobsMatchedTitle,
      jobsMatchedGeo,
      discoveredJobs,
      quarantined,
      suspiciousZeroFlag: false,
      errorCode: null,
      errorDetail: null,
      evidencePath: res.evidencePath,
      durationMs: Date.now() - started,
    };
  },
};
