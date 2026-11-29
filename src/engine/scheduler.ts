import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { withTransaction } from '../db/database';
import {
  evaluateMissedRun,
  SCHEDULE_TIMEZONE,
} from '../core/schedulerMath';
import { executeDiscoveryRun, type RunOptions, type RunSummary } from './runner';

const DEFAULT_LOCK_NAME = 'job_discovery_run';
const LOCK_TTL_MS = 30 * 60 * 1000; // 30 minutes

export function acquireSchedulerLock(
  db: DatabaseSync,
  ownerId: string,
  nowUtc: Date = new Date(),
  lockName = DEFAULT_LOCK_NAME,
): boolean {
  const nowIso = nowUtc.toISOString();
  const expiresIso = new Date(nowUtc.getTime() + LOCK_TTL_MS).toISOString();

  return withTransaction(db, () => {
    const existing = db
      .prepare(`SELECT owner_id, expires_at_utc FROM scheduler_locks WHERE lock_name = ?`)
      .get(lockName) as { owner_id: string; expires_at_utc: string } | undefined;

    if (existing && existing.expires_at_utc > nowIso && existing.owner_id !== ownerId) {
      return false;
    }

    db.prepare(`
      INSERT INTO scheduler_locks (lock_name, owner_id, acquired_at_utc, expires_at_utc, heartbeat_at_utc)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(lock_name) DO UPDATE SET
        owner_id = excluded.owner_id,
        acquired_at_utc = excluded.acquired_at_utc,
        expires_at_utc = excluded.expires_at_utc,
        heartbeat_at_utc = excluded.heartbeat_at_utc
    `).run(lockName, ownerId, nowIso, expiresIso, nowIso);
    return true;
  });
}

export function releaseSchedulerLock(
  db: DatabaseSync,
  ownerId: string,
  lockName = DEFAULT_LOCK_NAME,
): void {
  db.prepare(`DELETE FROM scheduler_locks WHERE lock_name = ? AND owner_id = ?`).run(
    lockName,
    ownerId,
  );
}

export interface SchedulerTickResult {
  executed: boolean;
  reason: 'executed_due_slot' | 'resumed_interrupted_run' | 'locked_overlap_prevented' | 'not_due_yet';
  slotKey: string;
  nextSlotUtc: string;
  nextSlotKey: string;
  runSummary?: RunSummary;
}

export async function runSchedulerTick(
  db: DatabaseSync,
  options: {
    nowUtc?: Date;
    ownerId?: string;
    runOverrides?: Partial<RunOptions>;
  } = {},
): Promise<SchedulerTickResult> {
  const now = options.nowUtc ?? new Date();
  const ownerId = options.ownerId ?? `sched_${randomUUID().slice(0, 8)}`;

  // Find last executed scheduled slot
  const lastRow = db
    .prepare(
      `SELECT scheduled_slot_la FROM runs WHERE scheduled_slot_la IS NOT NULL AND status IN ('completed', 'partial') ORDER BY started_at_utc DESC LIMIT 1`,
    )
    .get() as { scheduled_slot_la: string } | undefined;

  const evalRes = evaluateMissedRun(now, lastRow?.scheduled_slot_la ?? null, SCHEDULE_TIMEZONE);

  // Check if a crashed/interrupted 'running' run exists (no active lock)
  const interruptedRun = db
    .prepare(`SELECT run_id FROM runs WHERE status = 'running' ORDER BY started_at_utc DESC LIMIT 1`)
    .get() as { run_id: string } | undefined;

  if (!interruptedRun && !evalRes.dueNow) {
    return {
      executed: false,
      reason: 'not_due_yet',
      slotKey: evalRes.dueSlotKey,
      nextSlotUtc: evalRes.nextSlotUtc.toISOString(),
      nextSlotKey: evalRes.nextSlotKey,
    };
  }

  const locked = acquireSchedulerLock(db, ownerId, now);
  if (!locked) {
    return {
      executed: false,
      reason: 'locked_overlap_prevented',
      slotKey: evalRes.dueSlotKey,
      nextSlotUtc: evalRes.nextSlotUtc.toISOString(),
      nextSlotKey: evalRes.nextSlotKey,
    };
  }

  try {
    const summary = await executeDiscoveryRun(db, {
      triggerType: 'scheduled',
      scheduledSlotLa: evalRes.dueSlotKey,
      resumeRunId: interruptedRun?.run_id,
      nowUtc: now.toISOString(),
      ...options.runOverrides,
    });

    return {
      executed: true,
      reason: interruptedRun ? 'resumed_interrupted_run' : 'executed_due_slot',
      slotKey: evalRes.dueSlotKey,
      nextSlotUtc: evalRes.nextSlotUtc.toISOString(),
      nextSlotKey: evalRes.nextSlotKey,
      runSummary: summary,
    };
  } finally {
    releaseSchedulerLock(db, ownerId);
  }
}

export function startFourHourSchedulerLoop(
  db: DatabaseSync,
  intervalCheckMs = 60_000,
): { stop: () => void } {
  let stopped = false;
  const tick = async () => {
    if (stopped) return;
    try {
      await runSchedulerTick(db);
    } catch (err) {
      console.error('[scheduler] tick error:', err instanceof Error ? err.message : String(err));
    }
  };
  const timer = setInterval(tick, intervalCheckMs);
  return {
    stop: () => {
      stopped = true;
      clearInterval(timer);
    },
  };
}
