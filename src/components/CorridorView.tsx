import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { formatLaDateTime, safeJsonParse, type TransitStation } from '../types';

interface CorridorViewProps {
  refreshToken: number;
  onSyncGtfs: () => void;
  runningAction: string | null;
}

interface CorridorPayload {
  thresholds: {
    tier_1_direct_miles: number;
    tier_2_adjacent_miles: number;
    tier_2_max_transit_minutes: number;
    tier_3_extended_miles: number;
    tier_3_max_transit_minutes: number;
  };
  municipalities: string[];
  stations: TransitStation[];
  changelog: Array<{
    id: number;
    station_id: string;
    change_type: string;
    detected_at_utc: string;
  }>;
}

export function CorridorView({ refreshToken, onSyncGtfs, runningAction }: CorridorViewProps) {
  const [data, setData] = useState<CorridorPayload | null>(null);
  const [selectedStation, setSelectedStation] = useState<TransitStation | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch('/api/corridor')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<CorridorPayload>;
      })
      .then((payload) => {
        if (!cancelled) {
          setData(payload);
          setSelectedStation(payload.stations[0] ?? null);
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

  if (loading) return <div className="p-6 text-xs text-slate-500">Loading Sound Transit corridor data...</div>;
  if (error || !data) return <div className="p-6 text-xs text-red-600">Failed to load corridor: {error}</div>;

  const projectCoords = (lat: number, lon: number) => {
    // Bounding box covering Lynnwood (47.814) to Federal Way (47.319), Seattle (-122.36) to Redmond (-122.10)
    const x = 60 + ((lon - -122.37) / (-122.09 - -122.37)) * 680;
    const y = 30 + ((47.825 - lat) / (47.825 - 47.31)) * 300;
    return { x, y };
  };

  return (
    <div className="space-y-5">
      <div className="border border-slate-200 rounded-md bg-white p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Sound Transit Link 1 Line & 2 Line Corridor Scope
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Station coordinates synced from official Sound Transit rail GTFS ({data.stations[0]?.gtfs_feed_version ?? 'SC-Fall-2026.6'}). Tier thresholds are deterministic and configurable.
          </p>
        </div>
        <button
          type="button"
          onClick={onSyncGtfs}
          disabled={runningAction !== null}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 bg-white text-slate-800 text-xs font-medium hover:bg-slate-50 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${runningAction === 'gtfs' ? 'animate-spin' : ''}`} />
          <span>{runningAction === 'gtfs' ? 'Syncing GTFS...' : 'Sync Official GTFS'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 border border-slate-200 rounded-md bg-white p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Corridor Station Topology (1 Line & 2 Line)
            </h3>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" /> 1 Line
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" /> 2 Line
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-900 inline-block" /> 1 &amp; 2 Line
              </span>
            </div>
          </div>

          <svg
            viewBox="0 0 800 360"
            role="img"
            aria-label="Schematic plot of Sound Transit Link 1 Line and 2 Line stations"
            className="w-full h-72 bg-slate-50 border border-slate-200 rounded"
          >
            {data.stations.map((stn) => {
              const { x, y } = projectCoords(stn.lat, stn.lon);
              const lines = safeJsonParse<string[]>(stn.lines_json, []);
              const has2Line = lines.includes('2 Line');
              const has1Line = lines.includes('1 Line');
              const isSelected = selectedStation?.station_id === stn.station_id;
              const fill = has1Line && has2Line ? '#0F172A' : has2Line ? '#2563EB' : '#059669';
              const jobCount = Number(stn.matched_job_count ?? 0);

              return (
                <g
                  key={stn.station_id}
                  onClick={() => setSelectedStation(stn)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 7 : jobCount > 0 ? 6 : 4.5}
                    fill={fill}
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                  {(isSelected || jobCount > 0 || stn.station_id === 'N23' || stn.station_id === 'S07' || stn.station_id === 'E23') && (
                    <text
                      x={x + 10}
                      y={y + 3}
                      fontSize="10"
                      fill="#0F172A"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {stn.name}
                      {jobCount > 0 ? ` · ${jobCount}` : ''}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {selectedStation && (
            <div className="mt-3 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-semibold text-slate-900">{selectedStation.name}</span>{' '}
                <span className="font-mono text-slate-500">({selectedStation.station_id})</span> ·{' '}
                <span className="text-slate-600">{selectedStation.municipality}</span>
              </div>
              <div className="font-mono text-slate-600 tabular-nums">
                {selectedStation.lat.toFixed(4)}, {selectedStation.lon.toFixed(4)} ·{' '}
                {safeJsonParse<string[]>(selectedStation.lines_json, []).join(' / ')} ·{' '}
                {selectedStation.matched_job_count ?? 0} in-scope jobs
              </div>
            </div>
          )}
        </div>

        <div className="border border-slate-200 rounded-md bg-white p-4 space-y-4">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Deterministic Tier Thresholds
            </h3>
            <dl className="mt-2.5 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-600">Tier 1 · Direct Link Corridor</dt>
                <dd className="font-mono tabular-nums font-medium text-slate-900">
                  &le; {data.thresholds.tier_1_direct_miles} mi / city match
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Tier 2 · Adjacent Communities</dt>
                <dd className="font-mono tabular-nums font-medium text-slate-900">
                  &le; {data.thresholds.tier_2_adjacent_miles} mi straight-line
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Tier 3 · Extended Transit-Fed</dt>
                <dd className="font-mono tabular-nums font-medium text-slate-900">
                  &le; {data.thresholds.tier_3_extended_miles} mi straight-line
                </dd>
              </div>
            </dl>
          </div>

          <div className="pt-3 border-t border-slate-200">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              In-Scope Municipalities ({data.municipalities.length})
            </h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              {data.municipalities.join(' · ')}
            </p>
          </div>

          <div className="pt-3 border-t border-slate-200">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Recent GTFS Changelog
            </h3>
            {data.changelog.length === 0 ? (
              <p className="mt-1.5 text-xs text-slate-500">No station changes since last verification.</p>
            ) : (
              <ul className="mt-1.5 space-y-1 text-xs font-mono text-slate-600">
                {data.changelog.slice(0, 6).map((c) => (
                  <li key={c.id}>
                    {c.station_id} · {c.change_type} · {formatLaDateTime(c.detected_at_utc)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="border border-slate-200 rounded-md bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Operational Link Stations ({data.stations.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="py-2 px-4 font-medium">Station ID</th>
                <th className="py-2 px-3 font-medium">Station Name</th>
                <th className="py-2 px-3 font-medium">Lines</th>
                <th className="py-2 px-3 font-medium">Corridor & Municipality</th>
                <th className="py-2 px-3 font-medium">Status</th>
                <th className="py-2 px-4 font-medium text-right">Matched Jobs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {data.stations.map((stn) => (
                <tr key={stn.station_id} className="hover:bg-slate-50/70">
                  <td className="py-2 px-4 font-mono text-slate-700">{stn.station_id}</td>
                  <td className="py-2 px-3 font-medium text-slate-900">{stn.name}</td>
                  <td className="py-2 px-3 font-mono text-slate-600">
                    {safeJsonParse<string[]>(stn.lines_json, []).join(', ')}
                  </td>
                  <td className="py-2 px-3 text-slate-600">
                    {stn.corridor} · {stn.municipality}
                  </td>
                  <td className="py-2 px-3 font-mono text-emerald-700">{stn.status}</td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-800">
                    {stn.matched_job_count ?? 0}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
