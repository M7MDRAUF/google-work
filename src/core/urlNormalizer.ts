import { createHash } from 'node:crypto';
import type { ReasonCode } from './contracts';

const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'fbclid',
  'gclid',
  'msclkid',
  'mc_cid',
  'mc_eid',
  'ref',
  'referer',
  'referrer',
  'source',
  'src',
  'lever-source',
  'lever-origin',
  'gh_src',
  'trk',
  'trkinfo',
  'icid',
  'yclid',
  '_hsenc',
  '_hsmi',
  'ashby_source',
  's',
]);

const SENSITIVE_PARAMS = new Set([
  'token',
  'access_token',
  'auth',
  'apikey',
  'api_key',
  'key',
  'secret',
  'password',
  'passwd',
  'code',
  'session',
  'sessionid',
  'cookie',
  'sig',
  'signature',
]);

export interface NormalizedUrlResult {
  valid: boolean;
  rawUrl: string;
  normalizedUrl: string | null;
  host: string | null;
  urlHash: string | null;
  strippedTrackingParams: string[];
  reasonCode: ReasonCode;
  error?: string;
}

export function isPrivateOrBlockedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (
      a === 127 ||
      a === 10 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }
  if (host.startsWith('fe80:') || host.startsWith('fc00:') || host.startsWith('fd')) {
    return true;
  }
  return false;
}

export function validateAndNormalizeUrl(rawUrl: string): NormalizedUrlResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      valid: false,
      rawUrl,
      normalizedUrl: null,
      host: null,
      urlHash: null,
      strippedTrackingParams: [],
      reasonCode: 'invalid_url',
      error: 'Empty URL',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      rawUrl,
      normalizedUrl: null,
      host: null,
      urlHash: null,
      strippedTrackingParams: [],
      reasonCode: 'invalid_url',
      error: 'Malformed URL syntax',
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      valid: false,
      rawUrl,
      normalizedUrl: null,
      host: null,
      urlHash: null,
      strippedTrackingParams: [],
      reasonCode: 'invalid_url',
      error: `Unsupported scheme: ${parsed.protocol}`,
    };
  }

  if (isPrivateOrBlockedHost(parsed.hostname)) {
    return {
      valid: false,
      rawUrl,
      normalizedUrl: null,
      host: parsed.hostname.toLowerCase(),
      urlHash: null,
      strippedTrackingParams: [],
      reasonCode: 'ssrf_blocked',
      error: `Blocked private/loopback host: ${parsed.hostname}`,
    };
  }

  const stripped: string[] = [];
  const keptPairs: [string, string][] = [];
  parsed.searchParams.forEach((value, key) => {
    const lk = key.toLowerCase();
    if (TRACKING_PARAMS.has(lk) || lk.startsWith('utm_')) {
      stripped.push(key);
    } else {
      keptPairs.push([key, value]);
    }
  });
  keptPairs.sort((a, b) => (a[0] === b[0] ? a[1].localeCompare(b[1]) : a[0].localeCompare(b[0])));

  const rebuilt = new URL(parsed.origin.toLowerCase() + parsed.pathname);
  if (rebuilt.pathname.length > 1 && rebuilt.pathname.endsWith('/')) {
    rebuilt.pathname = rebuilt.pathname.slice(0, -1);
  }
  for (const [k, v] of keptPairs) {
    rebuilt.searchParams.append(k, v);
  }

  const normalizedUrl = rebuilt.toString();
  const urlHash = createHash('sha256').update(normalizedUrl).digest('hex');

  return {
    valid: true,
    rawUrl,
    normalizedUrl,
    host: parsed.hostname.toLowerCase(),
    urlHash,
    strippedTrackingParams: stripped,
    reasonCode: 'verified',
  };
}

export function redactUrlSecrets(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    for (const key of [...parsed.searchParams.keys()]) {
      if (SENSITIVE_PARAMS.has(key.toLowerCase())) {
        parsed.searchParams.set(key, '[REDACTED]');
      }
    }
    return parsed.toString();
  } catch {
    return '[INVALID_URL]';
  }
}
