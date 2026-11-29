import { useEffect, useState } from 'react';
import { ExternalLink, X } from 'lucide-react';
import {
  formatGeoTierLabel,
  formatLaDateTime,
  formatWorkplaceLabel,
  safeJsonParse,
  type JobDetail,
} from '../types';

interface JobDetailDrawerProps {
  jobId: number | null;
  onClose: () => void;
}

interface DetailPayload {
  job: JobDetail;
  observations: Array<{
    id: number;
    run_id: string;
    observed_at_utc: string;
    is_new_in_run: number;
    dedup_rule: string;
  }>;
  dedupDecisions: Array<{
    id: number;
    run_id: string;
    rule_applied: string;
    outcome: string;
    created_at_utc: string;
  }>;
}

export function JobDetailDrawer({ jobId, onClose }: JobDetailDrawerProps) {
  const [data, setData] = useState<DetailPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!jobId) {
      setData(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(`/api/jobs/${jobId}`)
      .then((r) => {
        if (!r.ok) throw new Error(`Failed to load job #${jobId} (HTTP ${r.status})`);
        return r.json() as Promise<DetailPayload>;
      })
      .then((payload) => {
        if (!cancelled) {
          setData(payload);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [jobId]);

  if (!jobId) return null;

  const job = data?.job;
  const responsibilities = safeJsonParse<string[]>(job?.responsibilities_json, []);
  const qualifications = safeJsonParse<string[]>(job?.qualifications_json, []);
  const preferred = safeJsonParse<string[]>(job?.preferred_qualifications_json, []);
  const technologies = safeJsonParse<string[]>(job?.technologies_json, []);
  const matchedTitles = safeJsonParse<string[]>(job?.matched_title_config_ids_json, []);
  const provenance = safeJsonParse<Record<string, { source: string; detail?: string }>>(
    job?.provenance_json,
    {},
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/30"
      role="dialog"
      aria-modal="true"
      aria-label={job ? `Job details for ${job.title_raw}` : 'Job details'}
    >
      <div className="w-full max-w-2xl bg-white h-full border-l border-slate-200 flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs font-mono text-slate-500">
              {job ? `${job.company_name} · ${job.source_id}` : `Job #${jobId}`}
            </div>
            <h2 className="mt-1 text-lg font-semibold text-slate-900 leading-snug">
              {job?.title_raw ?? 'Loading job details...'}
            </h2>
            {job && job.title_normalized !== job.title_raw && (
              <p className="mt-0.5 text-xs text-slate-500">
                Normalized: <span className="font-medium text-slate-700">{job.title_normalized}</span>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close job details"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6 text-sm">
          {loading && <p className="text-slate-500">Loading verified job record...</p>}
          {error && <p className="text-red-600">{error}</p>}

          {job && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border border-slate-200 rounded-md p-4 bg-slate-50/50">
                <div>
                  <div className="text-xs text-slate-500">Geo Scope Tier</div>
                  <div className="mt-0.5 font-medium text-slate-900">{formatGeoTierLabel(job.geo_tier)}</div>
                  <div className="text-xs text-slate-500 mt-0.5 font-mono">{job.geo_matched_rule}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Nearest Link Station</div>
                  <div className="mt-0.5 font-medium text-slate-900">
                    {job.nearest_station_name ?? 'N/A'}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                    {job.straight_line_miles != null
                      ? `${job.straight_line_miles.toFixed(2)} mi straight-line`
                      : 'Distance unavailable'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Workplace & Role</div>
                  <div className="mt-0.5 font-medium text-slate-900">
                    {formatWorkplaceLabel(job.workplace_type)}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {job.employment_type ?? 'Unspecified'} · {job.seniority ?? 'Entry/Unlabeled'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Published Date</div>
                  <div className="mt-0.5 font-mono text-xs text-slate-900 tabular-nums">
                    {job.posted_at_utc ? formatLaDateTime(job.posted_at_utc) : `Not published (${job.posted_at_reason_code})`}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">First Seen / Last Seen</div>
                  <div className="mt-0.5 font-mono text-xs text-slate-900 tabular-nums">
                    {formatLaDateTime(job.first_seen_at_utc)}
                  </div>
                  <div className="font-mono text-xs text-slate-500 tabular-nums">
                    Last: {formatLaDateTime(job.last_seen_at_utc)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Compensation</div>
                  <div className="mt-0.5 font-mono text-xs text-slate-900 tabular-nums">
                    {job.salary_raw ?? `Not published (${job.salary_reason_code})`}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div className="text-xs text-slate-600 space-y-0.5">
                  <div>
                    Location raw: <span className="font-medium text-slate-900">{job.location_raw ?? 'Not published'}</span>
                  </div>
                  <div className="font-mono text-slate-500">
                    Matched title IDs: {matchedTitles.join(', ') || 'None'} · External ID: {job.external_job_id ?? 'None'}
                  </div>
                </div>
                <a
                  href={job.application_url || job.canonical_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <span>Open Original Posting</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {technologies.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Extracted Technologies
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-800 font-mono">
                    {technologies.join(' · ')}
                  </p>
                </div>
              )}

              {responsibilities.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Responsibilities
                  </h3>
                  <ul className="mt-2 space-y-1.5 list-disc pl-5 text-slate-700">
                    {responsibilities.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {qualifications.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Required Qualifications
                  </h3>
                  <ul className="mt-2 space-y-1.5 list-disc pl-5 text-slate-700">
                    {qualifications.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {preferred.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Preferred Qualifications
                  </h3>
                  <ul className="mt-2 space-y-1.5 list-disc pl-5 text-slate-700">
                    {preferred.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Full Description Excerpt
                </h3>
                <div className="mt-2 p-3.5 rounded-md border border-slate-200 bg-slate-50 text-xs text-slate-700 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
                  {job.description_full || 'No description text stored.'}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Field Provenance & Audit Trail
                </h3>
                <div className="mt-2 border border-slate-200 rounded-md overflow-hidden">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-2 px-3 font-medium">Field</th>
                        <th className="py-2 px-3 font-medium">Source</th>
                        <th className="py-2 px-3 font-medium">Detail</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {Object.entries(provenance).map(([field, p]) => (
                        <tr key={field}>
                          <td className="py-1.5 px-3 font-mono text-slate-800">{field}</td>
                          <td className="py-1.5 px-3 font-mono text-slate-600">{p.source}</td>
                          <td className="py-1.5 px-3 text-slate-600">{p.detail ?? '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {data?.dedupDecisions && data.dedupDecisions.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Dedup & Observation History
                  </h3>
                  <ul className="mt-2 space-y-1 text-xs font-mono text-slate-600">
                    {data.dedupDecisions.map((d) => (
                      <li key={d.id}>
                        {formatLaDateTime(d.created_at_utc)} · {d.outcome} ({d.rule_applied}) · {d.run_id}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
