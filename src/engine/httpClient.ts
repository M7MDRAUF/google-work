import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { redactUrlSecrets, validateAndNormalizeUrl } from '../core/urlNormalizer';

export interface HttpFetchOptions {
  method?: 'GET' | 'HEAD' | 'POST';
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
  maxRedirects?: number;
  maxRetries?: number;
  minDelayMs?: number;
  etag?: string | null;
  lastModified?: string | null;
  captureEvidence?: boolean;
  evidenceTag?: string;
}

export interface HttpFetchResult {
  requestedUrl: string;
  finalUrl: string;
  redirectChain: string[];
  httpStatus: number;
  notModified: boolean;
  contentType: string;
  etag: string | null;
  lastModified: string | null;
  retryAfterSeconds: number | null;
  body: string;
  durationMs: number;
  attempts: number;
  evidencePath: string | null;
  error: string | null;
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

const REDACTED_HEADERS = new Set(['authorization', 'cookie', 'set-cookie', 'x-api-key']);

export function parseRetryAfterHeader(value: string | null, nowMs = Date.now()): number | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) {
    return Math.min(Number(trimmed), 3600);
  }
  const dateMs = Date.parse(trimmed);
  if (!Number.isNaN(dateMs)) {
    return Math.max(0, Math.min(Math.ceil((dateMs - nowMs) / 1000), 3600));
  }
  return null;
}

export function sanitizeHeadersForLog(headers: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(headers)) {
    out[k] = REDACTED_HEADERS.has(k.toLowerCase()) ? '[REDACTED]' : v;
  }
  return out;
}

export class BoundedHttpClient {
  private readonly hostLocks = new Map<string, Promise<void>>();
  private readonly hostLastReqMs = new Map<string, number>();
  private activeGlobal = 0;
  private readonly globalWaiters: (() => void)[] = [];

  constructor(
    private readonly options: {
      globalConcurrency?: number;
      defaultMinDelayMs?: number;
      defaultTimeoutMs?: number;
      evidenceDir?: string;
      fetchImpl?: FetchLike;
      sleepImpl?: (ms: number) => Promise<void>;
    } = {},
  ) {}

  private get fetchFn(): FetchLike {
    return this.options.fetchImpl ?? ((input, init) => fetch(input, init));
  }

  private async sleep(ms: number): Promise<void> {
    if (ms <= 0) return;
    if (this.options.sleepImpl) {
      return this.options.sleepImpl(ms);
    }
    await new Promise((resolve) => setTimeout(resolve, ms));
  }

  private async acquireGlobal(): Promise<void> {
    const cap = this.options.globalConcurrency ?? 4;
    if (this.activeGlobal < cap) {
      this.activeGlobal++;
      return;
    }
    await new Promise<void>((resolve) => {
      this.globalWaiters.push(resolve);
    });
    this.activeGlobal++;
  }

  private releaseGlobal(): void {
    this.activeGlobal = Math.max(0, this.activeGlobal - 1);
    const next = this.globalWaiters.shift();
    if (next) next();
  }

  /**
   * Enforces per-host concurrency = 1 plus polite jittered delay.
   */
  private async withHostSlot<T>(host: string, minDelayMs: number, fn: () => Promise<T>): Promise<T> {
    const prev = this.hostLocks.get(host) ?? Promise.resolve();
    let releaseHost!: () => void;
    const current = new Promise<void>((resolve) => {
      releaseHost = resolve;
    });
    this.hostLocks.set(host, current);

    await prev;
    await this.acquireGlobal();
    try {
      const last = this.hostLastReqMs.get(host) ?? 0;
      const elapsed = Date.now() - last;
      if (elapsed < minDelayMs) {
        const jitter = Math.floor(Math.random() * 75);
        await this.sleep(minDelayMs - elapsed + jitter);
      }
      this.hostLastReqMs.set(host, Date.now());
      return await fn();
    } finally {
      this.releaseGlobal();
      releaseHost();
    }
  }

  private writeEvidence(tag: string, data: Record<string, unknown>): string {
    const dir = path.resolve(
      process.cwd(),
      this.options.evidenceDir || process.env.EVIDENCE_DIR || 'evidence',
    );
    fs.mkdirSync(dir, { recursive: true });
    const safeTag = tag.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 60);
    const hash = createHash('sha256')
      .update(`${tag}:${Date.now()}:${Math.random()}`)
      .digest('hex')
      .slice(0, 10);
    const filePath = path.join(dir, `${safeTag}_${hash}.json`);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    return path.relative(process.cwd(), filePath);
  }

  async fetchBounded(rawUrl: string, opts: HttpFetchOptions = {}): Promise<HttpFetchResult> {
    const started = Date.now();
    const urlCheck = validateAndNormalizeUrl(rawUrl);
    if (!urlCheck.valid || !urlCheck.host) {
      return {
        requestedUrl: rawUrl,
        finalUrl: rawUrl,
        redirectChain: [],
        httpStatus: 0,
        notModified: false,
        contentType: '',
        etag: null,
        lastModified: null,
        retryAfterSeconds: null,
        body: '',
        durationMs: 0,
        attempts: 0,
        evidencePath: null,
        error: urlCheck.error || urlCheck.reasonCode,
      };
    }

    const host = urlCheck.host;
    const minDelay = opts.minDelayMs ?? this.options.defaultMinDelayMs ?? 350;
    const timeoutMs = opts.timeoutMs ?? this.options.defaultTimeoutMs ?? 12000;
    const maxRetries = opts.maxRetries ?? 2;
    const maxRedirects = opts.maxRedirects ?? 5;

    return this.withHostSlot(host, minDelay, async () => {
      let attempts = 0;
      let lastResult: HttpFetchResult | null = null;

      while (attempts <= maxRetries) {
        attempts++;
        try {
          let currentUrl = rawUrl;
          const redirectChain: string[] = [];
          let res: Response | null = null;

          for (let hop = 0; hop <= maxRedirects; hop++) {
            const hopCheck = validateAndNormalizeUrl(currentUrl);
            if (!hopCheck.valid) {
              throw new Error(`Redirect blocked (${hopCheck.reasonCode}): ${redactUrlSecrets(currentUrl)}`);
            }

            const headers: Record<string, string> = {
              'User-Agent': 'PugetCorridorJobDiscovery/1.0 (Local Research; +http://127.0.0.1)',
              Accept: 'application/json, text/html, application/xhtml+xml;q=0.9, */*;q=0.8',
              ...(opts.headers ?? {}),
            };
            if (opts.etag) headers['If-None-Match'] = opts.etag;
            if (opts.lastModified) headers['If-Modified-Since'] = opts.lastModified;

            res = await this.fetchFn(currentUrl, {
              method: opts.method ?? 'GET',
              headers,
              body: opts.body,
              redirect: 'manual',
              signal: AbortSignal.timeout(timeoutMs),
            });

            if (res.status >= 300 && res.status < 400) {
              const loc = res.headers.get('location');
              if (!loc) break;
              const nextUrl = new URL(loc, currentUrl).toString();
              redirectChain.push(nextUrl);
              if (hop === maxRedirects) {
                throw new Error(`Exceeded max redirects (${maxRedirects})`);
              }
              currentUrl = nextUrl;
              continue;
            }
            break;
          }

          if (!res) throw new Error('No HTTP response received');

          const retryAfter = parseRetryAfterHeader(res.headers.get('retry-after'));
          const notModified = res.status === 304;
          const body = notModified || opts.method === 'HEAD' ? '' : await res.text();
          const contentType = res.headers.get('content-type') || '';

          const result: HttpFetchResult = {
            requestedUrl: rawUrl,
            finalUrl: currentUrl,
            redirectChain,
            httpStatus: res.status,
            notModified,
            contentType,
            etag: res.headers.get('etag'),
            lastModified: res.headers.get('last-modified'),
            retryAfterSeconds: retryAfter,
            body,
            durationMs: Date.now() - started,
            attempts,
            evidencePath: null,
            error: null,
          };

          const isRetryableStatus = res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504;
          if (isRetryableStatus && attempts <= maxRetries) {
            // Respect Retry-After if reasonable (<= 5s in bounded run; otherwise preserve rate_limited without sleeping forever)
            if (retryAfter !== null && retryAfter > 5) {
              lastResult = result;
              break;
            }
            const backoffMs =
              retryAfter !== null
                ? retryAfter * 1000
                : Math.min(3000, 350 * 2 ** (attempts - 1)) + Math.floor(Math.random() * 150);
            await this.sleep(backoffMs);
            lastResult = result;
            continue;
          }

          if (opts.captureEvidence) {
            result.evidencePath = this.writeEvidence(opts.evidenceTag || host, {
              requestedUrl: redactUrlSecrets(rawUrl),
              finalUrl: redactUrlSecrets(currentUrl),
              redirectChain: redirectChain.map(redactUrlSecrets),
              httpStatus: result.httpStatus,
              contentType: result.contentType,
              retryAfterSeconds: result.retryAfterSeconds,
              bodyPreview: result.body.slice(0, 2000),
              capturedAtUtc: new Date().toISOString(),
            });
          }

          return result;
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          lastResult = {
            requestedUrl: rawUrl,
            finalUrl: rawUrl,
            redirectChain: [],
            httpStatus: 0,
            notModified: false,
            contentType: '',
            etag: null,
            lastModified: null,
            retryAfterSeconds: null,
            body: '',
            durationMs: Date.now() - started,
            attempts,
            evidencePath: null,
            error: message,
          };
          if (attempts <= maxRetries && !message.includes('ssrf_blocked')) {
            await this.sleep(300 * 2 ** (attempts - 1));
            continue;
          }
          break;
        }
      }

      if (opts.captureEvidence && lastResult) {
        lastResult.evidencePath = this.writeEvidence(opts.evidenceTag || host, {
          requestedUrl: redactUrlSecrets(rawUrl),
          httpStatus: lastResult.httpStatus,
          error: lastResult.error,
          retryAfterSeconds: lastResult.retryAfterSeconds,
          capturedAtUtc: new Date().toISOString(),
        });
      }

      return lastResult!;
    });
  }
}
