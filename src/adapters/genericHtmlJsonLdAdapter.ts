import * as cheerio from 'cheerio';
import { classifyHttpResponse } from '../core/contentValidator';
import type { DiscoveredJob } from '../core/contracts';
import { buildNormalizedJob, stripHtmlToText } from './jobExtractor';
import type { AdapterContext, AdapterExecutionResult, AdapterQuarantineItem, SourceAdapter, SourceRecord } from './types';

function extractJsonLdJobPostings(html: string): Record<string, unknown>[] {
  const $ = cheerio.load(html);
  const found: Record<string, unknown>[] = [];

  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).html();
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      const visit = (node: unknown) => {
        if (!node) return;
        if (Array.isArray(node)) {
          node.forEach(visit);
          return;
        }
        if (typeof node === 'object') {
          const obj = node as Record<string, unknown>;
          const t = obj['@type'];
          if (t === 'JobPosting' || (Array.isArray(t) && t.includes('JobPosting'))) {
            found.push(obj);
          }
          if (Array.isArray(obj['@graph'])) {
            visit(obj['@graph']);
          }
        }
      };
      visit(parsed);
    } catch {
      // Ignore malformed individual ld+json block safely
    }
  });

  return found;
}

function formatJsonLdLocation(locNode: unknown): { rawLoc: string | null; lat: number | null; lon: number | null } {
  if (!locNode) return { rawLoc: null, lat: null, lon: null };
  const first = Array.isArray(locNode) ? locNode[0] : locNode;
  if (typeof first === 'string') return { rawLoc: first, lat: null, lon: null };
  if (typeof first === 'object' && first !== null) {
    const obj = first as Record<string, unknown>;
    const addr = obj.address as Record<string, unknown> | undefined;
    const parts = addr
      ? [addr.addressLocality, addr.addressRegion, addr.postalCode, addr.addressCountry].filter(
          (v) => typeof v === 'string' && v.trim(),
        )
      : [];
    const geo = obj.geo as Record<string, unknown> | undefined;
    const lat = geo && Number.isFinite(Number(geo.latitude)) ? Number(geo.latitude) : null;
    const lon = geo && Number.isFinite(Number(geo.longitude)) ? Number(geo.longitude) : null;
    return {
      rawLoc: parts.length > 0 ? parts.join(', ') : (typeof obj.name === 'string' ? obj.name : null),
      lat,
      lon,
    };
  }
  return { rawLoc: null, lat: null, lon: null };
}

export const genericHtmlJsonLdAdapter: SourceAdapter = {
  family: 'generic_html_jsonld',
  requestMode: 'direct_http',
  ratePolicyDescription: '1 req/host, >=500ms delay + jitter, bounded redirects',
  paginationRules: 'Single page validation + JSON-LD JobPosting / visible anchor extraction',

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
        suspiciousZeroFlag: false,
        errorCode: classification.reasonCode,
        errorDetail: res.error || classification.reason,
        evidencePath: res.evidencePath,
        durationMs: Date.now() - started,
      };
    }

    const jsonLdJobs = extractJsonLdJobPostings(res.body);
    const discoveredJobs: DiscoveredJob[] = [];
    const quarantined: AdapterQuarantineItem[] = [];
    let jobsMatchedTitle = 0;
    let jobsMatchedGeo = 0;

    for (const jp of jsonLdJobs) {
      const title = typeof jp.title === 'string' ? jp.title : '';
      const rawUrl = typeof jp.url === 'string' ? jp.url : res.finalUrl;
      const org = jp.hiringOrganization as { name?: string } | undefined;
      const company = typeof org?.name === 'string' ? org.name : source.company_name;
      const locInfo = formatJsonLdLocation(jp.jobLocation);
      const workplaceHint =
        typeof jp.jobLocationType === 'string' && /telecommute/i.test(jp.jobLocationType)
          ? 'Remote'
          : null;
      const desc = typeof jp.description === 'string' ? jp.description : stripHtmlToText(res.body);
      const idObj = jp.identifier as { value?: string } | string | undefined;
      const extId =
        typeof idObj === 'string'
          ? idObj
          : typeof idObj?.value === 'string'
            ? idObj.value
            : null;

      const baseSalary = jp.baseSalary as {
        currency?: string;
        value?: { minValue?: number; maxValue?: number; value?: number; unitText?: string };
      } | undefined;

      const unit = baseSalary?.value?.unitText?.toUpperCase();
      const period =
        unit === 'HOUR' ? 'hourly' : unit === 'MONTH' ? 'monthly' : unit === 'YEAR' ? 'annual' : null;

      if (!title) {
        quarantined.push({
          rawUrl,
          reasonCode: 'parse_failed',
          errorDetail: 'JSON-LD JobPosting missing title',
        });
        continue;
      }

      const built = buildNormalizedJob(
        {
          sourceId: source.id,
          externalJobId: extId,
          structuredId: extId,
          rawUrl,
          titleRaw: title,
          companyName: company,
          rawLocation: locInfo.rawLoc,
          workplaceHint,
          lat: locInfo.lat,
          lon: locInfo.lon,
          descriptionHtmlOrText: desc,
          employmentTypeRaw:
            typeof jp.employmentType === 'string'
              ? jp.employmentType
              : Array.isArray(jp.employmentType)
                ? String(jp.employmentType[0])
                : null,
          salaryMin: baseSalary?.value?.minValue ?? baseSalary?.value?.value ?? null,
          salaryMax: baseSalary?.value?.maxValue ?? null,
          salaryCurrency: baseSalary?.currency ?? null,
          salaryPeriod: period,
          postedAtRaw: jp.datePosted ?? null,
          closingAtRaw: jp.validThrough ?? null,
          provenanceSource: 'json_ld',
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
      jobsFoundTotal: jsonLdJobs.length,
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
