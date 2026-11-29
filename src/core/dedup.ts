import { createHash } from 'node:crypto';
import type { DiscoveredJob } from './contracts';
import { normalizeTitleText } from './titleMatcher';

export interface IdentityTokens {
  sourceExternalKey: string | null;
  canonicalUrl: string;
  structuredKey: string | null;
  fingerprintHash: string;
  primaryIdentityKey: string;
}

/**
 * Computes layered deduplication keys without collapsing distinct roles
 * that merely share a title.
 */
export function computeJobIdentity(job: Pick<
  DiscoveredJob,
  | 'sourceId'
  | 'externalJobId'
  | 'canonicalUrl'
  | 'structuredId'
  | 'companyName'
  | 'titleRaw'
  | 'descriptionHash'
> & { normalizedLocation?: string | null }): IdentityTokens {
  const sourceExternalKey = job.externalJobId
    ? `ext:${job.sourceId}:${job.externalJobId.trim()}`
    : null;

  const structuredKey = job.structuredId ? `struct:${job.structuredId.trim()}` : null;

  const normCompany = job.companyName.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const normTitle = normalizeTitleText(job.titleRaw);
  const normLoc = (job.normalizedLocation ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  const fingerprintInput = `${normCompany}|${normTitle}|${normLoc}|${job.descriptionHash}`;
  const fingerprintHash = createHash('sha256').update(fingerprintInput).digest('hex');

  const primaryIdentityKey =
    sourceExternalKey ?? structuredKey ?? `url:${job.canonicalUrl}`;

  return {
    sourceExternalKey,
    canonicalUrl: job.canonicalUrl,
    structuredKey,
    fingerprintHash,
    primaryIdentityKey,
  };
}

export function makeNotificationIdempotencyKey(jobId: number | string, eventType = 'first_seen'): string {
  return createHash('sha256').update(`${eventType}:${jobId}`).digest('hex');
}
