import type {
  GeoThresholds,
  GeoTier,
  LocationEvidence,
  TransitStation,
  WorkplaceType,
} from './contracts';

export interface GeoInput {
  rawLocation: string | null;
  descriptionText?: string;
  lat?: number | null;
  lon?: number | null;
  transitMinutes?: number | null;
  workplaceHint?: string | null;
}

export interface GeoConfig {
  thresholds: GeoThresholds;
  stations: TransitStation[];
  municipalities: string[];
  seattleNeighborhoods: string[];
  eastsideSubareas: string[];
  vagueLocations: string[];
}

interface KnownPlaceSeed {
  label: string;
  city: string;
  state: 'WA';
  lat: number;
  lon: number;
  subarea?: string;
  patterns: RegExp[];
}

const KNOWN_WA_PLACES: KnownPlaceSeed[] = [
  {
    label: 'BelRed',
    city: 'Bellevue',
    state: 'WA',
    lat: 47.624448,
    lon: -122.16564,
    subarea: 'BelRed',
    patterns: [/\bbel[\s-]?red\b/i],
  },
  {
    label: 'Spring District',
    city: 'Bellevue',
    state: 'WA',
    lat: 47.623773,
    lon: -122.178573,
    subarea: 'Spring District',
    patterns: [/\bspring\s+district\b/i],
  },
  {
    label: 'Wilburton',
    city: 'Bellevue',
    state: 'WA',
    lat: 47.617967,
    lon: -122.183762,
    subarea: 'Wilburton',
    patterns: [/\bwilburton\b/i],
  },
  {
    label: 'East Main',
    city: 'Bellevue',
    state: 'WA',
    lat: 47.608188,
    lon: -122.191147,
    subarea: 'East Main',
    patterns: [/\beast\s+main\b/i],
  },
  {
    label: 'Downtown Bellevue',
    city: 'Bellevue',
    state: 'WA',
    lat: 47.615223,
    lon: -122.192084,
    subarea: 'Downtown Bellevue',
    patterns: [/\bdowntown\s+bellevue\b/i],
  },
  {
    label: 'Overlake',
    city: 'Redmond',
    state: 'WA',
    lat: 47.63631,
    lon: -122.13892,
    subarea: 'Overlake',
    patterns: [/\boverlake(?:\s+village)?\b/i],
  },
  {
    label: 'Redmond Technology',
    city: 'Redmond',
    state: 'WA',
    lat: 47.644842,
    lon: -122.133628,
    subarea: 'Redmond Technology',
    patterns: [/\bredmond\s+technology\b/i],
  },
  {
    label: 'Marymoor',
    city: 'Redmond',
    state: 'WA',
    lat: 47.667263,
    lon: -122.1098,
    subarea: 'Marymoor',
    patterns: [/\bmarymoor(?:\s+village)?\b/i],
  },
  {
    label: 'Downtown Redmond',
    city: 'Redmond',
    state: 'WA',
    lat: 47.671645,
    lon: -122.11848,
    subarea: 'Downtown Redmond',
    patterns: [/\bdowntown\s+redmond\b/i],
  },
  {
    label: 'U District / UW',
    city: 'Seattle',
    state: 'WA',
    lat: 47.660301,
    lon: -122.314132,
    subarea: 'U District',
    patterns: [
      /\bu[\s-]?district\b/i,
      /\buniversity\s+district\b/i,
      /\buniversity\s+of\s+washington\b/i,
      /\buw\s+(?:campus|seattle)\b/i,
      /\buw\b/i,
    ],
  },
  {
    label: 'Chinatown-International District',
    city: 'Seattle',
    state: 'WA',
    lat: 47.598355,
    lon: -122.327992,
    subarea: 'CID',
    patterns: [
      /\bchinatown[\s–-]+international\s+district\b/i,
      /\binternational\s+district\s*\/\s*chinatown\b/i,
      /\bint['’]?l\s+dist(?:rict)?\s*\/\s*chinatown\b/i,
      /\bcid\b/i,
    ],
  },
  {
    label: 'SODO',
    city: 'Seattle',
    state: 'WA',
    lat: 47.581074,
    lon: -122.32739,
    subarea: 'SODO',
    patterns: [/\bsodo\b/i, /\bso\.?\s*do\.?\b/i],
  },
  {
    label: 'Capitol Hill',
    city: 'Seattle',
    state: 'WA',
    lat: 47.61906,
    lon: -122.320195,
    subarea: 'Capitol Hill',
    patterns: [/\bcapitol\s+hill\b/i],
  },
  {
    label: 'Downtown Seattle / Westlake',
    city: 'Seattle',
    state: 'WA',
    lat: 47.611572,
    lon: -122.33672,
    subarea: 'Downtown Seattle',
    patterns: [/\bdowntown\s+seattle\b/i, /\bwestlake\b/i, /\bpioneer\s+square\b/i],
  },
  {
    label: 'Northgate',
    city: 'Seattle',
    state: 'WA',
    lat: 47.703028,
    lon: -122.32829,
    subarea: 'Northgate',
    patterns: [/\bnorthgate\b/i],
  },
  {
    label: 'Pinehurst',
    city: 'Seattle',
    state: 'WA',
    lat: 47.724043,
    lon: -122.323851,
    subarea: 'Pinehurst',
    patterns: [/\bpinehurst\b/i],
  },
  {
    label: 'Roosevelt',
    city: 'Seattle',
    state: 'WA',
    lat: 47.676595,
    lon: -122.315976,
    subarea: 'Roosevelt',
    patterns: [/\broosevelt\b/i],
  },
  {
    label: 'Beacon Hill',
    city: 'Seattle',
    state: 'WA',
    lat: 47.579328,
    lon: -122.311533,
    subarea: 'Beacon Hill',
    patterns: [/\bbeacon\s+hill\b/i],
  },
  {
    label: 'Mount Baker',
    city: 'Seattle',
    state: 'WA',
    lat: 47.57655,
    lon: -122.297679,
    subarea: 'Mount Baker',
    patterns: [/\b(?:mount|mt\.?)\s+baker\b/i],
  },
  {
    label: 'Columbia City',
    city: 'Seattle',
    state: 'WA',
    lat: 47.559733,
    lon: -122.292692,
    subarea: 'Columbia City',
    patterns: [/\bcolumbia\s+city\b/i],
  },
  {
    label: 'Othello / NewHolly',
    city: 'Seattle',
    state: 'WA',
    lat: 47.537987,
    lon: -122.281563,
    subarea: 'Othello',
    patterns: [/\bothello\b/i, /\bnewholly\b/i],
  },
  {
    label: 'Rainier Beach',
    city: 'Seattle',
    state: 'WA',
    lat: 47.522394,
    lon: -122.279391,
    subarea: 'Rainier Beach',
    patterns: [/\brainier\s+beach\b/i],
  },
  {
    label: 'Judkins Park',
    city: 'Seattle',
    state: 'WA',
    lat: 47.590299,
    lon: -122.304508,
    subarea: 'Judkins Park',
    patterns: [/\bjudkins\s+park\b/i],
  },
  {
    label: 'SeaTac',
    city: 'SeaTac',
    state: 'WA',
    lat: 47.445381,
    lon: -122.296898,
    patterns: [/\bsea[\s-]?tac(?:\s*\/\s*airport)?\b/i, /\bseattle[\s-]+tacoma\s+international\s+airport\b/i],
  },
  {
    label: 'Tukwila',
    city: 'Tukwila',
    state: 'WA',
    lat: 47.464031,
    lon: -122.287996,
    patterns: [/\btukwila\b/i],
  },
  {
    label: 'Des Moines, WA',
    city: 'Des Moines',
    state: 'WA',
    lat: 47.4018,
    lon: -122.3243,
    patterns: [/\bdes\s+moines,\s*(?:wa|washington)\b/i],
  },
  {
    label: 'Federal Way, WA',
    city: 'Federal Way',
    state: 'WA',
    lat: 47.315903,
    lon: -122.303829,
    patterns: [/\bfederal\s+way\b/i],
  },
  {
    label: 'Mercer Island, WA',
    city: 'Mercer Island',
    state: 'WA',
    lat: 47.588198,
    lon: -122.233232,
    patterns: [/\bmercer\s+island\b/i],
  },
  {
    label: 'Shoreline, WA',
    city: 'Shoreline',
    state: 'WA',
    lat: 47.7501,
    lon: -122.324,
    patterns: [/\bshoreline\b/i],
  },
  {
    label: 'Mountlake Terrace, WA',
    city: 'Mountlake Terrace',
    state: 'WA',
    lat: 47.785057,
    lon: -122.314788,
    patterns: [/\bmountlake\s+terrace\b/i],
  },
  {
    label: 'Lynnwood, WA',
    city: 'Lynnwood',
    state: 'WA',
    lat: 47.815637,
    lon: -122.294779,
    patterns: [/\blynnwood\b/i],
  },
  {
    label: 'Bellevue, WA',
    city: 'Bellevue',
    state: 'WA',
    lat: 47.6101,
    lon: -122.2015,
    patterns: [/\bbellevue\b/i],
  },
  {
    label: 'Redmond, WA',
    city: 'Redmond',
    state: 'WA',
    lat: 47.673988,
    lon: -122.121512,
    patterns: [/\bredmond\b/i],
  },
  {
    label: 'Seattle, WA',
    city: 'Seattle',
    state: 'WA',
    lat: 47.6062,
    lon: -122.3321,
    patterns: [/\bseattle\b/i],
  },
];

export function haversineMiles(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3958.7613; // Earth radius in statute miles
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export function findNearestOperationalStation(
  lat: number,
  lon: number,
  stations: TransitStation[],
): { station: TransitStation; miles: number } | null {
  const openStations = stations.filter((s) => s.status === 'open');
  if (openStations.length === 0) return null;
  let best: TransitStation = openStations[0];
  let bestDist = haversineMiles(lat, lon, best.lat, best.lon);
  for (let i = 1; i < openStations.length; i++) {
    const s = openStations[i];
    const d = haversineMiles(lat, lon, s.lat, s.lon);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return { station: best, miles: bestDist };
}

function detectNonWaExplicitState(text: string): string | null {
  // Check explicit "City, ST" where ST != WA (e.g., "Bellevue, NE", "Redmond, OR", "Des Moines, IA")
  const match = /,\s*(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WV|WI|WY|DC)\b/.exec(
    text,
  );
  if (match) return match[1];
  if (/\b(?:bellevue,\s*nebraska|bellevue,\s*kentucky|redmond,\s*oregon|des\s+moines,\s*iowa)\b/i.test(text)) {
    return 'NON_WA';
  }
  return null;
}

export function classifyRemotePolicy(
  rawLocation: string | null,
  descriptionText = '',
  workplaceHint?: string | null,
): { workplaceType: WorkplaceType; waEligible: boolean; note: string } {
  const combined = `${rawLocation ?? ''} ${workplaceHint ?? ''} ${descriptionText}`;
  const hasRemoteLabel = /\bremote\b/i.test(`${rawLocation ?? ''} ${workplaceHint ?? ''}`);
  const hasHybridLabel = /\bhybrid\b/i.test(combined);
  const officeAttendanceReq =
    /\b(?:\d+\s*days?\s*(?:per|a|\/)\s*week\s*(?:in[- ]office|onsite|on-site|in\s+seattle|in\s+bellevue|in\s+redmond)|in[- ]office\s+required|must\s+be\s+able\s+to\s+commute|on-site\s+required)\b/i.test(
      descriptionText,
    );

  if (hasRemoteLabel && officeAttendanceReq && !/\bfully\s+remote\b/i.test(descriptionText)) {
    return {
      workplaceType: 'remote_contradicted',
      waEligible: false,
      note: 'Labeled remote in header/hint but description requires regular in-office attendance',
    };
  }

  if (hasHybridLabel || officeAttendanceReq) {
    return {
      workplaceType: 'hybrid',
      waEligible: false,
      note: 'Hybrid / required office attendance',
    };
  }

  if (!hasRemoteLabel && !/\b(?:100%|fully)\s+remote\b/i.test(descriptionText)) {
    if (/\b(?:on[\s-]?site|in[\s-]?person)\b/i.test(combined)) {
      return { workplaceType: 'onsite', waEligible: false, note: 'On-site role' };
    }
    return { workplaceType: 'unknown', waEligible: false, note: 'Workplace type not explicitly stated' };
  }

  // Check WA exclusion or restriction
  if (
    /\b(?:excluding|not\s+available\s+in|cannot\s+hire\s+in|except)\b[^.\n]{0,80}\b(?:washington|wa)\b/i.test(
      combined,
    )
  ) {
    return {
      workplaceType: 'remote_excluded_states',
      waEligible: false,
      note: 'Remote role explicitly excludes Washington State',
    };
  }

  if (
    /\b(?:remote\s+(?:in|within|restricted\s+to)\s+(?:washington|wa)|washington\s+state\s+only|must\s+reside\s+in\s+(?:washington|wa))\b/i.test(
      combined,
    )
  ) {
    return {
      workplaceType: 'remote_wa_only',
      waEligible: true,
      note: 'Remote restricted to Washington State',
    };
  }

  if (
    /\b(?:only\s+available\s+in|must\s+reside\s+in)\s+(?:california|new\s+york|texas|ca|ny|tx)\b/i.test(
      combined,
    )
  ) {
    return {
      workplaceType: 'remote_excluded_states',
      waEligible: false,
      note: 'Remote restricted to non-WA states',
    };
  }

  if (
    /\b(?:remote\s*(?:-|–|—|,)?\s*(?:us|usa|u\.s\.|united\s+states)|anywhere\s+in\s+the\s+u\.?s\.?|us[\s-]+remote)\b/i.test(
      combined,
    )
  ) {
    return {
      workplaceType: 'remote_us',
      waEligible: true,
      note: 'Remote anywhere in the United States',
    };
  }

  // Bare "Remote" without US/WA confirmation -> ambiguous until secondary evidence
  return {
    workplaceType: 'unknown',
    waEligible: false,
    note: 'Bare Remote label without explicit US or Washington State eligibility',
  };
}

export function evaluateJobLocation(input: GeoInput, config: GeoConfig): LocationEvidence {
  const rawText = input.rawLocation?.trim() || null;
  const desc = input.descriptionText || '';
  const remotePolicy = classifyRemotePolicy(rawText, desc, input.workplaceHint);

  // 1. Check explicit coordinates first (cross-boundary coordinate match or out-of-corridor check)
  if (
    typeof input.lat === 'number' &&
    typeof input.lon === 'number' &&
    Number.isFinite(input.lat) &&
    Number.isFinite(input.lon)
  ) {
    const nearest = findNearestOperationalStation(input.lat, input.lon, config.stations);
    if (nearest) {
      const dist = nearest.miles;
      const tMin = input.transitMinutes ?? null;
      let tier: GeoTier = 'outside_scope';
      let rule = 'outside_corridor_thresholds';

      if (dist <= config.thresholds.tier_1_direct_miles) {
        tier = 'tier_1';
        rule = `tier_1_coords_within_${config.thresholds.tier_1_direct_miles}mi_of_${nearest.station.station_id}`;
      } else if (
        dist <= config.thresholds.tier_2_adjacent_miles &&
        (tMin === null || tMin <= config.thresholds.tier_2_max_transit_minutes)
      ) {
        tier = 'tier_2';
        rule = `tier_2_coords_within_${config.thresholds.tier_2_adjacent_miles}mi_of_${nearest.station.station_id}`;
      } else if (
        dist <= config.thresholds.tier_3_extended_miles ||
        (tMin !== null && tMin <= config.thresholds.tier_3_max_transit_minutes)
      ) {
        tier = 'tier_3';
        rule = `tier_3_extended_within_${config.thresholds.tier_3_extended_miles}mi_of_${nearest.station.station_id}`;
      } else if (remotePolicy.waEligible) {
        tier = 'remote_eligible';
        rule = `remote_policy_${remotePolicy.workplaceType}`;
      }

      return {
        rawText,
        normalizedCity: nearest.station.municipality.split(',')[0],
        normalizedState: 'WA',
        postalCode: null,
        country: 'US',
        lat: input.lat,
        lon: input.lon,
        geocodingSource: 'explicit_coordinates',
        geocodingConfidence: 'high',
        nearestStationId: nearest.station.station_id,
        nearestStationName: nearest.station.name,
        straightLineMiles: dist,
        transitMinutes: tMin,
        geoTier: tier,
        matchedRule: rule,
        workplaceType: remotePolicy.workplaceType,
        verificationStatus: tier === 'outside_scope' ? 'rejected' : 'verified',
        verificationReason: 'verified',
      };
    }
  }

  // 2. Split multi-location headers (e.g., "Los Angeles, CA; Seattle, WA") and evaluate non-WA exclusions per segment
  const headerSegments = rawText
    ? rawText
        .split(/(?:[;|]|\s+\/\s+)/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  if (headerSegments.length > 0) {
    const eligibleSegments = headerSegments.filter((seg) => !detectNonWaExplicitState(seg));
    if (eligibleSegments.length === 0 && !remotePolicy.waEligible) {
      const firstNonWa = detectNonWaExplicitState(headerSegments[0]) || 'NON_WA';
      return {
        rawText,
        normalizedCity: headerSegments[0].split(',')[0]?.trim() || null,
        normalizedState: firstNonWa,
        postalCode: null,
        country: 'US',
        lat: null,
        lon: null,
        geocodingSource: 'state_exclusion_parser',
        geocodingConfidence: 'high',
        nearestStationId: null,
        nearestStationName: null,
        straightLineMiles: null,
        transitMinutes: null,
        geoTier: 'outside_scope',
        matchedRule: `non_wa_state_${firstNonWa}`,
        workplaceType: remotePolicy.workplaceType,
        verificationStatus: 'rejected',
        verificationReason: 'verified',
      };
    }
  }

  // 3. Reject vague labels unless secondary evidence exists in description
  const isVagueHeader =
    !rawText ||
    config.vagueLocations.some((v) => v.toLowerCase() === rawText.toLowerCase()) ||
    /^(?:greater\s+seattle(?:\s+area)?|puget\s+sound|seattle\s+metropolitan\s+area|washington|wa|united\s+states|multiple\s+locations|remote)$/i.test(
      rawText,
    );

  // Search text: eligible header segments first (excluding non-WA segments like "Los Angeles, CA"), then description secondary evidence
  const eligibleHeaderText =
    headerSegments.length > 0
      ? headerSegments.filter((seg) => !detectNonWaExplicitState(seg)).join(' ; ')
      : '';
  const matchSource = isVagueHeader ? desc : eligibleHeaderText;
  const matchedPlace = KNOWN_WA_PLACES.find((place) =>
    place.patterns.some((rx) => rx.test(matchSource)),
  );

  if (matchedPlace) {
    // Verify we don't match "Des Moines" without WA context
    if (
      matchedPlace.city === 'Des Moines' &&
      !/\b(?:wa|washington|angle\s+lake|seatac|kent)\b/i.test(`${rawText ?? ''} ${desc}`)
    ) {
      return {
        rawText,
        normalizedCity: 'Des Moines',
        normalizedState: null,
        postalCode: null,
        country: null,
        lat: null,
        lon: null,
        geocodingSource: 'none',
        geocodingConfidence: 'low',
        nearestStationId: null,
        nearestStationName: null,
        straightLineMiles: null,
        transitMinutes: null,
        geoTier: 'ambiguous',
        matchedRule: 'des_moines_missing_wa_context',
        workplaceType: remotePolicy.workplaceType,
        verificationStatus: 'ambiguous',
        verificationReason: 'ambiguous',
      };
    }

    const nearest = findNearestOperationalStation(matchedPlace.lat, matchedPlace.lon, config.stations);
    if (nearest) {
      const dist = nearest.miles;
      const tier: GeoTier =
        dist <= config.thresholds.tier_1_direct_miles
          ? 'tier_1'
          : dist <= config.thresholds.tier_2_adjacent_miles
            ? 'tier_2'
            : dist <= config.thresholds.tier_3_extended_miles
              ? 'tier_3'
              : 'outside_scope';

      return {
        rawText,
        normalizedCity: matchedPlace.city,
        normalizedState: 'WA',
        postalCode: null,
        country: 'US',
        lat: matchedPlace.lat,
        lon: matchedPlace.lon,
        geocodingSource: isVagueHeader ? 'description_secondary_place_seed' : 'header_place_seed',
        geocodingConfidence: isVagueHeader ? 'medium' : 'high',
        nearestStationId: nearest.station.station_id,
        nearestStationName: nearest.station.name,
        straightLineMiles: dist,
        transitMinutes: null,
        geoTier: tier,
        matchedRule: matchedPlace.subarea
          ? `subarea_${matchedPlace.subarea.toLowerCase().replace(/\s+/g, '_')}`
          : `municipality_${matchedPlace.city.toLowerCase().replace(/\s+/g, '_')}`,
        workplaceType: remotePolicy.workplaceType,
        verificationStatus: 'verified',
        verificationReason: 'verified',
      };
    }
  }

  // 4. Remote eligible fallback (US-wide or WA-only without contradiction)
  if (remotePolicy.waEligible) {
    return {
      rawText,
      normalizedCity: null,
      normalizedState: remotePolicy.workplaceType === 'remote_wa_only' ? 'WA' : null,
      postalCode: null,
      country: 'US',
      lat: null,
      lon: null,
      geocodingSource: 'remote_policy',
      geocodingConfidence: 'medium',
      nearestStationId: null,
      nearestStationName: null,
      straightLineMiles: null,
      transitMinutes: null,
      geoTier: 'remote_eligible',
      matchedRule: `remote_policy_${remotePolicy.workplaceType}`,
      workplaceType: remotePolicy.workplaceType,
      verificationStatus: 'verified',
      verificationReason: 'verified',
    };
  }

  // 5. Vague or contradicted remote or unverified location
  if (isVagueHeader || remotePolicy.workplaceType === 'remote_contradicted') {
    return {
      rawText,
      normalizedCity: null,
      normalizedState: null,
      postalCode: null,
      country: null,
      lat: null,
      lon: null,
      geocodingSource: 'none',
      geocodingConfidence: 'none',
      nearestStationId: null,
      nearestStationName: null,
      straightLineMiles: null,
      transitMinutes: null,
      geoTier: 'ambiguous',
      matchedRule:
        remotePolicy.workplaceType === 'remote_contradicted'
          ? 'remote_label_contradicted_by_office_req'
          : 'vague_location_without_secondary_evidence',
      workplaceType: remotePolicy.workplaceType,
      verificationStatus: 'ambiguous',
      verificationReason:
        remotePolicy.workplaceType === 'remote_contradicted' ? 'contradicted' : 'ambiguous',
    };
  }

  return {
    rawText,
    normalizedCity: null,
    normalizedState: null,
    postalCode: null,
    country: null,
    lat: null,
    lon: null,
    geocodingSource: 'none',
    geocodingConfidence: 'none',
    nearestStationId: null,
    nearestStationName: null,
    straightLineMiles: null,
    transitMinutes: null,
    geoTier: 'outside_scope',
    matchedRule: 'no_corridor_or_remote_match',
    workplaceType: remotePolicy.workplaceType,
    verificationStatus: 'rejected',
    verificationReason: 'not_found',
  };
}

export interface CoveragePair {
  titleId: string;
  geoGroupId: string;
  generatedQuery: string;
}

/**
 * Generates deduplicated, budgeted title x geographic group query pairs
 * guaranteeing 100% representation across all title groups and corridor municipalities/subareas.
 */
export function generateCoverageMatrixPairs(
  titleConfigs: { id: string; base_title: string }[],
  geoGroups: { id: string; queryLabel: string }[],
): CoveragePair[] {
  const seen = new Set<string>();
  const pairs: CoveragePair[] = [];
  for (const t of titleConfigs) {
    for (const g of geoGroups) {
      const query = `${t.base_title} ${g.queryLabel}`.toLowerCase().replace(/\s+/g, ' ').trim();
      const key = `${t.id}::${g.id}`;
      if (!seen.has(key)) {
        seen.add(key);
        pairs.push({
          titleId: t.id,
          geoGroupId: g.id,
          generatedQuery: query,
        });
      }
    }
  }
  return pairs;
}
