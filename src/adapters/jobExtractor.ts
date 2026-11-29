import { createHash } from 'node:crypto';
import * as cheerio from 'cheerio';
import {
  DiscoveredJobSchema,
  type DiscoveredJob,
  type FieldProvenance,
  type ReasonCode,
} from '../core/contracts';
import { parseSourceDate } from '../core/dateParser';
import { evaluateJobLocation } from '../core/geoCorridor';
import { parseSalary } from '../core/salaryParser';
import { validateAndNormalizeUrl } from '../core/urlNormalizer';
import type { AdapterContext } from './types';

const TECH_PATTERNS: [string, RegExp][] = [
  ['TypeScript', /\btypescript\b/i],
  ['JavaScript', /\bjavascript\b/i],
  ['Python', /\bpython\b/i],
  ['Java', /\bjava\b(?!script)/i],
  ['Go', /\b(?:golang|go)\b/],
  ['C++', /\bc\+\+/i],
  ['C#', /\bc#/i],
  ['Rust', /\brust\b/i],
  ['React', /\breact(?:\.js)?\b/i],
  ['Node.js', /\bnode(?:\.js)?\b/i],
  ['SQL', /\b(?:sql|postgresql|mysql|sqlite)\b/i],
  ['AWS', /\baws\b/i],
  ['GCP', /\b(?:gcp|google\s+cloud)\b/i],
  ['Azure', /\bazure\b/i],
  ['Docker', /\bdocker\b/i],
  ['Kubernetes', /\bkubernetes\b/i],
];

function decodeEscapedHtmlIfNeeded(raw: string): string {
  if (!raw) return '';
  if (!/<[a-z][\s\S]*>/i.test(raw) && /&(?:lt|gt|quot|amp|#39|#x27);/i.test(raw)) {
    return cheerio.load(raw).text();
  }
  return raw;
}

export function stripHtmlToText(htmlOrText: string): string {
  if (!htmlOrText) return '';
  const unescaped = decodeEscapedHtmlIfNeeded(htmlOrText);
  if (!/<[a-z][\s\S]*>/i.test(unescaped)) {
    return unescaped.replace(/\s+/g, ' ').trim();
  }
  const $ = cheerio.load(unescaped);
  $('script, style, noscript').remove();
  return $.text().replace(/\s+/g, ' ').trim();
}

function extractBulletsNearHeading(htmlOrText: string, headingRx: RegExp): string[] {
  if (!htmlOrText) return [];
  const unescaped = decodeEscapedHtmlIfNeeded(htmlOrText);
  if (/<li\b/i.test(unescaped)) {
    const $ = cheerio.load(unescaped);
    const items: string[] = [];
    $('h1, h2, h3, h4, p, strong, b').each((_, el) => {
      const txt = $(el).text().trim();
      if (headingRx.test(txt)) {
        const nextList = $(el).nextAll('ul, ol').first();
        nextList.find('li').each((__, li) => {
          const liTxt = $(li).text().trim();
          if (liTxt) items.push(liTxt);
        });
      }
    });
    if (items.length > 0) return items.slice(0, 12);
  }
  return [];
}

function detectTechnologies(text: string): string[] {
  const found: string[] = [];
  for (const [name, rx] of TECH_PATTERNS) {
    if (rx.test(text)) found.push(name);
  }
  return found;
}

export interface RawListingCandidate {
  sourceId: string;
  externalJobId: string | null;
  structuredId?: string | null;
  rawUrl: string;
  applicationUrl?: string | null;
  titleRaw: string;
  companyName: string;
  rawLocation: string | null;
  workplaceHint?: string | null;
  lat?: number | null;
  lon?: number | null;
  descriptionHtmlOrText: string;
  employmentTypeRaw?: string | null;
  seniorityRaw?: string | null;
  salaryRaw?: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string | null;
  salaryPeriod?: 'annual' | 'hourly' | 'monthly' | null;
  postedAtRaw?: unknown;
  closingAtRaw?: unknown;
  provenanceSource: 'ats_api' | 'json_ld' | 'visible_dom';
}

export function buildNormalizedJob(
  candidate: RawListingCandidate,
  ctx: AdapterContext,
): { job: DiscoveredJob | null; titleMatched: boolean; geoMatched: boolean; quarantineReason?: string } {
  const titleCheck = ctx.matchTitle(candidate.titleRaw);
  if (!titleCheck.matched) {
    return { job: null, titleMatched: false, geoMatched: false };
  }

  const urlCheck = validateAndNormalizeUrl(candidate.rawUrl);
  if (!urlCheck.valid || !urlCheck.normalizedUrl) {
    return {
      job: null,
      titleMatched: true,
      geoMatched: false,
      quarantineReason: `Invalid listing URL (${urlCheck.reasonCode}): ${candidate.rawUrl}`,
    };
  }

  const appUrlCheck = candidate.applicationUrl
    ? validateAndNormalizeUrl(candidate.applicationUrl)
    : null;

  const descriptionFull = stripHtmlToText(candidate.descriptionHtmlOrText);
  const descriptionHash = createHash('sha256')
    .update(descriptionFull || `${candidate.companyName}:${candidate.titleRaw}`)
    .digest('hex');

  const location = evaluateJobLocation(
    {
      rawLocation: candidate.rawLocation,
      descriptionText: descriptionFull,
      lat: candidate.lat,
      lon: candidate.lon,
      workplaceHint: candidate.workplaceHint,
    },
    ctx.geoConfig,
  );

  // Include Tier 1, Tier 2, Tier 3, Remote Eligible, AND keep ambiguous flagged if explicitly desired?
  // Per §8.8.C: store Tier 1, Tier 2, Tier 3, Remote Eligible; reject Outside Scope; store Tier 3 separately.
  const geoMatched =
    location.geoTier === 'tier_1' ||
    location.geoTier === 'tier_2' ||
    location.geoTier === 'tier_3' ||
    location.geoTier === 'remote_eligible';

  if (!geoMatched) {
    return { job: null, titleMatched: true, geoMatched: false };
  }

  const posted = parseSourceDate(candidate.postedAtRaw);
  const closing = parseSourceDate(candidate.closingAtRaw);
  const salary = parseSalary({
    rawText: candidate.salaryRaw ?? descriptionFull.match(/\$[\d,.]+k?\s*(?:-|–|—|to)\s*\$?[\d,.]+k?(?:\s*(?:per\s+(?:year|hour|month)|\/\s*(?:yr|hr|mo)))?/i)?.[0] ?? null,
    structuredMin: candidate.salaryMin,
    structuredMax: candidate.salaryMax,
    structuredCurrency: candidate.salaryCurrency,
    structuredPeriod: candidate.salaryPeriod,
  });

  const responsibilities = extractBulletsNearHeading(
    candidate.descriptionHtmlOrText,
    /\b(responsibilities|what you['’]?ll do|the role|your impact)\b/i,
  );
  const qualifications = extractBulletsNearHeading(
    candidate.descriptionHtmlOrText,
    /\b(qualifications|requirements|what we['’]?re looking for|minimum|basic)\b/i,
  );
  const preferredQualifications = extractBulletsNearHeading(
    candidate.descriptionHtmlOrText,
    /\b(preferred|bonus|nice to have|plus)\b/i,
  );
  const technologies = detectTechnologies(descriptionFull);

  const empType = candidate.employmentTypeRaw?.trim() || null;
  const empReason: ReasonCode = empType ? 'published' : 'not_published';

  const seniority = candidate.seniorityRaw?.trim() || 'entry_level_new_grad';
  const seniorityReason: ReasonCode = candidate.seniorityRaw ? 'published' : 'not_published';

  const provenance: FieldProvenance = {
    title: { source: candidate.provenanceSource },
    canonicalUrl: { source: candidate.provenanceSource },
    description: { source: candidate.provenanceSource },
    location: {
      source:
        location.geocodingSource === 'description_secondary_place_seed'
          ? 'description_text'
          : candidate.provenanceSource,
      detail: location.matchedRule,
    },
    postedAt: {
      source: posted.utc ? candidate.provenanceSource : 'unavailable',
      detail: posted.reasonCode,
    },
    salary: {
      source: salary.min !== null ? candidate.provenanceSource : 'unavailable',
      detail: salary.reasonCode,
    },
  };

  const assembled = DiscoveredJobSchema.safeParse({
    sourceId: candidate.sourceId,
    externalJobId: candidate.externalJobId,
    structuredId: candidate.structuredId ?? null,
    rawUrl: candidate.rawUrl,
    canonicalUrl: urlCheck.normalizedUrl,
    applicationUrl: appUrlCheck?.valid ? appUrlCheck.normalizedUrl : null,
    titleRaw: candidate.titleRaw.trim(),
    titleNormalized: titleCheck.normalizedTitle,
    matchedTitleConfigIds: titleCheck.matchedTitleIds,
    companyName: candidate.companyName.trim(),
    descriptionFull,
    descriptionHash,
    responsibilities,
    qualifications,
    preferredQualifications,
    technologies,
    employmentType: empType,
    employmentTypeReasonCode: empReason,
    seniority,
    seniorityReasonCode: seniorityReason,
    salary,
    postedAtUtc: posted.utc,
    postedAtRaw: posted.raw,
    postedAtReasonCode: posted.reasonCode,
    closingAtUtc: closing.utc,
    retrievedAtUtc: ctx.nowUtc,
    status: 'active',
    location,
    provenance,
  });

  if (!assembled.success) {
    return {
      job: null,
      titleMatched: true,
      geoMatched: true,
      quarantineReason: assembled.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
    };
  }

  return { job: assembled.data, titleMatched: true, geoMatched: true };
}
