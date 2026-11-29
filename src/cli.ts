import 'dotenv/config';
import { openDatabase } from './db/database';
import { runMigrations, seedConfigTables } from './db/migrate';
import { syncSoundTransitGtfs } from './engine/gtfsSync';
import { executeDiscoveryRun } from './engine/runner';
import { runSchedulerTick, startFourHourSchedulerLoop } from './engine/scheduler';
import { validateSourcesBatch } from './engine/sourceValidator';

async function main() {
  const cmd = process.argv[2] || 'status';
  const db = openDatabase();
  runMigrations(db);
  seedConfigTables(db);

  if (cmd === 'migrate') {
    console.log('Migrations and attachment config seeding completed.');
    return;
  }

  if (cmd === 'sync-gtfs') {
    const report = await syncSoundTransitGtfs(db);
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  if (cmd === 'validate-sources') {
    const limitArg = Number(process.argv[3] || 25);
    const report = await validateSourcesBatch(db, { limit: limitArg, onlyPending: true });
    console.log(JSON.stringify({ validated: report.length, summary: report }, null, 2));
    return;
  }

  if (cmd === 'run-once' || cmd === 'dry-run') {
    const isDry = cmd === 'dry-run' || process.argv.includes('--dry-run');
    const summary = await executeDiscoveryRun(db, {
      triggerType: isDry ? 'dry_run' : 'manual',
      dryRun: isDry,
    });
    console.log(JSON.stringify(summary, null, 2));
    return;
  }

  if (cmd === 'schedule-tick') {
    const tick = await runSchedulerTick(db);
    console.log(JSON.stringify(tick, null, 2));
    return;
  }

  if (cmd === 'schedule-daemon') {
    console.log('Starting 4-hour America/Los_Angeles scheduler daemon...');
    const loop = startFourHourSchedulerLoop(db, 60_000);
    await runSchedulerTick(db);
    process.on('SIGINT', () => {
      loop.stop();
      process.exit(0);
    });
    process.on('SIGTERM', () => {
      loop.stop();
      process.exit(0);
    });
    return;
  }

  // status
  const jobCount = (db.prepare(`SELECT COUNT(*) AS c FROM jobs`).get() as { c: number }).c;
  const sourceCount = (db.prepare(`SELECT COUNT(*) AS c FROM sources`).get() as { c: number }).c;
  const stationCount = (db.prepare(`SELECT COUNT(*) AS c FROM transit_stations WHERE status='open'`).get() as { c: number }).c;
  const lastRun = db.prepare(`SELECT run_id, trigger_type, status, started_at_utc, jobs_new FROM runs ORDER BY started_at_utc DESC LIMIT 1`).get();
  console.log(JSON.stringify({ jobCount, sourceCount, openLinkStations: stationCount, lastRun }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
