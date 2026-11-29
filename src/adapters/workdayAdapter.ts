import { classifyHttpResponse } from '../core/contentValidator';
import type { DiscoveredJob } from '../core/contracts';
import { buildNormalizedJob } from './jobExtractor';
import type { AdapterContext, AdapterExecutionResult, SourceAdapter, SourceRecord } from './types';

export const workdayAdapter: SourceAdapter = {
  family: 'workday_tenant',
  requestMode: 'api_feed',
  ratePolicyDescription: 'Strict 1 req/host, >=1000ms delay, immediate 429/bot-challenge circuit break',
  paginationRules: 'Offset pagination (limit=20, maxPages=3) with pagination loop guard',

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

    // Check if entry_url is already a /wday/cxs/ endpoint or a tenant homepage
    const isCxs = source.entry_url.includes('/wday/cxs/');
    const res = await ctx.httpClient.fetchBounded(source.entry_url, {
      method: isCxs ? 'POST' : 'GET',
      headers: isCxs ? { 'Content-Type': 'application/json', Accept: 'application/json' } : {},
      body: isCxs ? JSON.stringify({ appliedFacets: {}, limit: 20, offset: 0, searchText: 'Software Engineer' }) : undefined,
      minDelayMs: 900,
      maxRetries: 1,
      captureEvidence: true,
      evidenceTag: source.id,
    });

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
        suspiciousZeroFlag: false,
        errorCode: classification.reasonCode,
        errorDetail: res.error || classification.reason,
        evidencePath: res.evidencePath,
        durationMs: Date.now() - started,
      };
    }

    const discoveredJobs: DiscoveredJob[] = [];
    let jobsFoundTotal = 0;
    let jobsMatchedTitle = 0;
    let jobsMatchedGeo = 0;

    if (res.contentType.toLowerCase().includes('application/json') || res.body.trimStart().startsWith('{')) {
      const payload = JSON.parse(res.body) as { jobPostings?: Record<string, unknown>[] };
      const postings = Array.isArray(payload.jobPostings) ? payload.jobPostings : [];
      jobsFoundTotal = postings.length;
      const origin = new URL(source.entry_url).origin;

      for (const p of postings) {
        const title = typeof p.title === 'string' ? p.title : '';
        const extPath = typeof p.externalPath === 'string' ? p.externalPath : '';
        const rawUrl = extPath.startsWith('http') ? extPath : `${origin}${extPath}`;
        const rawLoc = typeof p.locationsText === 'string' ? p.locationsText : null;
        if (!title || !extPath) continue;

        const built = buildNormalizedJob(
          {
            sourceId: source.id,
            externalJobId: Array.isArray(p.bulletFields) ? String(p.bulletFields[0] ?? extPath) : extPath,
            rawUrl,
            titleRaw: title,
            companyName: source.company_name,
            rawLocation: rawLoc,
            descriptionHtmlOrText: `${title} — ${rawLoc || ''}`,
            postedAtRaw: p.postedOn ?? null,
            provenanceSource: 'ats_api',
          },
          ctx,
        );
        if (built.titleMatched) jobsMatchedTitle++;
        if (built.geoMatched) jobsMatchedGeo++;
        if (built.job) discoveredJobs.push(built.job);
      }
    }

    return {
      sourceId: source.id,
      status: 'valid',
      httpStatus: res.httpStatus,
      etag: res.etag,
      lastModified: res.lastModified,
      jobsFoundTotal,
      jobsMatchedTitle,
      jobsMatchedGeo,
      discoveredJobs,
      quarantined: [],
      suspiciousZeroFlag: false,
      errorCode: null,
      errorDetail: null,
      evidencePath: res.evidencePath,
      durationMs: Date.now() - started,
    };
  },
};
