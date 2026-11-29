/**
 * Fixed 4-hour local wall-clock schedule in America/Los_Angeles:
 * 00:00, 04:00, 08:00, 12:00, 16:00, 20:00 America/Los_Angeles.
 * Handles Spring-Forward (23h day) and Fall-Back (25h day) DST transitions cleanly
 * by converting exact local wall-clock slots via Intl.DateTimeFormat.
 */

export const SCHEDULE_TIMEZONE = 'America/Los_Angeles';
export const WALL_CLOCK_HOURS = [0, 4, 8, 12, 16, 20] as const;

interface LocalParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export function getLocalParts(date: Date, timeZone = SCHEDULE_TIMEZONE): LocalParts {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts = fmt.formatToParts(date);
  const map: Record<string, number> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = Number(p.value);
  }
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour === 24 ? 0 : map.hour,
    minute: map.minute,
    second: map.second,
  };
}

/**
 * Resolves a local wall-clock YYYY-MM-DD HH:00:00 in America/Los_Angeles to an exact UTC Date.
 */
export function zonedWallClockToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute = 0,
  timeZone = SCHEDULE_TIMEZONE,
): Date {
  // Initial UTC guess (PST is UTC-8, PDT is UTC-7)
  let guessMs = Date.UTC(year, month - 1, day, hour + 8, minute, 0, 0);
  for (let i = 0; i < 3; i++) {
    const p = getLocalParts(new Date(guessMs), timeZone);
    const desiredAsUtc = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
    const actualAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, 0, 0);
    const diff = desiredAsUtc - actualAsUtc;
    if (diff === 0) break;
    guessMs += diff;
  }
  return new Date(guessMs);
}

export function formatSlotKey(date: Date, timeZone = SCHEDULE_TIMEZONE): string {
  const p = getLocalParts(date, timeZone);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}_${timeZone}`;
}

export function getNextScheduledRun(fromUtc: Date, timeZone = SCHEDULE_TIMEZONE): {
  slotUtc: Date;
  slotKey: string;
} {
  const p = getLocalParts(fromUtc, timeZone);
  // Check today's remaining 4-hour wall-clock slots, then tomorrow's 00:00
  for (const h of WALL_CLOCK_HOURS) {
    const candidate = zonedWallClockToUtc(p.year, p.month, p.day, h, 0, timeZone);
    if (candidate.getTime() > fromUtc.getTime()) {
      return { slotUtc: candidate, slotKey: formatSlotKey(candidate, timeZone) };
    }
  }
  const tomorrowGuess = new Date(Date.UTC(p.year, p.month - 1, p.day + 1, 12, 0, 0));
  const tp = getLocalParts(tomorrowGuess, timeZone);
  const nextDaySlot = zonedWallClockToUtc(tp.year, tp.month, tp.day, 0, 0, timeZone);
  return { slotUtc: nextDaySlot, slotKey: formatSlotKey(nextDaySlot, timeZone) };
}

export function getCurrentOrMostRecentSlot(atUtc: Date, timeZone = SCHEDULE_TIMEZONE): {
  slotUtc: Date;
  slotKey: string;
} {
  const p = getLocalParts(atUtc, timeZone);
  for (let i = WALL_CLOCK_HOURS.length - 1; i >= 0; i--) {
    const candidate = zonedWallClockToUtc(p.year, p.month, p.day, WALL_CLOCK_HOURS[i], 0, timeZone);
    if (candidate.getTime() <= atUtc.getTime()) {
      return { slotUtc: candidate, slotKey: formatSlotKey(candidate, timeZone) };
    }
  }
  const yesterdayGuess = new Date(Date.UTC(p.year, p.month - 1, p.day - 1, 12, 0, 0));
  const yp = getLocalParts(yesterdayGuess, timeZone);
  const prevSlot = zonedWallClockToUtc(yp.year, yp.month, yp.day, 20, 0, timeZone);
  return { slotUtc: prevSlot, slotKey: formatSlotKey(prevSlot, timeZone) };
}

/**
 * Missed-run policy: if at least one scheduled 4-hour slot passed since lastCompletedSlotUtc
 * and the current most-recent slot has not been executed yet, return missed=true so the
 * scheduler executes immediately once for the latest slot and then aligns to the next 4h wall clock.
 */
export function evaluateMissedRun(
  nowUtc: Date,
  lastExecutedSlotKey: string | null,
  timeZone = SCHEDULE_TIMEZONE,
): { dueNow: boolean; dueSlotKey: string; nextSlotUtc: Date; nextSlotKey: string } {
  const recent = getCurrentOrMostRecentSlot(nowUtc, timeZone);
  const next = getNextScheduledRun(nowUtc, timeZone);
  const dueNow = lastExecutedSlotKey !== recent.slotKey;
  return {
    dueNow,
    dueSlotKey: recent.slotKey,
    nextSlotUtc: next.slotUtc,
    nextSlotKey: next.slotKey,
  };
}
