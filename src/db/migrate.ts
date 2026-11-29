import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

export function runMigrations(db: DatabaseSync): void {
  const schemaPath = path.resolve(process.cwd(), 'src/db/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
  db.exec(schemaSql);

  const now = new Date().toISOString();
  db.prepare(
    `INSERT OR IGNORE INTO schema_migrations (version, applied_at_utc) VALUES (?, ?)`,
  ).run('001_initial', now);
}

export function seedConfigTables(db: DatabaseSync): {
  titlesSeeded: number;
  stationsSeeded: number;
  sourcesSeeded: number;
} {
  const intakePath = path.resolve(process.cwd(), 'config/intake-config.json');
  const transitPath = path.resolve(process.cwd(), 'config/transit-corridor.json');

  const intake = JSON.parse(fs.readFileSync(intakePath, 'utf-8'));
  const transit = JSON.parse(fs.readFileSync(transitPath, 'utf-8'));
  const now = new Date().toISOString();

  // 1. Seed all 82 title configs
  const insertTitle = db.prepare(`
    INSERT INTO title_configs (
      id, raw_title, base_title, section, normalized_title,
      variants_json, abbreviations_json, exclusion_terms_json, disposition, created_at_utc
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      raw_title = excluded.raw_title,
      base_title = excluded.base_title,
      normalized_title = excluded.normalized_title,
      variants_json = excluded.variants_json
  `);

  for (const t of intake.titles) {
    insertTitle.run(
      t.id,
      t.raw_title,
      t.base_title,
      t.section,
      t.normalized_title,
      JSON.stringify(t.variants),
      JSON.stringify(t.abbreviations),
      JSON.stringify(intake.exclusion_terms),
      t.disposition,
      now,
    );
  }

  // 2. Seed all 39 GTFS-verified Link 1 & 2 Line stations (preserving existing status/changelog if updated later)
  const insertStation = db.prepare(`
    INSERT OR IGNORE INTO transit_stations (
      station_id, name, lines_json, corridor, status, lat, lon,
      municipality, aliases_json, gtfs_feed_version, last_verified_at_utc
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const s of transit.stations) {
    insertStation.run(
      s.station_id,
      s.name,
      JSON.stringify(s.lines),
      s.corridor,
      s.status,
      s.lat,
      s.lon,
      s.municipality,
      JSON.stringify(s.aliases),
      s.gtfs_feed_version,
      now,
    );
  }

  // 3. Seed all 366 unique attachment source entries + mapped concrete ATS boards
  const insertSource = db.prepare(`
    INSERT OR IGNORE INTO sources (
      id, raw_entry, normalized_host, entry_url, company_name, source_family,
      request_mode, disposition, status, validation_reason, remediation_path, is_enabled
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const src of intake.unique_sources) {
    const isPattern = src.disposition === 'pattern_rule_only';
    const isPlatformRoot = src.disposition === 'active_platform_root';
    const isAmbiguous = src.disposition === 'flagged_ambiguous';
    const requestMode = isPattern
      ? 'pattern_only'
      : src.inferred_source_type === 'ats_platform_root_or_api' && src.raw_entry.includes('api')
        ? 'api_feed'
        : 'direct_http';
    const initialStatus = isPattern
      ? 'pattern_rule_only'
      : isAmbiguous
        ? 'ambiguous'
        : 'pending_validation';
    const remediation = isPattern
      ? 'Wildcard ATS domain rule; attach concrete company tenant URLs to fetch postings.'
      : isPlatformRoot
        ? 'ATS API/platform root; concrete Seattle/Eastside employer boards are mapped separately as BOARD-* sources.'
        : isAmbiguous
          ? 'Flagged domain (short domain or possible typo); inspect DNS/HTTP response explicitly.'
          : null;

    insertSource.run(
      src.id,
      src.raw_entry,
      src.normalized_host,
      src.entry_url,
      src.company_name,
      src.inferred_source_type,
      requestMode,
      src.disposition,
      initialStatus,
      src.reason,
      remediation,
      isPattern ? 0 : 1,
    );
  }

  for (const b of intake.concrete_ats_boards) {
    insertSource.run(
      b.id,
      b.host,
      b.host.toLowerCase(),
      b.entry_url,
      b.company_name,
      b.source_family,
      'api_feed',
      'concrete_ats_board',
      'pending_validation',
      `Concrete ${b.source_family} endpoint mapped from attachment host ${b.host} and ${b.parent_source_id}`,
      null,
      1,
    );
  }

  return {
    titlesSeeded: intake.titles.length,
    stationsSeeded: transit.stations.length,
    sourcesSeeded: intake.unique_sources.length + intake.concrete_ats_boards.length,
  };
}
