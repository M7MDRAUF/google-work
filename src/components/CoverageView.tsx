import { useEffect, useState } from 'react';
import { formatLaDateTime, safeJsonParse } from '../types';

interface CoverageViewProps {
  refreshToken: number;
}

interface CoveragePayload {
  titles: Array<{
    id: string;
    raw_title: string;
    base_title: string;
    section: string;
    normalized_title: string;
    variants_json: string;
    abbreviations_json: string;
    disposition: string;
  }>;
  exclusionTerms: string[];
  lastRun: {
    run_id: string;
    started_at_utc: string;
    status: string;
  } | null;
  matrixSummary: Array<{
    geo_group_id: string;
    status: string;
    title_count: number;
    last_attempted_at_utc: string;
  }>;
}

export function CoverageView({ refreshToken }: CoverageViewProps) {
  const [data, setData] = useState<CoveragePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch('/api/coverage')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<CoveragePayload>;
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
  }, [refreshToken]);

  if (loading) return <div className="p-6 text-xs text-slate-500">Loading target titles & coverage matrix...</div>;
  if (error || !data) return <div className="p-6 text-xs text-red-600">Error: {error}</div>;

  return (
    <div className="space-y-5">
      <div className="border border-slate-200 rounded-md bg-white p-4 space-y-2">
        <h2 className="text-sm font-semibold text-slate-900">
          Target Job Titles & Exclusion Rules ({data.titles.length} Raw Entries)
        </h2>
        <p className="text-xs text-slate-600">
          Every title from <span className="font-mono">jobs_name_978c1a33.txt</span> is preserved verbatim and matched across hyphen/en-dash/space/level variants.
        </p>
        <div className="pt-2 border-t border-slate-200 text-xs text-slate-600">
          <span className="font-medium text-slate-800">Senior-level exclusions:</span>{' '}
          <span className="font-mono text-red-700">{data.exclusionTerms.join(' · ')}</span>
        </div>
      </div>

      <div className="border border-slate-200 rounded-md bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            TITLE_LOCATION_COVERAGE_MATRIX ({data.lastRun ? `Run ${data.lastRun.run_id}` : 'Awaiting first run'})
          </span>
          {data.lastRun && (
            <span className="text-xs font-mono text-slate-500">
              {formatLaDateTime(data.lastRun.started_at_utc)}
            </span>
          )}
        </div>
        {data.matrixSummary.length === 0 ? (
          <div className="p-6 text-xs text-slate-500">
            Run a discovery sweep to generate coverage matrix verification rows across all 82 titles and 19 geographic municipalities.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 px-4 font-medium">Geo Group</th>
                  <th className="py-2 px-3 font-medium">Coverage Status</th>
                  <th className="py-2 px-3 font-medium text-right">Titles Attempted</th>
                  <th className="py-2 px-4 font-medium">Last Attempted (PT)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {data.matrixSummary.map((row) => (
                  <tr key={`${row.geo_group_id}-${row.status}`}>
                    <td className="py-2 px-4 font-mono text-slate-800">{row.geo_group_id}</td>
                    <td className="py-2 px-3 font-mono text-emerald-700">{row.status}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900">
                      {row.title_count} / {data.titles.length}
                    </td>
                    <td className="py-2 px-4 font-mono tabular-nums text-slate-500">
                      {formatLaDateTime(row.last_attempted_at_utc)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="border border-slate-200 rounded-md bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
          82 Normalized Title Rules
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 px-4 font-medium">ID</th>
                <th className="py-2 px-3 font-medium">Section</th>
                <th className="py-2 px-3 font-medium">Raw Title</th>
                <th className="py-2 px-3 font-medium">Normalized Base</th>
                <th className="py-2 px-4 font-medium">Variants & Abbreviations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {data.titles.map((t) => {
                const variants = safeJsonParse<string[]>(t.variants_json, []);
                const abbrs = safeJsonParse<string[]>(t.abbreviations_json, []);
                return (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="py-2 px-4 font-mono text-slate-600">{t.id}</td>
                    <td className="py-2 px-3 text-slate-600">{t.section}</td>
                    <td className="py-2 px-3 font-medium text-slate-900">{t.raw_title}</td>
                    <td className="py-2 px-3 font-mono text-slate-700">{t.normalized_title}</td>
                    <td className="py-2 px-4 text-slate-500">
                      {[...variants.slice(0, 3), ...abbrs].join(' · ') || 'Exact phrase match'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
