import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { openDatabase } from './src/db/database';
import { runMigrations, seedConfigTables } from './src/db/migrate';
import { getNextScheduledRun, SCHEDULE_TIMEZONE, WALL_CLOCK_HOURS } from './src/core/schedulerMath';
import { executeDiscoveryRun } from './src/engine/runner';
import { acquireSchedulerLock, releaseSchedulerLock, startFourHourSchedulerLoop } from './src/engine/scheduler';
import { validateSourcesBatch } from './src/engine/sourceValidator';
import { syncSoundTransitGtfs } from './src/engine/gtfsSync';

const TriggerRunBodySchema = z.object({
  mode: z.enum(['live', 'dry_run']).default('live'),
  maxSources: z.number().int().min(1).max(100).optional(),
});

const ValidateSourcesBodySchema = z.object({
  limit: z.number().int().min(1).max(50).default(15),
  onlyPending: z.boolean().default(true),
});

async function createAppServer() {
  const db = openDatabase();
  runMigrations(db);
  seedConfigTables(db);

  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health & Overview
  app.get('/api/overview', (_req: Request, res: Response) => {
    const jobStats = db
      .prepare(`
        SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN geo_tier = 'tier_1' THEN 1 ELSE 0 END) AS tier1,
          SUM(CASE WHEN geo_tier = 'tier_2' THEN 1 ELSE 0 END) AS tier2,
          SUM(CASE WHEN geo_tier = 'tier_3' THEN 1 ELSE 0 END) AS tier3,
          SUM(CASE WHEN geo_tier = 'remote_eligible' THEN 1 ELSE 0 END) AS remoteEligible,
          SUM(CASE WHEN geo_tier = 'outside_scope' THEN 1 ELSE 0 END) AS outsideScope,
          SUM(CASE WHEN geo_tier = 'ambiguous' THEN 1 ELSE 0 END) AS ambiguousGeo
        FROM jobs
      `)
      .get() as Record<string, number | null>;

    const sourceStats = db
      .prepare(`
        SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN status = 'valid' THEN 1 ELSE 0 END) AS valid,
          SUM(CASE WHEN status = 'invalid' THEN 1 ELSE 0 END) AS invalid,
          SUM(CASE WHEN status = 'rate_limited' THEN 1 ELSE 0 END) AS rateLimited,
          SUM(CASE WHEN status = 'blocked' THEN 1 ELSE 0 END) AS blocked,
          SUM(CASE WHEN status = 'requires_rendering' THEN 1 ELSE 0 END) AS requiresRendering,
          SUM(CASE WHEN status = 'pattern_rule_only' THEN 1 ELSE 0 END) AS patternRuleOnly,
          SUM(CASE WHEN status = 'ambiguous' THEN 1 ELSE 0 END) AS ambiguous,
          SUM(CASE WHEN status = 'pending_validation' THEN 1 ELSE 0 END) AS pendingValidation
        FROM sources
      `)
      .get() as Record<string, number | null>;

    const stationStats = db
      .prepare(`
        SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS openCount,
          MAX(gtfs_feed_version) AS feedVersion,
          MAX(last_verified_at_utc) AS lastVerifiedAtUtc
        FROM transit_stations
      `)
      .get() as Record<string, unknown>;

    const titleCount = (db.prepare(`SELECT COUNT(*) AS c FROM title_configs`).get() as { c: number }).c;
    const lastRun = db
      .prepare(`SELECT * FROM runs ORDER BY started_at_utc DESC LIMIT 1`)
      .get() as Record<string, unknown> | undefined;

    const latestCoverage = lastRun
      ? (db
          .prepare(`
            SELECT
              COUNT(*) AS totalPairs,
              SUM(CASE WHEN status = 'covered' THEN 1 ELSE 0 END) AS coveredPairs
            FROM title_location_coverage
            WHERE run_id = ?
          `)
          .get(String(lastRun.run_id)) as { totalPairs: number; coveredPairs: number | null })
      : { totalPairs: 0, coveredPairs: 0 };

    const activeLock = db
      .prepare(`SELECT owner_id, acquired_at_utc, expires_at_utc FROM scheduler_locks WHERE lock_name = 'job_discovery_run'`)
      .get() as Record<string, unknown> | undefined;

    const now = new Date();
    const nextSlot = getNextScheduledRun(now, SCHEDULE_TIMEZONE);

    res.json({
      candidate: "Mohammad Ra'uf Naser Al Batayneh",
      timezone: SCHEDULE_TIMEZONE,
      wallClockHours: [...WALL_CLOCK_HOURS],
      nextScheduledSlotUtc: nextSlot.slotUtc.toISOString(),
      nextScheduledSlotKey: nextSlot.slotKey,
      schedulerLock: activeLock ?? null,
      jobs: {
        total: jobStats.total ?? 0,
        tier1: jobStats.tier1 ?? 0,
        tier2: jobStats.tier2 ?? 0,
        tier3: jobStats.tier3 ?? 0,
        remoteEligible: jobStats.remoteEligible ?? 0,
        outsideScope: jobStats.outsideScope ?? 0,
        ambiguousGeo: jobStats.ambiguousGeo ?? 0,
      },
      sources: {
        total: sourceStats.total ?? 0,
        valid: sourceStats.valid ?? 0,
        invalid: sourceStats.invalid ?? 0,
        rateLimited: sourceStats.rateLimited ?? 0,
        blocked: sourceStats.blocked ?? 0,
        requiresRendering: sourceStats.requiresRendering ?? 0,
        patternRuleOnly: sourceStats.patternRuleOnly ?? 0,
        ambiguous: sourceStats.ambiguous ?? 0,
        pendingValidation: sourceStats.pendingValidation ?? 0,
      },
      corridor: {
        totalStations: Number(stationStats.total ?? 0),
        openStations: Number(stationStats.openCount ?? 0),
        feedVersion: String(stationStats.feedVersion ?? 'SC-Fall-2026.6'),
        lastVerifiedAtUtc: stationStats.lastVerifiedAtUtc ? String(stationStats.lastVerifiedAtUtc) : null,
      },
      coverage: {
        titleCount,
        totalPairs: latestCoverage.totalPairs ?? 0,
        coveredPairs: latestCoverage.coveredPairs ?? 0,
      },
      lastRun: lastRun ?? null,
    });
  });

  // Jobs list with parameterized filtering
  app.get('/api/jobs', (req: Request, res: Response) => {
    const tier = typeof req.query.tier === 'string' ? req.query.tier : 'in_scope';
    const status = typeof req.query.status === 'string' ? req.query.status : 'all';
    const workplace = typeof req.query.workplace === 'string' ? req.query.workplace : 'all';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const newOnly = req.query.newOnly === 'true';

    const clauses: string[] = [];
    const params: (string | number)[] = [];

    if (tier === 'in_scope') {
      clauses.push(`j.geo_tier IN ('tier_1', 'tier_2', 'tier_3', 'remote_eligible')`);
    } else if (tier !== 'all') {
      clauses.push(`j.geo_tier = ?`);
      params.push(tier);
    }

    if (status !== 'all') {
      clauses.push(`j.status = ?`);
      params.push(status);
    }

    if (workplace !== 'all') {
      clauses.push(`j.workplace_type = ?`);
      params.push(workplace);
    }

    if (q.length > 0) {
      clauses.push(`(LOWER(j.title_raw) LIKE ? OR LOWER(j.company_name) LIKE ? OR LOWER(COALESCE(j.location_raw, '')) LIKE ? OR LOWER(COALESCE(j.nearest_station_name, '')) LIKE ?)`);
      const pat = `%${q.toLowerCase()}%`;
      params.push(pat, pat, pat, pat);
    }

    if (newOnly) {
      clauses.push(`j.first_seen_run_id = (SELECT run_id FROM runs ORDER BY started_at_utc DESC LIMIT 1)`);
    }

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = db
      .prepare(`
        SELECT
          j.id, j.source_id, j.external_job_id, j.canonical_url, j.application_url,
          j.title_raw, j.title_normalized, j.company_name, j.workplace_type,
          j.employment_type, j.seniority, j.salary_raw, j.salary_min, j.salary_max,
          j.salary_currency, j.salary_period, j.salary_reason_code,
          j.posted_at_utc, j.posted_at_raw, j.posted_at_reason_code,
          j.first_seen_at_utc, j.last_seen_at_utc, j.retrieved_at_utc, j.status,
          j.location_raw, j.location_city, j.location_state,
          j.nearest_station_id, j.nearest_station_name, j.straight_line_miles, j.transit_minutes,
          j.geo_tier, j.geo_matched_rule, j.location_verification_status, j.location_verification_reason,
          j.technologies_json, j.first_seen_run_id, j.last_seen_run_id
        FROM jobs j
        ${whereSql}
        ORDER BY
          CASE j.geo_tier
            WHEN 'tier_1' THEN 1
            WHEN 'tier_2' THEN 2
            WHEN 'tier_3' THEN 3
            WHEN 'remote_eligible' THEN 4
            WHEN 'ambiguous' THEN 5
            ELSE 6
          END,
          COALESCE(j.straight_line_miles, 9999) ASC,
          j.first_seen_at_utc DESC
        LIMIT 250
      `)
      .all(...params);

    res.json({ jobs: rows });
  });

  // Single job detail with provenance, observations, dedup decisions
  app.get('/api/jobs/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid job id' });
      return;
    }

    const job = db.prepare(`SELECT * FROM jobs WHERE id = ?`).get(id) as Record<string, unknown> | undefined;
    if (!job) {
      res.status(404).json({ error: 'Job not found' });
      return;
    }

    const observations = db
      .prepare(`SELECT * FROM job_observations WHERE job_id = ? ORDER BY observed_at_utc DESC LIMIT 20`)
      .all(id);
    const dedupDecisions = db
      .prepare(`SELECT * FROM dedup_decisions WHERE job_id = ? ORDER BY created_at_utc DESC LIMIT 20`)
      .all(id);

    res.json({
      job,
      observations,
      dedupDecisions,
    });
  });

  // Sources registry
  app.get('/api/sources', (req: Request, res: Response) => {
    const status = typeof req.query.status === 'string' ? req.query.status : 'all';
    const family = typeof req.query.family === 'string' ? req.query.family : 'all';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const clauses: string[] = [];
    const params: string[] = [];

    if (status !== 'all') {
      clauses.push(`status = ?`);
      params.push(status);
    }
    if (family !== 'all') {
      clauses.push(`source_family = ?`);
      params.push(family);
    }
    if (q.length > 0) {
      clauses.push(`(LOWER(id) LIKE ? OR LOWER(raw_entry) LIKE ? OR LOWER(company_name) LIKE ? OR LOWER(normalized_host) LIKE ?)`);
      const pat = `%${q.toLowerCase()}%`;
      params.push(pat, pat, pat, pat);
    }

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = db
      .prepare(`
        SELECT * FROM sources
        ${whereSql}
        ORDER BY CASE WHEN id LIKE 'BOARD-%' THEN 0 ELSE 1 END, id ASC
        LIMIT 500
      `)
      .all(...params);

    const counts = db
      .prepare(`SELECT status, COUNT(*) AS count FROM sources GROUP BY status`)
      .all() as { status: string; count: number }[];

    res.json({ sources: rows, counts });
  });

  // Sound Transit Corridor & Stations
  app.get('/api/corridor', (_req: Request, res: Response) => {
    const transitConfig = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'config/transit-corridor.json'), 'utf-8'),
    );
    const stations = db
      .prepare(`
        SELECT
          ts.*,
          (
            SELECT COUNT(*) FROM jobs j
            WHERE j.nearest_station_id = ts.station_id
              AND j.geo_tier IN ('tier_1', 'tier_2', 'tier_3')
          ) AS matched_job_count
        FROM transit_stations ts
        ORDER BY
          CASE ts.corridor
            WHEN 'north' THEN 1
            WHEN 'central' THEN 2
            WHEN 'eastside' THEN 3
            ELSE 4
          END,
          ts.lat DESC
      `)
      .all();

    const changelog = db
      .prepare(`SELECT * FROM station_changelog ORDER BY detected_at_utc DESC LIMIT 30`)
      .all();

    res.json({
      thresholds: transitConfig.thresholds,
      municipalities: transitConfig.municipalities,
      seattleNeighborhoods: transitConfig.seattle_neighborhoods,
      eastsideSubareas: transitConfig.eastside_subareas,
      stations,
      changelog,
    });
  });

  // Title configs & coverage matrix
  app.get('/api/coverage', (_req: Request, res: Response) => {
    const titles = db.prepare(`SELECT * FROM title_configs ORDER BY id ASC`).all() as Record<string, unknown>[];
    const exclusionTerms =
      titles.length > 0 ? JSON.parse(String(titles[0].exclusion_terms_json)) : [];

    const lastRun = db
      .prepare(`SELECT run_id, started_at_utc, status FROM runs ORDER BY started_at_utc DESC LIMIT 1`)
      .get() as { run_id: string; started_at_utc: string; status: string } | undefined;

    const matrixSummary = lastRun
      ? db
          .prepare(`
            SELECT
              geo_group_id,
              status,
              COUNT(*) AS title_count,
              MAX(last_attempted_at_utc) AS last_attempted_at_utc
            FROM title_location_coverage
            WHERE run_id = ?
            GROUP BY geo_group_id, status
            ORDER BY geo_group_id ASC
          `)
          .all(lastRun.run_id)
      : [];

    const sampleRows = lastRun
      ? db
          .prepare(`
            SELECT tlc.*, tc.raw_title
            FROM title_location_coverage tlc
            LEFT JOIN title_configs tc ON tc.id = tlc.title_id
            WHERE tlc.run_id = ?
            ORDER BY tlc.title_id ASC, tlc.geo_group_id ASC
            LIMIT 120
          `)
          .all(lastRun.run_id)
      : [];

    res.json({
      titles,
      exclusionTerms,
      lastRun: lastRun ?? null,
      matrixSummary,
      sampleRows,
    });
  });

  // Runs, source results, notifications, quarantine
  app.get('/api/runs', (_req: Request, res: Response) => {
    const runs = db.prepare(`SELECT * FROM runs ORDER BY started_at_utc DESC LIMIT 30`).all();
    const latestRunId = runs.length > 0 ? String((runs[0] as Record<string, unknown>).run_id) : null;

    const latestSourceResults = latestRunId
      ? db
          .prepare(`
            SELECT srr.*, s.company_name, s.entry_url, s.source_family
            FROM source_run_results srr
            LEFT JOIN sources s ON s.id = srr.source_id
            WHERE srr.run_id = ?
            ORDER BY srr.jobs_matched_geo DESC, srr.jobs_found DESC, srr.source_id ASC
          `)
          .all(latestRunId)
      : [];

    const notifications = db
      .prepare(`SELECT * FROM notifications ORDER BY created_at_utc DESC LIMIT 50`)
      .all();

    const quarantine = db
      .prepare(`SELECT * FROM quarantine_records ORDER BY created_at_utc DESC LIMIT 50`)
      .all();

    res.json({
      runs,
      latestSourceResults,
      notifications,
      quarantine,
    });
  });

  // Trigger discovery run (bounded + lock-protected)
  app.post('/api/runs/trigger', async (req: Request, res: Response) => {
    const parsed = TriggerRunBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid trigger parameters', details: parsed.error.flatten() });
      return;
    }

    const ownerId = `api_${randomUUID().slice(0, 8)}`;
    const locked = acquireSchedulerLock(db, ownerId, new Date());
    if (!locked) {
      res.status(409).json({ error: 'Another discovery run already holds the active scheduler lock.' });
      return;
    }

    try {
      const isDry = parsed.data.mode === 'dry_run';
      const summary = await executeDiscoveryRun(db, {
        triggerType: isDry ? 'dry_run' : 'manual',
        dryRun: isDry,
        emitNotifications: !isDry,
        maxSources: parsed.data.maxSources,
      });
      res.json({ summary });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: msg });
    } finally {
      releaseSchedulerLock(db, ownerId);
    }
  });

  // Validate a bounded batch of sources
  app.post('/api/sources/validate', async (req: Request, res: Response) => {
    const parsed = ValidateSourcesBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid validation parameters', details: parsed.error.flatten() });
      return;
    }

    try {
      const results = await validateSourcesBatch(db, {
        limit: parsed.data.limit,
        onlyPending: parsed.data.onlyPending,
      });
      res.json({ validatedCount: results.length, results });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: msg });
    }
  });

  // Sync live Sound Transit GTFS feed
  app.post('/api/corridor/sync-gtfs', async (_req: Request, res: Response) => {
    try {
      const report = await syncSoundTransitGtfs(db);
      res.json({ report });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: msg });
    }
  });

  // Vite dev middleware or production static assets
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || (process.env.APP_URL || process.env.PORT ? '0.0.0.0' : '127.0.0.1');

  const server = app.listen(port, host, () => {
    console.log(`Puget Corridor Job Discovery running at http://${host}:${port}`);
  });

  const enableBgScheduler = process.env.ENABLE_BACKGROUND_SCHEDULER === 'true';
  const schedulerLoop = enableBgScheduler ? startFourHourSchedulerLoop(db, 60_000) : null;

  const shutdown = () => {
    schedulerLoop?.stop();
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

createAppServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
