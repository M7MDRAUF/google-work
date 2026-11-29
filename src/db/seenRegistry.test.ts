import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { openDatabase } from './database';
import { runMigrations, seedConfigTables } from './migrate';
import { upsertSeenJobTransaction } from './seenRegistry';
import type { DiscoveredJob } from '../core/contracts';

function makeSampleJob(overrides: Partial<DiscoveredJob> = {}): DiscoveredJob {
  const desc = 'Build scalable backend services in Seattle near Westlake Station.';
  return {
    sourceId: 'BOARD-GH-STRIPE',
    externalJobId: 'EXT-9001',
    structuredId: 'struct-9001',
    rawUrl: 'https://stripe.com/jobs/listing/software-engineer-new-grad/9001?utm_source=test',
    canonicalUrl: 'https://stripe.com/jobs/listing/software-engineer-new-grad/9001',
    applicationUrl: 'https://stripe.com/jobs/listing/software-engineer-new-grad/9001',
    titleRaw: 'Software Engineer - New Grad',
    titleNormalized: 'software engineer new grad',
    matchedTitleConfigIds: ['TITLE-001'],
    companyName: 'Stripe',
    descriptionFull: desc,
    descriptionHash: createHash('sha256').update(desc).digest('hex'),
    responsibilities: ['Design APIs'],
    qualifications: ['BS in CS'],
    preferredQualifications: [],
    technologies: ['TypeScript'],
    employmentType: 'full_time',
    employmentTypeReasonCode: 'published',
    seniority: 'entry_level',
    seniorityReasonCode: 'published',
    salary: {
      raw: '$130,000 - $160,000',
      min: 130000,
      max: 160000,
      currency: 'USD',
      period: 'annual',
      reasonCode: 'published',
    },
    postedAtUtc: null,
    postedAtRaw: null,
    postedAtReasonCode: 'not_published',
    closingAtUtc: null,
    retrievedAtUtc: '2026-11-29T20:00:00.000Z',
    status: 'active',
    location: {
      rawText: 'Seattle, WA',
      normalizedCity: 'Seattle',
      normalizedState: 'WA',
      postalCode: null,
      country: 'US',
      lat: 47.6115,
      lon: -122.3367,
      geocodingSource: 'header_place_seed',
      geocodingConfidence: 'high',
      nearestStationId: 'C03',
      nearestStationName: 'Westlake',
      straightLineMiles: 0.01,
      transitMinutes: null,
      geoTier: 'tier_1',
      matchedRule: 'municipality_seattle',
      workplaceType: 'hybrid',
      verificationStatus: 'verified',
      verificationReason: 'verified',
    },
    provenance: {
      title: { source: 'ats_api' },
      location: { source: 'ats_api' },
      postedAt: { source: 'unavailable', detail: 'not_published' },
    },
    ...overrides,
  };
}

function createRun(db: ReturnType<typeof openDatabase>, runId: string) {
  db.prepare(
    `INSERT INTO runs (run_id, trigger_type, status, started_at_utc) VALUES (?, 'manual', 'running', ?)`,
  ).run(runId, new Date().toISOString());
}

test('Seen registry enforces transactional seen-before-notify, undated-job behavior, tracking-param dedup, and repost policy', () => {
  const db = openDatabase(':memory:');
  runMigrations(db);
  const seeded = seedConfigTables(db);
  assert.equal(seeded.titlesSeeded, 82);
  assert.equal(seeded.stationsSeeded, 39);
  assert.ok(seeded.sourcesSeeded >= 366);

  createRun(db, 'run-1');
  const first = upsertSeenJobTransaction(db, {
    runId: 'run-1',
    job: makeSampleJob(),
    emitNotification: true,
    dryRun: false,
  });
  assert.equal(first.isNew, true);
  assert.equal(first.outcome, 'inserted_new');
  assert.equal(first.notificationCreated, true);

  // Verify posted_at_utc remained NULL (never fabricated from first_seen_at)
  const stored1 = db.prepare('SELECT * FROM jobs WHERE id = ?').get(first.jobId) as Record<string, unknown>;
  assert.equal(stored1.posted_at_utc, null);
  assert.equal(stored1.posted_at_reason_code, 'not_published');
  assert.equal(stored1.first_seen_at_utc, '2026-11-29T20:00:00.000Z');

  // Run 2: same undated job seen with tracking param variation -> NOT new, NO duplicate notification
  createRun(db, 'run-2');
  const second = upsertSeenJobTransaction(db, {
    runId: 'run-2',
    job: makeSampleJob({
      rawUrl: 'https://stripe.com/jobs/listing/software-engineer-new-grad/9001?fbclid=abc',
      retrievedAtUtc: '2026-11-30T00:00:00.000Z',
    }),
    emitNotification: true,
    dryRun: false,
  });
  assert.equal(second.jobId, first.jobId);
  assert.equal(second.isNew, false);
  assert.equal(second.outcome, 'updated_existing');
  assert.equal(second.notificationCreated, false);

  const stored2 = db.prepare('SELECT * FROM jobs WHERE id = ?').get(first.jobId) as Record<string, unknown>;
  assert.equal(stored2.first_seen_at_utc, '2026-11-29T20:00:00.000Z');
  assert.equal(stored2.last_seen_at_utc, '2026-11-30T00:00:00.000Z');

  const notifCount = db.prepare('SELECT COUNT(*) AS c FROM notifications WHERE job_id = ?').get(first.jobId) as { c: number };
  assert.equal(notifCount.c, 1);

  // Distinct job with same title but different externalJobId & canonical URL must NOT collapse
  const distinctJob = upsertSeenJobTransaction(db, {
    runId: 'run-2',
    job: makeSampleJob({
      externalJobId: 'EXT-9002',
      structuredId: 'struct-9002',
      rawUrl: 'https://stripe.com/jobs/listing/software-engineer-new-grad/9002',
      canonicalUrl: 'https://stripe.com/jobs/listing/software-engineer-new-grad/9002',
    }),
    emitNotification: true,
  });
  assert.notEqual(distinctJob.jobId, first.jobId);
  assert.equal(distinctJob.isNew, true);

  // Repost policy: closed job resurfaces within 30 days -> repost_resurfaced_dup (no notification)
  db.prepare(`UPDATE jobs SET status = 'closed', closed_at_utc = '2026-11-25T00:00:00.000Z' WHERE id = ?`).run(first.jobId);
  createRun(db, 'run-3');
  const repostShort = upsertSeenJobTransaction(db, {
    runId: 'run-3',
    job: makeSampleJob({ retrievedAtUtc: '2026-12-05T00:00:00.000Z' }),
    emitNotification: true,
  });
  assert.equal(repostShort.outcome, 'repost_resurfaced_dup');
  assert.equal(repostShort.notificationCreated, false);

  // Repost policy: closed job resurfaces after >= 30 days -> repost_new_req (notifies once)
  db.prepare(`UPDATE jobs SET status = 'closed', closed_at_utc = '2026-10-01T00:00:00.000Z' WHERE id = ?`).run(first.jobId);
  createRun(db, 'run-4');
  const repostLong = upsertSeenJobTransaction(db, {
    runId: 'run-4',
    job: makeSampleJob({ retrievedAtUtc: '2026-12-10T00:00:00.000Z' }),
    emitNotification: true,
  });
  assert.equal(repostLong.outcome, 'repost_new_req');
  assert.equal(repostLong.notificationCreated, true);
});
