import type { ReasonCode, SourceStatus } from './contracts';

export interface HttpResponseClassificationInput {
  requestedUrl: string;
  finalUrl: string;
  redirectChain: string[];
  httpStatus: number;
  contentType: string;
  body: string;
}

export interface HttpResponseClassification {
  status: SourceStatus;
  reasonCode: ReasonCode;
  reason: string;
  nonWsBytes: number;
  indicators: string[];
  isExpiredPosting: boolean;
}

export function classifyHttpResponse(input: HttpResponseClassificationInput): HttpResponseClassification {
  const nonWsBytes = input.body.replace(/\s+/g, '').length;
  const ct = (input.contentType || '').toLowerCase();
  const bodyLower = input.body.toLowerCase();
  const indicators: string[] = [];

  if (input.httpStatus === 429) {
    return {
      status: 'rate_limited',
      reasonCode: 'rate_limited',
      reason: 'HTTP 429 Too Many Requests',
      nonWsBytes,
      indicators: ['http_429'],
      isExpiredPosting: false,
    };
  }

  if (input.httpStatus === 401 || input.httpStatus === 403 || input.httpStatus === 407) {
    return {
      status: 'blocked',
      reasonCode: 'blocked',
      reason: `Access blocked (HTTP ${input.httpStatus})`,
      nonWsBytes,
      indicators: [`http_${input.httpStatus}`],
      isExpiredPosting: false,
    };
  }

  if (input.httpStatus === 404 || input.httpStatus === 410) {
    return {
      status: 'invalid',
      reasonCode: 'not_found',
      reason: `Resource not found (HTTP ${input.httpStatus})`,
      nonWsBytes,
      indicators: [`http_${input.httpStatus}`],
      isExpiredPosting: input.httpStatus === 410,
    };
  }

  if (input.httpStatus >= 500) {
    return {
      status: 'invalid',
      reasonCode: 'blocked',
      reason: `Upstream server error (HTTP ${input.httpStatus})`,
      nonWsBytes,
      indicators: [`http_${input.httpStatus}`],
      isExpiredPosting: false,
    };
  }

  if (input.httpStatus !== 200) {
    return {
      status: 'ambiguous',
      reasonCode: 'ambiguous',
      reason: `Unexpected HTTP status ${input.httpStatus}`,
      nonWsBytes,
      indicators: [`http_${input.httpStatus}`],
      isExpiredPosting: false,
    };
  }

  // HTTP 200 reached — now perform strict semantic validation
  if (nonWsBytes === 0) {
    return {
      status: 'empty',
      reasonCode: 'empty_body',
      reason: 'HTTP 200 with empty/whitespace-only body',
      nonWsBytes,
      indicators: ['empty_body'],
      isExpiredPosting: false,
    };
  }

  // JSON API responses
  if (ct.includes('application/json') || input.body.trimStart().startsWith('{') || input.body.trimStart().startsWith('[')) {
    try {
      const parsed = JSON.parse(input.body);
      if (Array.isArray(parsed)) {
        if (parsed.length === 0) {
          return {
            status: 'empty',
            reasonCode: 'empty_body',
            reason: 'Valid JSON API returned 0 items',
            nonWsBytes,
            indicators: ['json_array_empty'],
            isExpiredPosting: false,
          };
        }
        return {
          status: 'valid',
          reasonCode: 'verified',
          reason: `Valid JSON array (${parsed.length} items)`,
          nonWsBytes,
          indicators: ['json_array'],
          isExpiredPosting: false,
        };
      }
      if (parsed && typeof parsed === 'object') {
        const obj = parsed as Record<string, unknown>;
        const list = obj.jobs ?? obj.postings ?? obj.jobPostings ?? obj.content;
        if (Array.isArray(list)) {
          return {
            status: list.length > 0 ? 'valid' : 'empty',
            reasonCode: list.length > 0 ? 'verified' : 'empty_body',
            reason: list.length > 0 ? `Valid JSON ATS payload (${list.length} postings)` : 'Valid JSON ATS payload with 0 postings',
            nonWsBytes,
            indicators: ['json_ats_list'],
            isExpiredPosting: false,
          };
        }
        if (obj.error || obj.status === 404) {
          return {
            status: 'invalid',
            reasonCode: 'soft_404',
            reason: 'JSON payload indicates error/not-found',
            nonWsBytes,
            indicators: ['json_error'],
            isExpiredPosting: false,
          };
        }
        return {
          status: 'valid',
          reasonCode: 'verified',
          reason: 'Valid JSON response',
          nonWsBytes,
          indicators: ['json_object'],
          isExpiredPosting: false,
        };
      }
    } catch {
      return {
        status: 'invalid',
        reasonCode: 'parse_failed',
        reason: 'Malformed JSON with application/json content type',
        nonWsBytes,
        indicators: ['malformed_json'],
        isExpiredPosting: false,
      };
    }
  }

  // Bot challenges
  if (
    /cf-browser-verification|challenge-platform|datadome|px-captcha|g-recaptcha|hcaptcha|verify you are human|checking your browser|enable javascript and cookies to continue/i.test(
      bodyLower,
    )
  ) {
    return {
      status: 'blocked',
      reasonCode: 'bot_challenge',
      reason: 'Bot challenge / CAPTCHA interstitial detected',
      nonWsBytes,
      indicators: ['bot_challenge'],
      isExpiredPosting: false,
    };
  }

  // Login walls
  if (
    /(sign in to continue|log in to view|please log in to apply|sso required|member login)/i.test(bodyLower) &&
    !/jobposting/i.test(bodyLower)
  ) {
    return {
      status: 'blocked',
      reasonCode: 'login_wall',
      reason: 'Login / authentication wall detected',
      nonWsBytes,
      indicators: ['login_wall'],
      isExpiredPosting: false,
    };
  }

  // Expired / closed posting detection
  if (
    /(this job is no longer available|this position has been filled|job posting has expired|no longer accepting applications|requisition has been closed)/i.test(
      bodyLower,
    )
  ) {
    return {
      status: 'empty',
      reasonCode: 'expired',
      reason: 'Expired or closed job posting detected',
      nonWsBytes,
      indicators: ['expired_posting'],
      isExpiredPosting: true,
    };
  }

  // Soft 404 detection
  const strippedText = input.body
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const strippedLower = strippedText.toLowerCase();

  if (
    /(404\s*[-:|]?\s*page not found|we couldn['’]t find that page|page you requested could not be found|sorry, this page doesn['’]t exist)/i.test(
      strippedLower,
    )
  ) {
    return {
      status: 'invalid',
      reasonCode: 'soft_404',
      reason: 'HTTP 200 soft-404 page detected',
      nonWsBytes,
      indicators: ['soft_404'],
      isExpiredPosting: false,
    };
  }

  // Consent-only page
  if (
    /(accept all cookies|cookie consent|manage cookie preferences)/i.test(strippedLower) &&
    strippedText.length < 600 &&
    !/(software|engineer|careers|open positions|job)/i.test(strippedLower)
  ) {
    return {
      status: 'blocked',
      reasonCode: 'consent_wall',
      reason: 'Cookie consent wall without job content',
      nonWsBytes,
      indicators: ['consent_wall'],
      isExpiredPosting: false,
    };
  }

  // Redirect to generic homepage when a deep path was requested
  try {
    const reqUrl = new URL(input.requestedUrl);
    const finUrl = new URL(input.finalUrl);
    if (
      reqUrl.pathname.length > 1 &&
      reqUrl.pathname !== '/' &&
      (finUrl.pathname === '/' || finUrl.pathname === '') &&
      !/(open positions|current openings|search jobs|jobposting)/i.test(strippedLower)
    ) {
      return {
        status: 'invalid',
        reasonCode: 'homepage_redirect',
        reason: `Deep URL redirected to generic homepage (${finUrl.toString()})`,
        nonWsBytes,
        indicators: ['homepage_redirect'],
        isExpiredPosting: false,
      };
    }
  } catch {
    // ignore URL parse error here
  }

  // Empty JS shell detection (e.g., React/Next/Angular root with minimal visible text and no JSON-LD)
  const hasJsonLdJob = /"@type"\s*:\s*"JobPosting"/i.test(input.body);
  if (hasJsonLdJob) indicators.push('json_ld_job_posting');

  const hasJobKeywords = /\b(software engineer|careers|open positions|job openings|apply now|requisition|greenhouse|lever|ashby|workday)\b/i.test(
    strippedLower,
  );
  if (hasJobKeywords) indicators.push('job_keywords');

  const looksLikeSpaShell =
    /<div\s+id=["'](?:root|app|__next)["'][^>]*>\s*<\/div>/i.test(input.body) ||
    /enable javascript to run this app/i.test(strippedLower);

  if ((looksLikeSpaShell || strippedText.length < 180) && !hasJsonLdJob && !hasJobKeywords) {
    return {
      status: 'requires_rendering',
      reasonCode: 'js_shell',
      reason: 'Empty or minimal JavaScript shell without rendered job content',
      nonWsBytes,
      indicators: ['js_shell'],
      isExpiredPosting: false,
    };
  }

  if (hasJsonLdJob || hasJobKeywords) {
    return {
      status: 'valid',
      reasonCode: 'verified',
      reason: 'Semantic job/career content verified',
      nonWsBytes,
      indicators,
      isExpiredPosting: false,
    };
  }

  return {
    status: 'ambiguous',
    reasonCode: 'ambiguous',
    reason: 'HTTP 200 returned HTML without clear job indicators',
    nonWsBytes,
    indicators: ['no_job_indicators'],
    isExpiredPosting: false,
  };
}
