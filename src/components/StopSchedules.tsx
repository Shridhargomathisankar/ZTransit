import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Clock,
  Loader2,
  LocateFixed,
  MapPin,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { fetchStopArrivals, fetchStops } from '../services/transitApi.ts';
import { PlaceAutocomplete } from './PlaceAutocomplete.tsx';
import type {
  ApiMeta,
  DataSource,
  PlaceSuggestion,
  StopArrival,
  TransitStop,
} from '../types/transit.ts';

interface StopSchedulesProps {
  source: DataSource;
  preselectedStop?: TransitStop | null;
  userLocation: [number, number] | null;
  userAreaLabel: string | null;
  userAccuracyMeters: number | null;
  isManualPin: boolean;
  locating: boolean;
  diagnosticToast: string | null;
  onUseCurrentLocation: () => void;
  onApiMeta: (meta: ApiMeta) => void;
  onStopsLoaded: (stops: TransitStop[]) => void;
  onFocusStop: (stop: TransitStop) => void;
}

export function StopSchedules({
  source,
  preselectedStop,
  userLocation,
  userAreaLabel,
  userAccuracyMeters,
  isManualPin,
  locating,
  diagnosticToast,
  onUseCurrentLocation,
  onApiMeta,
  onStopsLoaded,
  onFocusStop,
}: StopSchedulesProps) {
  const [query, setQuery] = useState('');
  const [stops, setStops] = useState<TransitStop[]>([]);
  const [selectedStop, setSelectedStop] = useState<TransitStop | null>(preselectedStop || null);
  const [arrivals, setArrivals] = useState<StopArrival[]>([]);
  const [loadingStops, setLoadingStops] = useState(false);
  const [loadingArrivals, setLoadingArrivals] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadArrivalsForStop = async (stop: TransitStop, focus = true) => {
    setSelectedStop(stop);
    if (focus) onFocusStop(stop);
    setLoadingArrivals(true);
    setError(null);
    try {
      const res = await fetchStopArrivals({ source, stopId: stop.id });
      onApiMeta(res.meta);
      if (!res.ok) {
        setArrivals([]);
        setError(res.error || 'Could not load arrivals');
        return;
      }
      setArrivals(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoadingArrivals(false);
    }
  };

  const loadStops = async (
    opts: { q?: string; lat?: number; lon?: number; radius?: number },
    preserveMapFocus = false
  ) => {
    setLoadingStops(true);
    setError(null);
    try {
      const res = await fetchStops({ source, ...opts });
      onApiMeta(res.meta);
      if (!res.ok) {
        setStops([]);
        setError(res.error || 'Could not load stops');
        return;
      }
      setStops(res.data);
      onStopsLoaded(res.data);
      if (res.data.length > 0 && !preselectedStop) {
        await loadArrivalsForStop(res.data[0], !preserveMapFocus);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoadingStops(false);
    }
  };

  useEffect(() => {
    if (preselectedStop) {
      setStops((prev) =>
        prev.some((s) => s.id === preselectedStop.id) ? prev : [preselectedStop, ...prev]
      );
      loadArrivalsForStop(preselectedStop);
      return;
    }

    if (userLocation) {
      loadStops({ lat: userLocation[0], lon: userLocation[1], radius: 1500 }, true);
      return;
    }

    setArrivals([]);
    setQuery('');
    if (source === 'chennai') {
      loadStops({ lat: 13.0827, lon: 80.2707, radius: 5000 });
    } else {
      loadStops({ lat: 51.5074, lon: -0.1278, radius: 450 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, preselectedStop?.id]);

  // Reload nearest stops whenever userLocation updates
  useEffect(() => {
    if (!userLocation) return;
    setQuery('');
    loadStops({ lat: userLocation[0], lon: userLocation[1], radius: 1500 }, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userLocation]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      loadStops(
        source === 'chennai'
          ? { lat: 13.0827, lon: 80.2707, radius: 5000 }
          : { lat: 51.5074, lon: -0.1278, radius: 450 }
      );
      return;
    }
    loadStops({ q: query.trim() });
  };

  const handleSuggestionSelect = (item: PlaceSuggestion) => {
    if (item.lat !== undefined && item.lon !== undefined && item.kind === 'place') {
      loadStops({ lat: item.lat, lon: item.lon, radius: 2000 });
    } else {
      loadStops({ q: item.label });
    }
  };

  return (
    <div className="flex h-full flex-col gap-3">
      {/* High-Accuracy GPS CTA */}
      <button
        type="button"
        onClick={onUseCurrentLocation}
        disabled={locating}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
      >
        {locating ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <LocateFixed className="h-4 w-4" />
        )}
        <span>
          {locating
            ? 'Refining High-Accuracy GPS Lock...'
            : 'Use My Current Location'}
        </span>
      </button>

      {/* Reverse-Geocoded Location & Accuracy Badge */}
      {userLocation && (
        <div className="space-y-1 rounded-xl border border-blue-200 bg-blue-50/80 px-3 py-2 text-[11px] text-blue-900">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-semibold">
              {userAreaLabel || `${userLocation[0].toFixed(4)}, ${userLocation[1].toFixed(4)}`}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
              <ShieldCheck className="h-3 w-3" />
              {isManualPin
                ? 'Manual Pin'
                : userAccuracyMeters !== null
                  ? `GPS Locked • ±${userAccuracyMeters}m`
                  : 'Default Hub'}
            </span>
          </div>
          <p className="text-[10px] text-blue-700">
            Location detected — drag the blue pin or click the map to fine-tune your exact spot.
          </p>
        </div>
      )}

      {/* Diagnostic Toast if Coarse IP or Permission Issue */}
      {diagnosticToast && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>{diagnosticToast}</span>
        </div>
      )}

      {/* Search Any Place / Stop with Instant Autocomplete */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <PlaceAutocomplete
          source={source}
          value={query}
          onChange={setQuery}
          onSelect={handleSuggestionSelect}
          showSearchIcon
          ariaLabel="Search bus stop or area"
          placeholder={
            source === 'chennai'
              ? 'Type any place/stop (e.g. Anna, Vel, TAM)...'
              : 'Search London bus stop (e.g. Trafalgar Square)...'
          }
        />
        <button
          type="submit"
          disabled={loadingStops}
          className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {loadingStops ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Search'}
        </button>
      </form>

      {/* Quick Area Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() =>
            loadStops(
              source === 'chennai'
                ? { lat: 13.0827, lon: 80.2707, radius: 5000 }
                : { lat: 51.5074, lon: -0.1278, radius: 450 }
            )
          }
          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
        >
          <MapPin className="h-3 w-3 text-sky-600" />
          {source === 'chennai' ? 'Chennai Central' : 'Central London'}
        </button>
        {source === 'chennai' &&
          ['Tambaram', 'Anna Nagar', 'Velachery', 'T. Nagar'].map((area) => (
            <button
              key={area}
              type="button"
              onClick={() => {
                setQuery(area);
                loadStops({ q: area });
              }}
              className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
            >
              {area}
            </button>
          ))}
      </div>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          {error}
        </div>
      )}

      {/* Stops Selector List */}
      <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
        {stops.map((stop) => {
          const active = selectedStop?.id === stop.id;
          return (
            <button
              key={stop.id}
              type="button"
              onClick={() => loadArrivalsForStop(stop)}
              className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                active
                  ? 'border-sky-500 bg-sky-50/70 ring-1 ring-sky-500/20'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-semibold text-slate-900">{stop.name}</span>
                  {stop.stopLetter && (
                    <span className="rounded bg-red-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      {stop.stopLetter}
                    </span>
                  )}
                </div>
                <div className="truncate text-[11px] text-slate-500">
                  {stop.lines?.length
                    ? `Routes: ${stop.lines.slice(0, 6).join(', ')}`
                    : stop.towards
                      ? `Towards ${stop.towards}`
                      : stop.id}
                </div>
              </div>
              {stop.distanceMeters !== undefined && (
                <span className="ml-2 shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                  {(stop.distanceMeters / 1000).toFixed(2)} km
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Arrival Countdown Board */}
      <div className="flex min-h-0 flex-1 flex-col rounded-xl border border-slate-200 bg-slate-950 text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-2.5">
          <div className="min-w-0">
            <div className="truncate text-xs font-bold text-white">
              {selectedStop ? selectedStop.name : 'Select a stop'}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-emerald-400">
              {source === 'chennai' ? 'MTC Chennai Schedule Board' : 'TfL Live Countdown'}
            </div>
          </div>
          {selectedStop && (
            <button
              type="button"
              onClick={() => loadArrivalsForStop(selectedStop)}
              disabled={loadingArrivals}
              title="Refresh arrivals"
              className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 hover:text-white"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingArrivals ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>

        <div className="min-h-0 flex-1 divide-y divide-slate-800/80 overflow-y-auto">
          {loadingArrivals ? (
            <div className="flex items-center justify-center py-8 text-xs text-slate-400">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-emerald-400" />
              Loading arrival schedule...
            </div>
          ) : arrivals.length > 0 ? (
            arrivals.map((arr) => (
              <div key={arr.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="inline-flex min-w-[2.75rem] items-center justify-center rounded-md bg-red-600 px-2 py-0.5 font-mono text-xs font-bold text-white">
                    {arr.lineName}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-slate-100">
                      {arr.destination}
                    </div>
                    <div className="truncate font-mono text-[10px] text-slate-400">
                      {arr.vehicleId ? `Bus ${arr.vehicleId}` : 'Scheduled'} ·{' '}
                      {arr.towards ? `${arr.towards} · ` : ''}
                      {arr.expectedTime
                        ? new Date(arr.expectedTime).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : ''}
                    </div>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-xs font-bold ${
                      arr.etaMinutes <= 2
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    {arr.etaMinutes <= 0 ? 'Due' : `${arr.etaMinutes} min`}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="py-8 text-center text-xs text-slate-400">
              {selectedStop
                ? 'No upcoming departures reported in this window.'
                : 'Choose a bus stop above to see schedules.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
