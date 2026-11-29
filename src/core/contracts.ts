import { z } from 'zod';

export const ReasonCodeEnum = z.enum([
  'published',
  'not_published',
  'not_found',
  'blocked',
  'rate_limited',
  'parse_failed',
  'ambiguous',
  'routing_unavailable',
  'contradicted',
  'expired',
  'empty_body',
  'soft_404',
  'js_shell',
  'login_wall',
  'consent_wall',
  'bot_challenge',
  'homepage_redirect',
  'ssrf_blocked',
  'invalid_url',
  'verified',
]);
export type ReasonCode = z.infer<typeof ReasonCodeEnum>;

export const SourceStatusEnum = z.enum([
  'valid',
  'invalid',
  'empty',
  'blocked',
  'rate_limited',
  'requires_rendering',
  'ambiguous',
  'pattern_rule_only',
  'pending_validation',
]);
export type SourceStatus = z.infer<typeof SourceStatusEnum>;

export const WorkplaceTypeEnum = z.enum([
  'onsite',
  'hybrid',
  'remote_us',
  'remote_wa_only',
  'remote_excluded_states',
  'remote_contradicted',
  'unknown',
]);
export type WorkplaceType = z.infer<typeof WorkplaceTypeEnum>;

export const GeoTierEnum = z.enum([
  'tier_1',
  'tier_2',
  'tier_3',
  'remote_eligible',
  'outside_scope',
  'ambiguous',
]);
export type GeoTier = z.infer<typeof GeoTierEnum>;

export const JobStatusEnum = z.enum(['active', 'expired', 'closed', 'reposted']);
export type JobStatus = z.infer<typeof JobStatusEnum>;

export const StationStatusEnum = z.enum([
  'open',
  'planned',
  'under_construction',
  'temporarily_closed',
  'retired_renamed',
]);
export type StationStatus = z.infer<typeof StationStatusEnum>;

export const RunStatusEnum = z.enum([
  'running',
  'completed',
  'partial',
  'failed',
  'cancelled',
]);
export type RunStatus = z.infer<typeof RunStatusEnum>;

export const TriggerTypeEnum = z.enum([
  'manual',
  'scheduled',
  'dry_run',
  'live_validation',
  'soak_test',
]);
export type TriggerType = z.infer<typeof TriggerTypeEnum>;

export const DedupOutcomeEnum = z.enum([
  'inserted_new',
  'updated_existing',
  'repost_new_req',
  'repost_resurfaced_dup',
]);
export type DedupOutcome = z.infer<typeof DedupOutcomeEnum>;

export const FieldProvenanceSourceEnum = z.enum([
  'ats_api',
  'json_ld',
  'visible_dom',
  'meta_tag',
  'description_text',
  'gtfs_feed',
  'config_seed',
  'inferred_rule',
  'unavailable',
]);

export const FieldProvenanceSchema = z.record(
  z.string(),
  z.object({
    source: FieldProvenanceSourceEnum,
    detail: z.string().optional(),
  }),
);
export type FieldProvenance = z.infer<typeof FieldProvenanceSchema>;

export const ExtractedSalarySchema = z.object({
  raw: z.string().nullable(),
  min: z.number().nullable(),
  max: z.number().nullable(),
  currency: z.string().nullable(),
  period: z.enum(['annual', 'hourly', 'monthly']).nullable(),
  reasonCode: ReasonCodeEnum,
});
export type ExtractedSalary = z.infer<typeof ExtractedSalarySchema>;

export const LocationEvidenceSchema = z.object({
  rawText: z.string().nullable(),
  normalizedCity: z.string().nullable(),
  normalizedState: z.string().nullable(),
  postalCode: z.string().nullable(),
  country: z.string().nullable(),
  lat: z.number().nullable(),
  lon: z.number().nullable(),
  geocodingSource: z.string().nullable(),
  geocodingConfidence: z.enum(['high', 'medium', 'low', 'none']),
  nearestStationId: z.string().nullable(),
  nearestStationName: z.string().nullable(),
  straightLineMiles: z.number().nullable(),
  transitMinutes: z.number().nullable(),
  geoTier: GeoTierEnum,
  matchedRule: z.string(),
  workplaceType: WorkplaceTypeEnum,
  verificationStatus: z.enum(['verified', 'ambiguous', 'rejected', 'unverified']),
  verificationReason: ReasonCodeEnum,
});
export type LocationEvidence = z.infer<typeof LocationEvidenceSchema>;

export const DiscoveredJobSchema = z.object({
  sourceId: z.string().min(1),
  externalJobId: z.string().nullable(),
  structuredId: z.string().nullable(),
  rawUrl: z.string().url(),
  canonicalUrl: z.string().url(),
  applicationUrl: z.string().url().nullable(),
  titleRaw: z.string().min(1),
  titleNormalized: z.string().min(1),
  matchedTitleConfigIds: z.array(z.string()),
  companyName: z.string().min(1),
  descriptionFull: z.string(),
  descriptionHash: z.string().min(16),
  responsibilities: z.array(z.string()),
  qualifications: z.array(z.string()),
  preferredQualifications: z.array(z.string()),
  technologies: z.array(z.string()),
  employmentType: z.string().nullable(),
  employmentTypeReasonCode: ReasonCodeEnum,
  seniority: z.string().nullable(),
  seniorityReasonCode: ReasonCodeEnum,
  salary: ExtractedSalarySchema,
  postedAtUtc: z.string().nullable(),
  postedAtRaw: z.string().nullable(),
  postedAtReasonCode: ReasonCodeEnum,
  closingAtUtc: z.string().nullable(),
  retrievedAtUtc: z.string().min(1),
  status: JobStatusEnum,
  location: LocationEvidenceSchema,
  provenance: FieldProvenanceSchema,
});
export type DiscoveredJob = z.infer<typeof DiscoveredJobSchema>;

export const TransitStationSchema = z.object({
  station_id: z.string().min(1),
  name: z.string().min(1),
  lines: z.array(z.string()).min(1),
  corridor: z.string().min(1),
  status: StationStatusEnum,
  lat: z.number(),
  lon: z.number(),
  municipality: z.string().min(1),
  aliases: z.array(z.string()),
  gtfs_feed_version: z.string(),
});
export type TransitStation = z.infer<typeof TransitStationSchema>;

export const GeoThresholdsSchema = z.object({
  tier_1_direct_miles: z.number().positive(),
  tier_2_adjacent_miles: z.number().positive(),
  tier_2_max_transit_minutes: z.number().positive(),
  tier_3_extended_miles: z.number().positive(),
  tier_3_max_transit_minutes: z.number().positive(),
});
export type GeoThresholds = z.infer<typeof GeoThresholdsSchema>;
