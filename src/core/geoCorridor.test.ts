import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  evaluateJobLocation,
  generateCoverageMatrixPairs,
  type GeoConfig,
} from './geoCorridor';

const transitRaw = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'config/transit-corridor.json'), 'utf-8'),
);
const intakeRaw = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'config/intake-config.json'), 'utf-8'),
);

const geoConfig: GeoConfig = {
  thresholds: transitRaw.thresholds,
  stations: transitRaw.stations,
  municipalities: transitRaw.municipalities,
  seattleNeighborhoods: transitRaw.seattle_neighborhoods,
  eastsideSubareas: transitRaw.eastside_subareas,
  vagueLocations: transitRaw.vague_locations,
};

test('Geographic regression: BelRed, Bel-Red, and Bellevue, WA resolve distinctly without accidental equivalence', () => {
  const belRed = evaluateJobLocation({ rawLocation: 'BelRed, WA' }, geoConfig);
  const belRedHyphen = evaluateJobLocation({ rawLocation: 'Bel-Red, Bellevue, WA' }, geoConfig);
  const bellevue = evaluateJobLocation({ rawLocation: 'Bellevue, WA' }, geoConfig);

  assert.equal(belRed.geoTier, 'tier_1');
  assert.equal(belRed.nearestStationId, 'E23');
  assert.equal(belRed.matchedRule, 'subarea_belred');

  assert.equal(belRedHyphen.geoTier, 'tier_1');
  assert.equal(belRedHyphen.nearestStationId, 'E23');
  assert.equal(belRedHyphen.matchedRule, 'subarea_belred');

  assert.equal(bellevue.geoTier, 'tier_1');
  assert.equal(bellevue.matchedRule, 'municipality_bellevue');
  assert.notEqual(belRed.matchedRule, bellevue.matchedRule);
});

test('Geographic regression: SeaTac, Sea-Tac, and airport-area labels resolve to SeaTac/Airport', () => {
  const s1 = evaluateJobLocation({ rawLocation: 'SeaTac, WA' }, geoConfig);
  const s2 = evaluateJobLocation({ rawLocation: 'Sea-Tac Airport, WA' }, geoConfig);
  assert.equal(s1.geoTier, 'tier_1');
  assert.equal(s1.nearestStationId, 'C37');
  assert.equal(s2.geoTier, 'tier_1');
  assert.equal(s2.nearestStationId, 'C37');
});

test('Geographic regression: U District, University District, UW, and University of Washington resolve deliberately', () => {
  for (const label of ['U District, Seattle', 'University District', 'UW Seattle', 'University of Washington']) {
    const res = evaluateJobLocation({ rawLocation: label }, geoConfig);
    assert.equal(res.geoTier, 'tier_1', `Failed for ${label}`);
    assert.ok(res.nearestStationId === 'N07' || res.nearestStationId === 'N05');
  }
});

test('Geographic regression: CID, Chinatown-International District, International District/Chinatown, and SODO variants', () => {
  for (const label of ['CID, Seattle', 'Chinatown-International District', 'International District/Chinatown']) {
    const res = evaluateJobLocation({ rawLocation: label }, geoConfig);
    assert.equal(res.geoTier, 'tier_1', `Failed for ${label}`);
    assert.equal(res.nearestStationId, 'C09');
  }
  for (const sodo of ['SODO', 'sodo, wa', 'So.Do.']) {
    const res = evaluateJobLocation({ rawLocation: sodo }, geoConfig);
    assert.equal(res.geoTier, 'tier_1', `Failed for ${sodo}`);
    assert.equal(res.nearestStationId, 'C15');
  }
});

test('Geographic regression: coordinates near a station across municipal boundary qualify; far city-name collision is rejected', () => {
  // Coordinates right near Shoreline/Lake Forest Park border (< 2 miles from N17 Shoreline North/185th)
  const crossBorder = evaluateJobLocation(
    { rawLocation: 'Lake Forest Park, WA', lat: 47.765, lon: -122.29 },
    geoConfig,
  );
  assert.equal(crossBorder.geoTier, 'tier_1');
  assert.equal(crossBorder.verificationStatus, 'verified');

  // City-name collision outside WA (Bellevue, NE and Redmond, OR)
  const bellevueNe = evaluateJobLocation({ rawLocation: 'Bellevue, NE' }, geoConfig);
  assert.equal(bellevueNe.geoTier, 'outside_scope');

  const redmondOr = evaluateJobLocation({ rawLocation: 'Redmond, OR' }, geoConfig);
  assert.equal(redmondOr.geoTier, 'outside_scope');

  // Coordinates > 15 miles from any Link station (e.g. Tacoma / Everett outskirts)
  const farCoords = evaluateJobLocation({ rawLocation: 'Olympia, WA', lat: 47.0379, lon: -122.9007 }, geoConfig);
  assert.equal(farCoords.geoTier, 'outside_scope');
});

test('Geographic regression: vague Greater Seattle Area does not bypass verification unless secondary evidence exists', () => {
  const vagueOnly = evaluateJobLocation({ rawLocation: 'Greater Seattle Area' }, geoConfig);
  assert.equal(vagueOnly.geoTier, 'ambiguous');
  assert.equal(vagueOnly.verificationStatus, 'ambiguous');

  const vagueWithDescEvidence = evaluateJobLocation(
    {
      rawLocation: 'Greater Seattle Area',
      descriptionText: 'This position is based in our Downtown Bellevue office near Bellevue Transit Center.',
    },
    geoConfig,
  );
  assert.equal(vagueWithDescEvidence.geoTier, 'tier_1');
  assert.equal(vagueWithDescEvidence.geocodingSource, 'description_secondary_place_seed');
});

test('Geographic regression: remote policy distinguishes US-wide, WA-only, excluded states, and office contradiction', () => {
  const remoteUs = evaluateJobLocation({ rawLocation: 'Remote - US' }, geoConfig);
  assert.equal(remoteUs.geoTier, 'remote_eligible');
  assert.equal(remoteUs.workplaceType, 'remote_us');

  const remoteWa = evaluateJobLocation(
    { rawLocation: 'Remote', descriptionText: 'Remote within Washington State only.' },
    geoConfig,
  );
  assert.equal(remoteWa.geoTier, 'remote_eligible');
  assert.equal(remoteWa.workplaceType, 'remote_wa_only');

  const remoteExcluded = evaluateJobLocation(
    { rawLocation: 'Remote - US', descriptionText: 'Remote anywhere in US excluding Washington and California.' },
    geoConfig,
  );
  assert.equal(remoteExcluded.geoTier, 'outside_scope');
  assert.equal(remoteExcluded.workplaceType, 'remote_excluded_states');

  const remoteContradicted = evaluateJobLocation(
    {
      rawLocation: 'Remote',
      descriptionText: 'Candidates are required to work 3 days per week in-office.',
    },
    geoConfig,
  );
  assert.equal(remoteContradicted.geoTier, 'ambiguous');
  assert.equal(remoteContradicted.workplaceType, 'remote_contradicted');
});

test('Geographic regression: planned or closed stations do not become active seeds', () => {
  const customConfig: GeoConfig = {
    ...geoConfig,
    stations: geoConfig.stations.map((s) =>
      s.station_id === 'E23' ? { ...s, status: 'planned' as const } : s,
    ),
  };
  const res = evaluateJobLocation({ rawLocation: 'BelRed', lat: 47.624448, lon: -122.16564 }, customConfig);
  assert.notEqual(res.nearestStationId, 'E23');
});

test('Coverage matrix retains 100% of title x geographic group pairs', () => {
  const geoGroups = transitRaw.municipalities.map((m: string, i: number) => ({
    id: `GEO-${i + 1}`,
    queryLabel: m,
  }));
  const pairs = generateCoverageMatrixPairs(intakeRaw.titles, geoGroups);
  assert.equal(pairs.length, intakeRaw.titles.length * geoGroups.length);
});

test('Geographic regression: multi-city semicolon/slash postings with non-WA cities + Seattle, WA match tier_1', () => {
  const multi = evaluateJobLocation(
    { rawLocation: 'Los Angeles, CA; New York, NY; San Francisco, CA; Sunnyvale, CA; Seattle, WA' },
    geoConfig,
  );
  assert.equal(multi.geoTier, 'tier_1');
  assert.equal(multi.normalizedCity, 'Seattle');
  assert.equal(multi.normalizedState, 'WA');
});

