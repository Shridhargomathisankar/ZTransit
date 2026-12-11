import { useCallback, useEffect, useState } from 'react';
import { Bus, Compass, Loader2, Pause, Play, Radio, RefreshCw } from 'lucide-react';
import { fetchLiveVehicles, fetchRouteSequence } from '../services/transitApi.ts';
import type { ApiMeta, DataSource, LiveVehicle, RouteDetails } from '../types/transit.ts';

interface LiveTrackerProps {
  source: DataSource;
  onSourceChange: (source: DataSource) => void;
  onApiMeta: (meta: ApiMeta) => void;
  onLiveDataLoaded: (payload: {
    vehicles: LiveVehicle[];
    routeDetails: RouteDetails | null;
  }) => void;
  onFocusVehicle: (vehicle: LiveVehicle) => void;
}

const POLL_INTERVAL_SECONDS = 15;
const PRESET_CHENNAI_LINES = ['21G', '570', 'M70', '29C', '27B'];
const PRESET_TFL_LINES = ['24', '38', '11', '73', '148'];

export function LiveTracker({
  source,
  onSourceChange,
  onApiMeta,
  onLiveDataLoaded,
  onFocusVehicle,
}: LiveTrackerProps) {
  const defaultRoute = source === 'chennai' ? '21G' : '24';
  const [routeId, setRouteId] = useState(defaultRoute);
  const [inputRoute, setInputRoute] = useState(defaultRoute);
  const [vehicles, setVehicles] = useState<LiveVehicle[]>([]);
  const [loading, setLoading] = useState(false);
  const [autoPoll, setAutoPoll] = useState(true);
  const [countdown, setCountdown] = useState(POLL_INTERVAL_SECONDS);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const nextDefault = source === 'chennai' ? '21G' : '24';
    setRouteId(nextDefault);
    setInputRoute(nextDefault);
  }, [source]);

  const pollLive = useCallback(
    async (targetRouteId: string) => {
      setLoading(true);
      setError(null);
      try {
        const [liveRes, seqRes] = await Promise.all([
          fetchLiveVehicles({ source, routeId: targetRouteId }),
          fetchRouteSequence({ source, routeId: targetRouteId, direction: 'outbound' }),
        ]);

        onApiMeta(liveRes.meta);
        if (!liveRes.ok) {
          setVehicles([]);
          onLiveDataLoaded({ vehicles: [], routeDetails: seqRes.data || null });
          setError(liveRes.error || 'Could not retrieve live vehicles');
          return;
        }

        if (liveRes.error) {
          setError(liveRes.error);
        }

        setVehicles(liveRes.data);
        onLiveDataLoaded({
          vehicles: liveRes.data,
          routeDetails: seqRes.ok ? seqRes.data : null,
        });
        setCountdown(POLL_INTERVAL_SECONDS);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Network error');
      } finally {
        setLoading(false);
      }
    },
    [source, onApiMeta, onLiveDataLoaded]
  );

  // Initial fetch whenever routeId or source changes
  useEffect(() => {
    pollLive(routeId);
  }, [routeId, pollLive]);

  // 15-second auto-poll timer
  useEffect(() => {
    if (!autoPoll) return;

    const timer = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          pollLive(routeId);
          return POLL_INTERVAL_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [autoPoll, routeId, pollLive]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputRoute.trim()) return;
    setRouteId(inputRoute.trim());
  };

  const presets = source === 'chennai' ? PRESET_CHENNAI_LINES : PRESET_TFL_LINES;

  return (
    <div className="flex h-full flex-col gap-3">
      {/* One-Click TfL Live London Banner when in Chennai mode */}
      {source === 'chennai' ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-[11px] text-sky-900">
          <span>
            Simulating Chennai MTC fleet corridor. Want real-time GPS vehicle predictions?
          </span>
          <button
            type="button"
            onClick={() => onSourceChange('tfl')}
            className="shrink-0 rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-sky-700"
          >
            Switch to TfL Live London Feed
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-900">
          <span>Streaming real-time vehicle predictions from TfL Unified API.</span>
          <button
            type="button"
            onClick={() => onSourceChange('chennai')}
            className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
          >
            Back to Chennai MTC
          </button>
        </div>
      )}

      {/* Route Input */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={inputRoute}
          onChange={(e) => setInputRoute(e.target.value)}
          placeholder={
            source === 'chennai'
              ? 'Chennai route ID (e.g. 21G, 570)...'
              : 'London bus route ID (e.g. 24, 38)...'
          }
          className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
        >
          Track
        </button>
      </form>

      {/* Preset Lines */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-medium text-slate-500">Live Lines:</span>
        {presets.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setInputRoute(id);
              setRouteId(id);
            }}
            className={`rounded-lg px-2 py-0.5 font-mono text-xs font-semibold transition ${
              routeId === id
                ? 'bg-red-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {id}
          </button>
        ))}
      </div>

      {/* Auto-poll Status Card */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Radio
              className={`h-4 w-4 ${
                autoPoll ? 'animate-pulse text-emerald-600' : 'text-slate-400'
              }`}
            />
            <div>
              <div className="text-xs font-bold text-slate-900">
                {vehicles.length} Active Vehicles · Route {routeId}
              </div>
              <div className="font-mono text-[11px] text-slate-500">
                {autoPoll ? `Auto-polling in ${countdown}s` : 'Auto-polling paused'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAutoPoll((v) => !v)}
              title={autoPoll ? 'Pause 15s polling' : 'Resume 15s polling'}
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
            >
              {autoPoll ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => pollLive(routeId)}
              disabled={loading}
              title="Refresh now"
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Countdown Progress Bar */}
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full bg-emerald-500 transition-all duration-1000"
            style={{
              width: autoPoll ? `${(countdown / POLL_INTERVAL_SECONDS) * 100}%` : '0%',
            }}
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          {error}
        </div>
      )}

      {/* Vehicle Cards */}
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
        {loading && vehicles.length === 0 ? (
          <div className="flex items-center justify-center py-10 text-xs text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-red-600" />
            Fetching live bus telemetry...
          </div>
        ) : (
          vehicles.map((v) => {
            const etaLabel =
              v.etaSeconds < 60 ? 'Due' : `${Math.round(v.etaSeconds / 60)} min`;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => onFocusVehicle(v)}
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left transition hover:border-red-400 hover:bg-red-50/30"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-600 text-white">
                    <Bus className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-slate-900">
                        {v.vehicleId}
                      </span>
                      {v.bearing !== undefined && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                          <Compass className="h-2.5 w-2.5" />
                          {v.bearing}°
                        </span>
                      )}
                    </div>
                    <div className="truncate text-[11px] font-medium text-slate-700">
                      To: {v.destination}
                    </div>
                    <div className="truncate text-[11px] text-slate-500">
                      Next: {v.nextStopName}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <span className="rounded-lg bg-emerald-50 px-2 py-1 font-mono text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                    {etaLabel}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
