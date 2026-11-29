import { inflateRawSync } from 'node:zlib';
import type { DatabaseSync } from 'node:sqlite';
import { validateAndNormalizeUrl } from '../core/urlNormalizer';

export interface GtfsSyncReport {
  feedVersion: string;
  validFrom: string;
  validTo: string;
  stationsUpserted: number;
  changesDetected: number;
  source: 'live_gtfs' | 'cached_config';
}

/**
 * Minimal pure-Node ZIP central-directory reader using zlib.inflateRawSync.
 * Avoids external archive dependencies while parsing official Sound Transit GTFS feeds.
 */
export function extractZipFiles(zipBuffer: Buffer): Map<string, string> {
  const files = new Map<string, string>();
  // Locate End of Central Directory (0x06054b50)
  let eocdOffset = -1;
  for (let i = zipBuffer.length - 22; i >= Math.max(0, zipBuffer.length - 65557); i--) {
    if (zipBuffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Invalid ZIP: EOCD signature not found');
  }

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  let cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);

  for (let entryIdx = 0; entryIdx < totalEntries; entryIdx++) {
    if (zipBuffer.readUInt32LE(cdOffset) !== 0x02014b50) {
      throw new Error('Invalid ZIP: central directory header mismatch');
    }
    const compressionMethod = zipBuffer.readUInt16LE(cdOffset + 10);
    const compressedSize = zipBuffer.readUInt32LE(cdOffset + 20);
    const fileNameLen = zipBuffer.readUInt16LE(cdOffset + 28);
    const extraLen = zipBuffer.readUInt16LE(cdOffset + 30);
    const commentLen = zipBuffer.readUInt16LE(cdOffset + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(cdOffset + 42);
    const fileName = zipBuffer.toString('utf-8', cdOffset + 46, cdOffset + 46 + fileNameLen);

    if (zipBuffer.readUInt32LE(localHeaderOffset) === 0x04034b50) {
      const localNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
      const localExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const compressedSlice = zipBuffer.subarray(dataStart, dataStart + compressedSize);
      if (compressionMethod === 0) {
        files.set(fileName, compressedSlice.toString('utf-8'));
      } else if (compressionMethod === 8) {
        files.set(fileName, inflateRawSync(compressedSlice).toString('utf-8'));
      }
    }

    cdOffset += 46 + fileNameLen + extraLen + commentLen;
  }

  return files;
}

export function parseCsv(csvText: string): Record<string, string>[] {
  const clean = csvText.replace(/^\uFEFF/, '');
  const lines: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === '"') {
      if (inQuotes && clean[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && clean[i + 1] === '\n') i++;
      if (current.length > 0) lines.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.length > 0) lines.push(current);
  if (lines.length === 0) return [];

  const splitRow = (line: string): string[] => {
    const cols: string[] = [];
    let cell = '';
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') {
        if (quoted && line[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = !quoted;
        }
      } else if (c === ',' && !quoted) {
        cols.push(cell);
        cell = '';
      } else {
        cell += c;
      }
    }
    cols.push(cell);
    return cols;
  };

  const headers = splitRow(lines[0]).map((h) => h.trim());
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = splitRow(lines[i]);
    const row: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      row[headers[j]] = (vals[j] ?? '').trim();
    }
    rows.push(row);
  }
  return rows;
}

export async function syncSoundTransitGtfs(
  db: DatabaseSync,
  feedUrl = process.env.GTFS_FEED_URL || 'https://www.soundtransit.org/GTFS-rail/40_gtfs.zip',
): Promise<GtfsSyncReport> {
  const urlCheck = validateAndNormalizeUrl(feedUrl);
  if (!urlCheck.valid) {
    throw new Error(`Invalid GTFS URL: ${urlCheck.error}`);
  }

  const res = await fetch(feedUrl, {
    headers: { 'User-Agent': 'PugetCorridorJobDiscovery/1.0' },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    throw new Error(`GTFS fetch failed with HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const files = extractZipFiles(buf);

  const feedInfoRows = parseCsv(files.get('feed_info.txt') || '');
  const feedInfo = feedInfoRows[0] || {};
  const feedVersion = feedInfo.feed_version || 'unknown';
  const validFrom = feedInfo.feed_start_date || '';
  const validTo = feedInfo.feed_end_date || '';

  const stopsRows = parseCsv(files.get('stops.txt') || '');
  const tripsRows = parseCsv(files.get('trips.txt') || '');
  const stopTimesRows = parseCsv(files.get('stop_times.txt') || '');

  const stopMap = new Map(stopsRows.map((s) => [s.stop_id, s]));
  const linkTrips = new Map<string, string>();
  for (const t of tripsRows) {
    if (t.route_id === '100479' || t.route_id === '2LINE') {
      linkTrips.set(t.trip_id, t.route_id === '100479' ? '1 Line' : '2 Line');
    }
  }

  const stationLines = new Map<string, Set<string>>();
  for (const st of stopTimesRows) {
    const lineName = linkTrips.get(st.trip_id);
    if (!lineName) continue;
    const stop = stopMap.get(st.stop_id);
    if (!stop) continue;
    const parentId = stop.parent_station || stop.stop_id;
    const set = stationLines.get(parentId) ?? new Set<string>();
    set.add(lineName);
    stationLines.set(parentId, set);
  }

  const nowUtc = new Date().toISOString();
  let changesDetected = 0;

  const existingRows = db.prepare(`SELECT * FROM transit_stations`).all() as Record<string, unknown>[];
  const existingMap = new Map(existingRows.map((r) => [String(r.station_id), r]));

  for (const [sid, lineSet] of stationLines.entries()) {
    const s = stopMap.get(sid);
    if (!s) continue;
    const linesJson = JSON.stringify([...lineSet].sort());
    const lat = Number(s.stop_lat);
    const lon = Number(s.stop_lon);
    const prev = existingMap.get(sid);

    if (!prev) {
      changesDetected++;
      const corridor = sid.startsWith('E') ? 'eastside' : sid.startsWith('S') || sid.startsWith('C1') || sid.startsWith('C2') || sid.startsWith('C3') ? 'south' : 'north';
      db.prepare(`
        INSERT INTO transit_stations (
          station_id, name, lines_json, corridor, status, lat, lon,
          municipality, aliases_json, gtfs_feed_version, last_verified_at_utc
        ) VALUES (?, ?, ?, ?, 'open', ?, ?, 'Seattle, WA', ?, ?, ?)
      `).run(sid, s.stop_name, linesJson, corridor, lat, lon, JSON.stringify([s.stop_name]), feedVersion, nowUtc);
      db.prepare(`
        INSERT INTO station_changelog (station_id, change_type, old_value_json, new_value_json, detected_at_utc)
        VALUES (?, 'station_added', NULL, ?, ?)
      `).run(sid, JSON.stringify({ name: s.stop_name, lines: [...lineSet], feedVersion }), nowUtc);
    } else {
      const changed =
        prev.name !== s.stop_name ||
        prev.lines_json !== linesJson ||
        prev.status !== 'open';
      if (changed) {
        changesDetected++;
        db.prepare(`
          INSERT INTO station_changelog (station_id, change_type, old_value_json, new_value_json, detected_at_utc)
          VALUES (?, 'station_updated', ?, ?, ?)
        `).run(
          sid,
          JSON.stringify({ name: prev.name, lines: prev.lines_json, status: prev.status }),
          JSON.stringify({ name: s.stop_name, lines: linesJson, status: 'open', feedVersion }),
          nowUtc,
        );
      }
      db.prepare(`
        UPDATE transit_stations SET
          name = ?, lines_json = ?, status = 'open', lat = ?, lon = ?,
          gtfs_feed_version = ?, last_verified_at_utc = ?
        WHERE station_id = ?
      `).run(s.stop_name, linesJson, lat, lon, feedVersion, nowUtc, sid);
    }
  }

  return {
    feedVersion,
    validFrom,
    validTo,
    stationsUpserted: stationLines.size,
    changesDetected,
    source: 'live_gtfs',
  };
}
