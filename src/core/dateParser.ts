import type { ReasonCode } from './contracts';

export interface ParsedDateResult {
  utc: string | null;
  raw: string | null;
  reasonCode: ReasonCode;
}

/**
 * Parses source-published date values into normalized UTC ISO-8601 strings.
 * Never fabricates or infers posted_at from first_seen_at.
 */
export function parseSourceDate(input: unknown): ParsedDateResult {
  if (input === null || input === undefined) {
    return { utc: null, raw: null, reasonCode: 'not_published' };
  }

  if (typeof input === 'number' && Number.isFinite(input)) {
    // Support seconds (10 digits) or milliseconds (13 digits)
    const ms = input < 1e12 ? input * 1000 : input;
    const d = new Date(ms);
    if (Number.isNaN(d.getTime()) || d.getUTCFullYear() < 2000 || d.getUTCFullYear() > 2100) {
      return { utc: null, raw: String(input), reasonCode: 'parse_failed' };
    }
    return { utc: d.toISOString(), raw: String(input), reasonCode: 'published' };
  }

  if (typeof input !== 'string') {
    return { utc: null, raw: String(input), reasonCode: 'parse_failed' };
  }

  const trimmed = input.trim();
  if (!trimmed || /^(unknown|n\/a|none|null|tbd|-)$/i.test(trimmed)) {
    return { utc: null, raw: trimmed || null, reasonCode: 'not_published' };
  }

  // Reject vague relative strings like "recently" or "open until filled"
  if (/\b(recently|ongoing|rolling|open until|asap)\b/i.test(trimmed)) {
    return { utc: null, raw: trimmed, reasonCode: 'not_published' };
  }

  // Numeric string epoch
  if (/^\d{10,13}$/.test(trimmed)) {
    return parseSourceDate(Number(trimmed));
  }

  // ISO date-only YYYY-MM-DD -> normalize as midnight UTC explicitly
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const d = new Date(`${trimmed}T00:00:00.000Z`);
    if (Number.isNaN(d.getTime())) {
      return { utc: null, raw: trimmed, reasonCode: 'parse_failed' };
    }
    return { utc: d.toISOString(), raw: trimmed, reasonCode: 'published' };
  }

  const parsed = Date.parse(trimmed);
  if (Number.isNaN(parsed)) {
    return { utc: null, raw: trimmed, reasonCode: 'parse_failed' };
  }

  const d = new Date(parsed);
  if (d.getUTCFullYear() < 2000 || d.getUTCFullYear() > 2100) {
    return { utc: null, raw: trimmed, reasonCode: 'parse_failed' };
  }

  return { utc: d.toISOString(), raw: trimmed, reasonCode: 'published' };
}

export function formatInLosAngeles(utcIso: string | null): string | null {
  if (!utcIso) return null;
  const d = new Date(utcIso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZoneName: 'short',
  }).format(d);
}
