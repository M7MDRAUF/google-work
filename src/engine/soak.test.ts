import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase } from '../db/database';
import { runMigrations, seedConfigTables } from '../db/migrate';
import { executeDiscoveryRun } from './runner';
import { runSchedulerTick } from './scheduler';
import { BoundedHttpClient } from './httpClient';
import { zonedWallClockToUtc } from '../core/schedulerMath';

function makeSoakHttpClient() {
  return new BoundedHttpClient({
    defaultMinDelayMs: 0,
    sleepImpl: async () => {},
    fetchImpl: async (url) => {
      if (url.includes('stripe')) {
        return new Response(
          JSON.stringify({
            jobs: [
              {
                id: 501,
                title: 'Software Engineer - New Grad',
                absolute_url: 'https://stripe.com/jobs/501?utm_source=soak',
                location: { name: 'Seattle, WA' },
                content: '<p>Seattle downtown near Westlake Station. $135,000 - $165,000/yr.</p>',
                first_published: null,
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (url.includes('snowflake')) {
        return new Response(
          JSON.stringify({
            jobs: [
              {
                id: 'ash-502',
                title: 'Full-Stack Engineer, New Grad',
                jobUrl: 'https://jobs.ashbyhq.com/snowflake/ash-502',
                location: 'Bellevue, WA',
                descriptionPlain: 'Located in Downtown Bellevue near Bellevue Downtown Station.',
                publishedAt: '2026-11-28T09:00:00Z',
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      return new Response('Not Found', { status: 404 });
    },
  });
}

test('Shadow and soak validation: dry-run, idempotent rerun, and 2 accelerated 4-hour scheduler cycles', async () => {
  const db = openDatabase(':memory:');
  runMigrations(db);
  seedConfigTables(db);
  const client = makeSoakHttpClient();
  const sources = ['BOARD-GH-STRIPE', 'BOARD-ASHBY-SNOWFLAKE'];

  // Step 1: Dry-run (fetches & stores in seen registry; dry_run channel has delivered_at_utc = NULL)
  const dry = await executeDiscoveryRun(db, {
    triggerType: 'dry_run',
    dryRun: true,
    sourceFilterIds: sources,
    httpClient: client,
  });
  assert.equal(dry.status, 'completed');
  assert.equal(dry.jobsNew, 2);
  assert.equal(dry.coverageRowsWritten, 82 * 11);

  const undeliveredCount = (
    db.prepare(`SELECT COUNT(*) AS c FROM notifications WHERE channel='dry_run' AND delivered_at_utc IS NULL`).get() as { c: number }
  ).c;
  assert.equal(undeliveredCount, 2);

  // Step 2: Identical rerun proves zero duplicate jobs & zero duplicate notifications
  const rerun = await executeDiscoveryRun(db, {
    triggerType: 'manual',
    dryRun: false,
    emitNotifications: true,
    sourceFilterIds: sources,
    httpClient: client,
  });
  assert.equal(rerun.jobsNew, 0);
  assert.equal(rerun.jobsUpdated, 2);
  assert.equal(rerun.notificationsEmitted, 0);

  // Step 3: Two accelerated scheduler cycles (12:00 PST and 16:00 PST)
  const cycle1 = await runSchedulerTick(db, {
    nowUtc: zonedWallClockToUtc(2026, 11, 29, 12, 1),
    runOverrides: { sourceFilterIds: sources, httpClient: client, emitNotifications: true, dryRun: false },
  });
  assert.equal(cycle1.executed, true);
  assert.equal(cycle1.runSummary?.jobsNew, 0);

  const cycle2 = await runSchedulerTick(db, {
    nowUtc: zonedWallClockToUtc(2026, 11, 29, 16, 1),
    runOverrides: { sourceFilterIds: sources, httpClient: client, emitNotifications: true, dryRun: false },
  });
  assert.equal(cycle2.executed, true);
  assert.equal(cycle2.runSummary?.jobsNew, 0);

  // Verify every notification references an existing committed row in jobs
  const orphanNotifs = (
    db.prepare(`SELECT COUNT(*) AS c FROM notifications n LEFT JOIN jobs j ON n.job_id = j.id WHERE j.id IS NULL`).get() as { c: number }
  ).c;
  assert.equal(orphanNotifs, 0);
});
