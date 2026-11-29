import type { ExtractedSalary } from './contracts';

function parseMoneyToken(token: string): number | null {
  const clean = token.replace(/[$,\s]/g, '').toLowerCase();
  const kMatch = /^(\d+(?:\.\d+)?)k$/.exec(clean);
  if (kMatch) {
    return Math.round(Number(kMatch[1]) * 1000);
  }
  const num = Number(clean);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function detectCurrency(text: string, fallback: string | null = null): string | null {
  if (/\bCAD\b|CA\$|C\$/i.test(text)) return 'CAD';
  if (/\bEUR\b|€/.test(text)) return 'EUR';
  if (/\bGBP\b|£/.test(text)) return 'GBP';
  if (/\bUSD\b|\$/.test(text)) return 'USD';
  return fallback;
}

function detectPeriod(
  text: string,
  minVal: number | null,
  fallback: 'annual' | 'hourly' | 'monthly' | null = null,
): 'annual' | 'hourly' | 'monthly' | null {
  if (/\b(per\s+hour|\/\s*hr|\/\s*hour|hourly)\b/i.test(text)) return 'hourly';
  if (/\b(per\s+month|\/\s*mo|\/\s*month|monthly)\b/i.test(text)) return 'monthly';
  if (/\b(per\s+year|\/\s*yr|\/\s*year|annually|annual|base\s+salary)\b/i.test(text)) return 'annual';
  if (fallback) return fallback;
  if (minVal !== null) {
    if (minVal >= 20000) return 'annual';
    if (minVal >= 12 && minVal <= 300) return 'hourly';
  }
  return null;
}

export function parseSalary(options: {
  rawText?: string | null;
  structuredMin?: number | null;
  structuredMax?: number | null;
  structuredCurrency?: string | null;
  structuredPeriod?: 'annual' | 'hourly' | 'monthly' | null;
}): ExtractedSalary {
  const raw = options.rawText?.trim() || null;

  if (
    options.structuredMin !== undefined &&
    options.structuredMin !== null &&
    Number.isFinite(options.structuredMin) &&
    options.structuredMin > 0
  ) {
    const min = options.structuredMin;
    const max =
      options.structuredMax && Number.isFinite(options.structuredMax) && options.structuredMax >= min
        ? options.structuredMax
        : min;
    const currency = options.structuredCurrency || (raw ? detectCurrency(raw, 'USD') : 'USD');
    const period = options.structuredPeriod || detectPeriod(raw || '', min, 'annual');
    return {
      raw: raw ?? `${currency} ${min.toLocaleString()} - ${max.toLocaleString()}`,
      min,
      max,
      currency,
      period,
      reasonCode: 'published',
    };
  }

  if (!raw) {
    return {
      raw: null,
      min: null,
      max: null,
      currency: null,
      period: null,
      reasonCode: 'not_published',
    };
  }

  // Match salary range like "$120,000 - $165,000", "$120k–$150k", "$45.50 - $60.00 / hr"
  const rangeRegex =
    /(?:US\$|CA\$|C\$|\$|£|€)\s*(\d+(?:,\d{3})*(?:\.\d+)?k?)\s*(?:-|–|—|to)\s*(?:US\$|CA\$|C\$|\$|£|€)?\s*(\d+(?:,\d{3})*(?:\.\d+)?k?)/i;
  const rangeMatch = rangeRegex.exec(raw);
  if (rangeMatch) {
    const min = parseMoneyToken(rangeMatch[1]);
    const max = parseMoneyToken(rangeMatch[2]);
    if (min !== null && max !== null && max >= min) {
      return {
        raw,
        min,
        max,
        currency: detectCurrency(raw, 'USD'),
        period: detectPeriod(raw, min),
        reasonCode: 'published',
      };
    }
  }

  // Single figure like "$135,000 / year" or "$50/hr"
  const singleRegex = /(?:US\$|CA\$|C\$|\$|£|€)\s*(\d+(?:,\d{3})*(?:\.\d+)?k?)/i;
  const singleMatch = singleRegex.exec(raw);
  if (singleMatch) {
    const val = parseMoneyToken(singleMatch[1]);
    if (val !== null) {
      return {
        raw,
        min: val,
        max: val,
        currency: detectCurrency(raw, 'USD'),
        period: detectPeriod(raw, val),
        reasonCode: 'published',
      };
    }
  }

  return {
    raw,
    min: null,
    max: null,
    currency: null,
    period: null,
    reasonCode: 'parse_failed',
  };
}
