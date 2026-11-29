import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase } from '../db/database';
import { runMigrations, seedConfigTables } from '../db/migrate';
import { acquireSchedulerLock, releaseSchedulerLock, runSchedulerTick } from './scheduler';
import { BoundedHttpClient } from './httpClient';
import { zonedWallClockToUtc } from '../core/schedulerMath';

function makeFixtureHttpClient() {
  const payload = {
    jobs: [
      {
        id: 1001,
        title: 'Software Engineer - New Grad',
        absolute_url: 'https://stripe.com/jobs/listing/swe-ng/1001',
        location: { name: 'Seattle, WA' },
        content: '<p>Work in Downtown Seattle near Westlake.</p>',
        first_published: '2026-11-28T10:00:00Z',
      },
    ],
  };
  return new BoundedHttpClient({
    defaultMinDelayMs: 0,
    sleepImpl: async () => {},
    fetchImpl: async () =>
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
  });
}

test('Scheduler prevents overlapping locks, executes 4-hour cadence, handles missed run and crash recovery', async () => {
  const db = openDatabase(':memory:');
  runMigrations(db);
  seedConfigTables(db);

  // 1. Lock overlap test
  const t0 = zonedWallClockToUtc(2026, 11, 29, 12, 5);
  assert.equal(acquireSchedulerLock(db, 'owner-A', t0), true);
  assert.equal(acquireSchedulerLock(db, 'owner-B', t0), false);
  releaseSchedulerLock(db, 'owner-A');
  assert.equal(acquireSchedulerLock(db, 'owner-B', t0), true);
  releaseSchedulerLock(db, 'owner-B');

  // 2. First due slot (12:00 PST) runs cleanly
  const tick1 = await runSchedulerTick(db, {
    nowUtc: t0,
    runOverrides: {
      sourceFilterIds: ['BOARD-GH-STRIPE'],
      httpClient: makeFixtureHttpClient(),
      emitNotifications: true,
      dryRun: false,
    },
  });
  assert.equal(tick1.executed, true);
  assert.equal(tick1.reason, 'executed_due_slot');
  assert.equal(tick1.runSummary?.jobsNew, 1);
  assert.equal(tick1.runSummary?.notificationsEmitted, 1);

  // 3. Same slot 10 minutes later is NOT due again
  const tSameSlot = zonedWallClockToUtc(2026, 11, 29, 12, 15);
  const tick2 = await runSchedulerTick(db, {
    nowUtc: tSameSlot,
    runOverrides: { sourceFilterIds: ['BOARD-GH-STRIPE'], httpClient: makeFixtureHttpClient() },
  });
  assert.equal(tick2.executed, false);
  assert.equal(tick2.reason, 'not_due_yet');

  // 4. Next 4-hour slot (16:00 PST) executes and produces 0 duplicate notifications
  const tNextSlot = zonedWallClockToUtc(2026, 11, 29, 16, 1);
  const tick3 = await runSchedulerTick(db, {
    nowUtc: tNextSlot,
    runOverrides: {
      sourceFilterIds: ['BOARD-GH-STRIPE'],
      httpClient: makeFixtureHttpClient(),
      emitNotifications: true,
      dryRun: false,
    },
  });
  assert.equal(tick3.executed, true);
  assert.equal(tick3.runSummary?.jobsNew, 0);
  assert.equal(tick3.runSummary?.notificationsEmitted, 0);

  // 5. Crash/restart recovery: simulate an interrupted 'running' run with partial checkpoint
  db.prepare(
    `INSERT INTO runs (run_id, trigger_type, status, scheduled_slot_la, started_at_utc, checkpoint_json) VALUES ('run-crashed', 'scheduled', 'running', '2026-11-29T20:00_America/Los_Angeles', '2026-11-30T04:00:00Z', ?)`,
  ).run(JSON.stringify({ completedSourceIds: [] }));

  const tRestart = zonedWallClockToUtc(2026, 11, 29, 20, 2);
  const tickRestart = await runSchedulerTick(db, {
    nowUtc: tRestart,
    runOverrides: {
      sourceFilterIds: ['BOARD-GH-STRIPE'],
      httpClient: makeFixtureHttpClient(),
      emitNotifications: true,
      dryRun: false,
    },
  });
  assert.equal(tickRestart.executed, true);
  assert.equal(tickRestart.reason, 'resumed_interrupted_run');
  assert.equal(tickRestart.runSummary?.runId, 'run-crashed');
  assert.equal(tickRestart.runSummary?.notificationsEmitted, 0);
});
