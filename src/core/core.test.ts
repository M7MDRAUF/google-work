import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { validateAndNormalizeUrl, redactUrlSecrets } from './urlNormalizer';
import { compileTitleMatcher, findSeniorExclusion } from './titleMatcher';
import { parseSourceDate, formatInLosAngeles } from './dateParser';
import { parseSalary } from './salaryParser';
import { classifyHttpResponse } from './contentValidator';
import { computeJobIdentity, makeNotificationIdempotencyKey } from './dedup';
import {
  getNextScheduledRun,
  evaluateMissedRun,
  zonedWallClockToUtc,
} from './schedulerMath';

const intakeConfig = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'config/intake-config.json'), 'utf-8'),
);

test('URL normalization strips tracking params, preserves gh_jid, and blocks SSRF', () => {
  const res = validateAndNormalizeUrl(
    'https://AMPERITY.com/careers/?gh_jid=8301522&utm_source=linkedin&fbclid=xyz123#openpositions',
  );
  assert.equal(res.valid, true);
  assert.equal(res.normalizedUrl, 'https://amperity.com/careers?gh_jid=8301522');
  assert.deepEqual(res.strippedTrackingParams, ['utm_source', 'fbclid']);

  const ssrfLocal = validateAndNormalizeUrl('http://127.0.0.1:8080/admin');
  assert.equal(ssrfLocal.valid, false);
  assert.equal(ssrfLocal.reasonCode, 'ssrf_blocked');

  const ssrfMeta = validateAndNormalizeUrl('http://169.254.169.254/latest/meta-data/');
  assert.equal(ssrfMeta.valid, false);
  assert.equal(ssrfMeta.reasonCode, 'ssrf_blocked');

  const badScheme = validateAndNormalizeUrl('javascript:alert(1)');
  assert.equal(badScheme.valid, false);
  assert.equal(badScheme.reasonCode, 'invalid_url');

  const redacted = redactUrlSecrets('https://example.com/jobs?token=supersecret&q=swe');
  assert.ok(!redacted.includes('supersecret'));
  assert.ok(redacted.includes('q=swe'));
});

test('Title matcher preserves raw titles and handles punctuation, en-dash, hyphen, spacing, and level variants', () => {
  const match = compileTitleMatcher(intakeConfig.titles, intakeConfig.exclusion_terms);

  // Every single raw base title in config must match itself
  for (const t of intakeConfig.titles) {
    const r = match(t.base_title);
    assert.equal(r.matched, true, `Expected raw title "${t.raw_title}" (base: "${t.base_title}") to match`);
  }

  // Punctuation / en-dash / hyphen / spacing variants
  assert.equal(match('Software Engineer – New Grad').matched, true);
  assert.equal(match('Software Engineer - New Grad').matched, true);
  assert.equal(match('Software Engineer, New Grad').matched, true);
  assert.equal(match('Software Engineer (New Grad)').matched, true);
  assert.equal(match('Software Engineer | New Grad').matched, true);
  assert.equal(match('Full Stack Engineer - New Grad').matched, true);
  assert.equal(match('Full-Stack Engineer, New Grad').matched, true);
  assert.equal(match('Fullstack Developer (Junior)').matched, true);
  assert.equal(match('Jr. Full Stack Engineer').matched, true);
  assert.equal(match('Junior Full-Stack Developer').matched, true);
  assert.equal(match('SDE-1').matched, true);
  assert.equal(match('SDE 1').matched, true);
  assert.equal(match('SDE I').matched, true);
  assert.equal(match('Software Engineer Level 1').matched, true);
  assert.equal(match('Frontend Engineer - New Grad').matched, true);
  assert.equal(match('Front-End Engineer - New Grad').matched, true);

  // Raw title must never be overwritten by normalization
  const rawInput = 'Software Engineer – New Grad (2027 Start)';
  const res = match(rawInput);
  assert.equal(res.rawTitle, rawInput);
  assert.equal(res.matched, true);

  // Exclusions: Senior / Staff / Principal / Lead / II / III / Manager rejected
  assert.equal(match('Senior Software Engineer').matched, false);
  assert.equal(match('Software Engineer II').matched, false);
  assert.equal(match('Software Engineer III').matched, false);
  assert.equal(match('Staff Software Engineer').matched, false);
  assert.equal(match('Engineering Manager').matched, false);
  // Entry-level "I" must NOT be rejected by exclusion check
  assert.equal(findSeniorExclusion('Software Engineer I'), null);
  assert.equal(findSeniorExclusion('SDE 1'), null);
});

test('Date parser normalizes valid dates to UTC and preserves missing dates as null', () => {
  const missing = parseSourceDate(null);
  assert.equal(missing.utc, null);
  assert.equal(missing.reasonCode, 'not_published');

  const malformed = parseSourceDate('not-a-real-date');
  assert.equal(malformed.utc, null);
  assert.equal(malformed.reasonCode, 'parse_failed');

  const iso = parseSourceDate('2026-11-28T16:30:00-08:00');
  assert.equal(iso.utc, '2026-11-29T00:30:00.000Z');
  assert.equal(iso.reasonCode, 'published');

  const laDisplay = formatInLosAngeles(iso.utc);
  assert.ok(laDisplay?.includes('11/28/2026'));
});

test('Salary parser extracts defensible ranges and codes missing/malformed honestly', () => {
  const r1 = parseSalary({ rawText: '$120,000 - $155,000 per year' });
  assert.equal(r1.min, 120000);
  assert.equal(r1.max, 155000);
  assert.equal(r1.currency, 'USD');
  assert.equal(r1.period, 'annual');
  assert.equal(r1.reasonCode, 'published');

  const r2 = parseSalary({ rawText: '$45.50 - $55.00/hr' });
  assert.equal(r2.min, 45.5);
  assert.equal(r2.max, 55);
  assert.equal(r2.period, 'hourly');

  const r3 = parseSalary({ rawText: 'Competitive compensation' });
  assert.equal(r3.min, null);
  assert.equal(r3.raw, 'Competitive compensation');
  assert.equal(r3.reasonCode, 'parse_failed');

  const r4 = parseSalary({ rawText: null });
  assert.equal(r4.min, null);
  assert.equal(r4.reasonCode, 'not_published');
});

test('Content validator detects empty HTTP 200, soft 404, homepage redirect, JS shell, expired, bot challenge, and 429', () => {
  assert.equal(
    classifyHttpResponse({
      requestedUrl: 'https://example.com/jobs',
      finalUrl: 'https://example.com/jobs',
      redirectChain: [],
      httpStatus: 200,
      contentType: 'text/html',
      body: '   \n\t  ',
    }).status,
    'empty',
  );

  const soft404 = classifyHttpResponse({
    requestedUrl: 'https://example.com/jobs/123',
    finalUrl: 'https://example.com/jobs/123',
    redirectChain: [],
    httpStatus: 200,
    contentType: 'text/html',
    body: '<html><body><h1>404 - Page Not Found</h1><p>Sorry, this page does not exist.</p></body></html>',
  });
  assert.equal(soft404.status, 'invalid');
  assert.equal(soft404.reasonCode, 'soft_404');

  const homeRedir = classifyHttpResponse({
    requestedUrl: 'https://example.com/careers/job/999',
    finalUrl: 'https://example.com/',
    redirectChain: ['https://example.com/careers/job/999', 'https://example.com/'],
    httpStatus: 200,
    contentType: 'text/html',
    body: '<html><body><h1>Welcome to Example Corp</h1><p>Leading widgets worldwide since 1999.</p></body></html>',
  });
  assert.equal(homeRedir.status, 'invalid');
  assert.equal(homeRedir.reasonCode, 'homepage_redirect');

  const jsShell = classifyHttpResponse({
    requestedUrl: 'https://example.com/careers',
    finalUrl: 'https://example.com/careers',
    redirectChain: [],
    httpStatus: 200,
    contentType: 'text/html',
    body: '<html><body><div id="root"></div><script src="/bundle.js"></script></body></html>',
  });
  assert.equal(jsShell.status, 'requires_rendering');
  assert.equal(jsShell.reasonCode, 'js_shell');

  const expired = classifyHttpResponse({
    requestedUrl: 'https://example.com/jobs/123',
    finalUrl: 'https://example.com/jobs/123',
    redirectChain: [],
    httpStatus: 200,
    contentType: 'text/html',
    body: '<html><body><p>This job is no longer available and the position has been filled.</p></body></html>',
  });
  assert.equal(expired.isExpiredPosting, true);
  assert.equal(expired.reasonCode, 'expired');

  const challenge = classifyHttpResponse({
    requestedUrl: 'https://example.com/jobs',
    finalUrl: 'https://example.com/jobs',
    redirectChain: [],
    httpStatus: 200,
    contentType: 'text/html',
    body: '<html><body><div>Please verify you are human - DataDome captcha</div></body></html>',
  });
  assert.equal(challenge.status, 'blocked');
  assert.equal(challenge.reasonCode, 'bot_challenge');

  const rateLimited = classifyHttpResponse({
    requestedUrl: 'https://example.com/jobs',
    finalUrl: 'https://example.com/jobs',
    redirectChain: [],
    httpStatus: 429,
    contentType: 'text/html',
    body: 'Too Many Requests',
  });
  assert.equal(rateLimited.status, 'rate_limited');
});

test('Identity fingerprint preserves distinct jobs with similar titles', () => {
  const idA = computeJobIdentity({
    sourceId: 'SRC-1',
    externalJobId: 'REQ-100',
    canonicalUrl: 'https://example.com/jobs/100',
    structuredId: null,
    companyName: 'Acme Corp',
    titleRaw: 'Software Engineer - New Grad',
    descriptionHash: 'aaaa1111bbbb2222',
    normalizedLocation: 'Seattle, WA',
  });
  const idB = computeJobIdentity({
    sourceId: 'SRC-1',
    externalJobId: 'REQ-101',
    canonicalUrl: 'https://example.com/jobs/101',
    structuredId: null,
    companyName: 'Acme Corp',
    titleRaw: 'Software Engineer - New Grad',
    descriptionHash: 'aaaa1111bbbb2222',
    normalizedLocation: 'Bellevue, WA',
  });
  assert.notEqual(idA.primaryIdentityKey, idB.primaryIdentityKey);
  assert.notEqual(idA.fingerprintHash, idB.fingerprintHash);
  assert.equal(makeNotificationIdempotencyKey(42), makeNotificationIdempotencyKey(42));
});

test('Scheduler math handles 4-hour cadence, DST spring-forward, DST fall-back, and missed runs', () => {
  // Normal PST day: 2026-11-29 12:15 PST -> next slot 16:00 PST
  const nowPst = zonedWallClockToUtc(2026, 11, 29, 12, 15);
  const next = getNextScheduledRun(nowPst);
  assert.ok(next.slotKey.startsWith('2026-11-29T16:00_America/Los_Angeles'));

  // Spring forward 2026-03-08 (clocks jump 02:00 -> 03:00 PDT): 00:00 PST -> 04:00 PDT is 3 real hours later
  const midnightBeforeSpring = zonedWallClockToUtc(2026, 3, 8, 0, 1);
  const nextSpring = getNextScheduledRun(midnightBeforeSpring);
  assert.ok(nextSpring.slotKey.startsWith('2026-03-08T04:00_America/Los_Angeles'));
  const hoursDeltaSpring = (nextSpring.slotUtc.getTime() - zonedWallClockToUtc(2026, 3, 8, 0, 0).getTime()) / 3600000;
  assert.equal(hoursDeltaSpring, 3);

  // Fall back 2026-11-01 (clocks fall back 02:00 -> 01:00 PST): 00:00 PDT -> 04:00 PST is 5 real hours later
  const midnightBeforeFall = zonedWallClockToUtc(2026, 11, 1, 0, 1);
  const nextFall = getNextScheduledRun(midnightBeforeFall);
  assert.ok(nextFall.slotKey.startsWith('2026-11-01T04:00_America/Los_Angeles'));
  const hoursDeltaFall = (nextFall.slotUtc.getTime() - zonedWallClockToUtc(2026, 11, 1, 0, 0).getTime()) / 3600000;
  assert.equal(hoursDeltaFall, 5);

  // Missed-run evaluation
  const missed = evaluateMissedRun(nowPst, '2026-11-29T08:00_America/Los_Angeles');
  assert.equal(missed.dueNow, true);
  assert.equal(missed.dueSlotKey, '2026-11-29T12:00_America/Los_Angeles');

  const alreadyRan = evaluateMissedRun(nowPst, '2026-11-29T12:00_America/Los_Angeles');
  assert.equal(alreadyRan.dueNow, false);
});
