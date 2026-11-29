import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BoundedHttpClient } from '../engine/httpClient';
import { compileTitleMatcher } from '../core/titleMatcher';
import type { GeoConfig } from '../core/geoCorridor';
import { greenhouseAdapter } from './greenhouseAdapter';
import { leverAdapter } from './leverAdapter';
import { ashbyAdapter } from './ashbyAdapter';
import { smartRecruitersAdapter } from './smartRecruitersAdapter';
import { workdayAdapter } from './workdayAdapter';
import { genericHtmlJsonLdAdapter } from './genericHtmlJsonLdAdapter';
import type { SourceRecord } from './types';

const intake = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'config/intake-config.json'), 'utf-8'),
);
const transit = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'config/transit-corridor.json'), 'utf-8'),
);

const geoConfig: GeoConfig = {
  thresholds: transit.thresholds,
  stations: transit.stations,
  municipalities: transit.municipalities,
  seattleNeighborhoods: transit.seattle_neighborhoods,
  eastsideSubareas: transit.eastside_subareas,
  vagueLocations: transit.vague_locations,
};
const matchTitle = compileTitleMatcher(intake.titles, intake.exclusion_terms);

function makeSource(overrides: Partial<SourceRecord>): SourceRecord {
  return {
    id: 'TEST-SRC',
    raw_entry: 'example.com',
    normalized_host: 'example.com',
    entry_url: 'https://example.com/jobs',
    company_name: 'Example Corp',
    source_family: 'generic_html_jsonld',
    request_mode: 'direct_http',
    disposition: 'active_source_host',
    status: 'valid',
    etag: null,
    last_modified: null,
    historical_job_count: 0,
    ...overrides,
  };
}

test('Golden fixtures: Greenhouse, Lever, Ashby, and Multi-JSON-LD extraction with provenance', async () => {
  const ghPayload = {
    jobs: [
      {
        id: 8301522,
        internal_job_id: 5001,
        title: 'Software Engineer – New Grad',
        absolute_url: 'https://amperity.com/careers?gh_jid=8301522&utm_source=board',
        location: { name: 'Greater Seattle Area' },
        content:
          '<p>Join our team in Downtown Seattle near Westlake Station.</p><h3>Responsibilities</h3><ul><li>Build TypeScript services</li></ul><p>Compensation: $125,000 - $155,000 per year.</p>',
        first_published: null,
      },
      {
        id: 8301599,
        title: 'Senior Staff Engineer',
        absolute_url: 'https://amperity.com/careers?gh_jid=8301599',
        location: { name: 'Seattle, WA' },
        content: '<p>Senior role</p>',
      },
    ],
  };

  const ghClient = new BoundedHttpClient({
    defaultMinDelayMs: 0,
    sleepImpl: async () => {},
    fetchImpl: async () =>
      new Response(JSON.stringify(ghPayload), {
        status: 200,
        headers: { 'content-type': 'application/json', etag: '"v1"' },
      }),
  });

  const ghRes = await greenhouseAdapter.fetchAndExtract(
    makeSource({
      id: 'BOARD-GH-AMPERITY',
      entry_url: 'https://boards-api.greenhouse.io/v1/boards/amperity/jobs?content=true',
      company_name: 'Amperity',
    }),
    { httpClient: ghClient, geoConfig, matchTitle, nowUtc: '2026-11-29T20:00:00.000Z' },
  );

  assert.equal(ghRes.status, 'valid');
  assert.equal(ghRes.discoveredJobs.length, 1);
  const ghJob = ghRes.discoveredJobs[0];
  assert.equal(ghJob.titleRaw, 'Software Engineer – New Grad');
  assert.equal(ghJob.canonicalUrl, 'https://amperity.com/careers?gh_jid=8301522');
  assert.equal(ghJob.location.geoTier, 'tier_1');
  assert.equal(ghJob.location.geocodingSource, 'description_secondary_place_seed');
  assert.equal(ghJob.postedAtUtc, null);
  assert.equal(ghJob.postedAtReasonCode, 'not_published');
  assert.equal(ghJob.salary.min, 125000);
  assert.equal(ghJob.salary.max, 155000);
  assert.deepEqual(ghJob.technologies, ['TypeScript']);

  // Lever fixture
  const leverClient = new BoundedHttpClient({
    defaultMinDelayMs: 0,
    sleepImpl: async () => {},
    fetchImpl: async () =>
      new Response(
        JSON.stringify([
          {
            id: 'lev-1',
            text: 'Full-Stack Engineer, New Grad',
            hostedUrl: 'https://jobs.lever.co/example/lev-1',
            categories: { location: 'BelRed, Bellevue, WA', commitment: 'Full-time' },
            descriptionPlain: 'Build React and Python apps.',
            createdAt: 1795900000000,
          },
        ]),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
  });
  const levRes = await leverAdapter.fetchAndExtract(
    makeSource({ id: 'SRC-LEVER', entry_url: 'https://api.lever.co/v0/postings/example?mode=json' }),
    { httpClient: leverClient, geoConfig, matchTitle, nowUtc: '2026-11-29T20:00:00.000Z' },
  );
  assert.equal(levRes.discoveredJobs.length, 1);
  assert.equal(levRes.discoveredJobs[0].location.nearestStationId, 'E23');
  assert.ok(levRes.discoveredJobs[0].postedAtUtc);

  // Ashby fixture
  const ashbyClient = new BoundedHttpClient({
    defaultMinDelayMs: 0,
    sleepImpl: async () => {},
    fetchImpl: async () =>
      new Response(
        JSON.stringify({
          jobs: [
            {
              id: 'ash-1',
              title: 'Software Engineer I',
              jobUrl: 'https://jobs.ashbyhq.com/snowflake/ash-1',
              location: 'Bellevue, WA',
              workplaceType: 'Hybrid',
              descriptionPlain: 'Cloud data engineering in Downtown Bellevue.',
              compensation: { compensationTierSummary: '$140,000 - $175,000' },
              publishedAt: '2026-11-20T12:00:00Z',
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
  });
  const ashRes = await ashbyAdapter.fetchAndExtract(
    makeSource({ id: 'SRC-ASHBY', entry_url: 'https://api.ashbyhq.com/posting-api/job-board/snowflake' }),
    { httpClient: ashbyClient, geoConfig, matchTitle, nowUtc: '2026-11-29T20:00:00.000Z' },
  );
  assert.equal(ashRes.discoveredJobs.length, 1);
  assert.equal(ashRes.discoveredJobs[0].salary.min, 140000);

  // Multi-object JSON-LD fixture
  const multiJsonLdHtml = `
    <html><head>
      <script type="application/ld+json">
        [
          {
            "@type": "JobPosting",
            "title": "Junior Software Engineer",
            "url": "https://careers.example.com/jobs/101",
            "datePosted": "bad-date-format",
            "jobLocation": {"@type": "Place", "address": {"addressLocality": "Redmond", "addressRegion": "WA"}},
            "description": "Work near Redmond Technology station."
          },
          {
            "@type": "JobPosting",
            "title": "Associate Full Stack Engineer",
            "url": "https://careers.example.com/jobs/102",
            "datePosted": "2026-11-15",
            "jobLocation": {"@type": "Place", "address": {"addressLocality": "Seattle", "addressRegion": "WA"}},
            "description": "SODO campus."
          }
        ]
      </script>
    </head><body><h1>Careers</h1></body></html>
  `;
  const htmlClient = new BoundedHttpClient({
    defaultMinDelayMs: 0,
    sleepImpl: async () => {},
    fetchImpl: async () => new Response(multiJsonLdHtml, { status: 200, headers: { 'content-type': 'text/html' } }),
  });
  const htmlRes = await genericHtmlJsonLdAdapter.fetchAndExtract(
    makeSource({ id: 'SRC-HTML', entry_url: 'https://careers.example.com/jobs' }),
    { httpClient: htmlClient, geoConfig, matchTitle, nowUtc: '2026-11-29T20:00:00.000Z' },
  );
  assert.equal(htmlRes.discoveredJobs.length, 2);
  assert.equal(htmlRes.discoveredJobs[0].postedAtUtc, null);
  assert.equal(htmlRes.discoveredJobs[0].postedAtReasonCode, 'parse_failed');
  assert.equal(htmlRes.discoveredJobs[1].postedAtUtc, '2026-11-15T00:00:00.000Z');
});

test('Adversarial: 429 Retry-After, 503 retry, Workday challenge, suspicious zero-result flag, and pagination guard', async () => {
  // 429 with Retry-After: 120 -> does not loop forever, preserves rate_limited
  const rateClient = new BoundedHttpClient({
    defaultMinDelayMs: 0,
    sleepImpl: async () => {},
    fetchImpl: async () =>
      new Response('Too Many Requests', { status: 429, headers: { 'Retry-After': '120' } }),
  });
  const wdRes = await workdayAdapter.fetchAndExtract(
    makeSource({
      id: 'SRC-WD',
      entry_url: 'https://remitly.wd5.myworkdayjobs.com/wday/cxs/remitly/Remitly/jobs',
      source_family: 'workday_tenant',
    }),
    { httpClient: rateClient, geoConfig, matchTitle, nowUtc: '2026-11-29T20:00:00.000Z' },
  );
  assert.equal(wdRes.status, 'rate_limited');
  assert.equal(wdRes.httpStatus, 429);

  // 503 transient failure recovers on retry
  let calls503 = 0;
  const retryClient = new BoundedHttpClient({
    defaultMinDelayMs: 0,
    sleepImpl: async () => {},
    fetchImpl: async () => {
      calls503++;
      if (calls503 === 1) return new Response('Unavailable', { status: 503, headers: { 'Retry-After': '1' } });
      return new Response(JSON.stringify({ jobs: [] }), { status: 200, headers: { 'content-type': 'application/json' } });
    },
  });
  const ghZero = await greenhouseAdapter.fetchAndExtract(
    makeSource({
      id: 'SRC-GH-HIST',
      entry_url: 'https://boards-api.greenhouse.io/v1/boards/demo/jobs',
      historical_job_count: 15,
    }),
    { httpClient: retryClient, geoConfig, matchTitle, nowUtc: '2026-11-29T20:00:00.000Z' },
  );
  assert.equal(calls503, 2);
  // Sudden zero jobs after historical > 0 -> flagged suspicious!
  assert.equal(ghZero.suspiciousZeroFlag, true);

  // SmartRecruiters pagination stops safely within maxPages even if API repeats full page
  let srCalls = 0;
  const srClient = new BoundedHttpClient({
    defaultMinDelayMs: 0,
    sleepImpl: async () => {},
    fetchImpl: async () => {
      srCalls++;
      return new Response(
        JSON.stringify({
          totalFound: 9999,
          content: Array.from({ length: 100 }, (_, idx) => ({
            id: `sr-${srCalls}-${idx}`,
            name: 'Software Engineer - New Grad',
            ref: `https://api.smartrecruiters.com/v1/companies/Demo/postings/sr-${srCalls}-${idx}`,
            location: { city: 'Seattle', region: 'WA', country: 'US' },
          })),
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    },
  });
  const srRes = await smartRecruitersAdapter.fetchAndExtract(
    makeSource({ id: 'SRC-SR', entry_url: 'https://api.smartrecruiters.com/v1/companies/Demo/postings' }),
    { httpClient: srClient, geoConfig, matchTitle, nowUtc: '2026-11-29T20:00:00.000Z' },
  );
  assert.equal(srCalls, 5);
  assert.equal(srRes.jobsFoundTotal, 500);
});
