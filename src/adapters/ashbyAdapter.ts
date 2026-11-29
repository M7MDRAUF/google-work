import { classifyHttpResponse } from '../core/contentValidator';
import type { DiscoveredJob } from '../core/contracts';
import { buildNormalizedJob } from './jobExtractor';
import type { AdapterContext, AdapterExecutionResult, AdapterQuarantineItem, SourceAdapter, SourceRecord } from './types';

export const ashbyAdapter: SourceAdapter = {
  family: 'ashby_api',
  requestMode: 'api_feed',
  ratePolicyDescription: '1 req/host, >=350ms delay + jitter',
  paginationRules: 'Single JSON job-board payload (?includeCompensation=true)',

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
      const rawUrl = typeof item.jobUrl === 'string' ? item.jobUrl : '';
      const rawLoc = typeof item.location === 'string' ? item.location : null;
      const workplace = typeof item.workplaceType === 'string' ? item.workplaceType : item.isRemote === true ? 'Remote' : null;
      const desc =
        (typeof item.descriptionHtml === 'string' ? item.descriptionHtml : '') ||
        (typeof item.descriptionPlain === 'string' ? item.descriptionPlain : '');

      if (!title || !rawUrl) {
        quarantined.push({
          rawUrl: rawUrl || null,
          reasonCode: 'parse_failed',
          errorDetail: 'Missing title or jobUrl in Ashby posting',
        });
        continue;
      }

      const comp = item.compensation as { compensationTierSummary?: string } | undefined;
      const built = buildNormalizedJob(
        {
          sourceId: source.id,
          externalJobId: typeof item.id === 'string' ? item.id : null,
          rawUrl,
          applicationUrl: typeof item.applyUrl === 'string' ? item.applyUrl : rawUrl,
          titleRaw: title,
          companyName: source.company_name,
          rawLocation: rawLoc,
          workplaceHint: workplace,
          descriptionHtmlOrText: desc,
          employmentTypeRaw: typeof item.employmentType === 'string' ? item.employmentType : null,
          salaryRaw: typeof comp?.compensationTierSummary === 'string' ? comp.compensationTierSummary : null,
          postedAtRaw: item.publishedAt ?? null,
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
      jobsFoundTotal: jobsList.length,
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
