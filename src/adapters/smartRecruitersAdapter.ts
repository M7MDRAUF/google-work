import { classifyHttpResponse } from '../core/contentValidator';
import type { DiscoveredJob } from '../core/contracts';
import { buildNormalizedJob } from './jobExtractor';
import type { AdapterContext, AdapterExecutionResult, SourceAdapter, SourceRecord } from './types';

export const smartRecruitersAdapter: SourceAdapter = {
  family: 'smartrecruiters_api',
  requestMode: 'api_feed',
  ratePolicyDescription: '1 req/host, >=500ms delay + jitter',
  paginationRules: 'Offset pagination bounded by maxPages=5 and seen-offset loop guard',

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

    const seenOffsets = new Set<number>();
    let offset = 0;
    const limit = 100;
    const maxPages = 5;
    let totalFound = 0;
    let jobsMatchedTitle = 0;
    let jobsMatchedGeo = 0;
    const discoveredJobs: DiscoveredJob[] = [];
    let lastStatus = 200;
    let evidencePath: string | null = null;

    for (let page = 0; page < maxPages; page++) {
      if (seenOffsets.has(offset)) break;
      seenOffsets.add(offset);

      const urlObj = new URL(source.entry_url);
      urlObj.searchParams.set('limit', String(limit));
      urlObj.searchParams.set('offset', String(offset));

      const res = await ctx.httpClient.fetchBounded(urlObj.toString(), {
        captureEvidence: page === 0,
        evidenceTag: source.id,
      });
      lastStatus = res.httpStatus;
      if (res.evidencePath) evidencePath = res.evidencePath;

      const classification = classifyHttpResponse({
        requestedUrl: urlObj.toString(),
        finalUrl: res.finalUrl,
        redirectChain: res.redirectChain,
        httpStatus: res.httpStatus,
        contentType: res.contentType,
        body: res.body,
      });

      if (classification.status !== 'valid') {
        if (page === 0) {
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
            evidencePath,
            durationMs: Date.now() - started,
          };
        }
        break;
      }

      const payload = JSON.parse(res.body) as {
        totalFound?: number;
        content?: Record<string, unknown>[];
      };
      const items = Array.isArray(payload.content) ? payload.content : [];
      totalFound += items.length;

      for (const item of items) {
        const title = typeof item.name === 'string' ? item.name : '';
        const refUrl = typeof item.ref === 'string' ? item.ref : source.entry_url;
        const loc = item.location as { city?: string; region?: string; country?: string } | undefined;
        const rawLoc = loc ? [loc.city, loc.region, loc.country].filter(Boolean).join(', ') : null;

        if (!title) continue;
        const built = buildNormalizedJob(
          {
            sourceId: source.id,
            externalJobId: typeof item.id === 'string' ? item.id : null,
            rawUrl: refUrl,
            titleRaw: title,
            companyName: source.company_name,
            rawLocation: rawLoc,
            descriptionHtmlOrText: `${title} at ${source.company_name} in ${rawLoc || 'unspecified'}`,
            employmentTypeRaw: (item.typeOfEmployment as { label?: string } | undefined)?.label ?? null,
            postedAtRaw: item.releasedDate ?? null,
            provenanceSource: 'ats_api',
          },
          ctx,
        );
        if (built.titleMatched) jobsMatchedTitle++;
        if (built.geoMatched) jobsMatchedGeo++;
        if (built.job) discoveredJobs.push(built.job);
      }

      if (items.length < limit) break;
      offset += limit;
    }

    return {
      sourceId: source.id,
      status: totalFound === 0 ? 'empty' : 'valid',
      httpStatus: lastStatus,
      etag: null,
      lastModified: null,
      jobsFoundTotal: totalFound,
      jobsMatchedTitle,
      jobsMatchedGeo,
      discoveredJobs,
      quarantined: [],
      suspiciousZeroFlag: false,
      errorCode: null,
      errorDetail: null,
      evidencePath,
      durationMs: Date.now() - started,
    };
  },
};
