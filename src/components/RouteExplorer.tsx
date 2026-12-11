import { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Bus, Clock, Loader2, MapPin, Search } from 'lucide-react';
import { fetchRouteSequence, fetchRoutes } from '../services/transitApi.ts';
import type {
  ApiMeta,
  DataSource,
  RouteDetails,
  TransitRoute,
  TransitStop,
} from '../types/transit.ts';

interface RouteExplorerProps {
  source: DataSource;
  onApiMeta: (meta: ApiMeta) => void;
  onRouteLoaded: (details: RouteDetails) => void;
  onFocusStop: (stop: TransitStop) => void;
  onViewStopSchedule: (stop: TransitStop) => void;
}

const PRESET_CHENNAI_ROUTES = ['21G', '27B', '29C', 'M70', '570'];
const PRESET_TFL_ROUTES = ['24', '11', '38', '73', '139'];

export function RouteExplorer({
  source,
  onApiMeta,
  onRouteLoaded,
  onFocusStop,
  onViewStopSchedule,
}: RouteExplorerProps) {
  const [query, setQuery] = useState('');
  const [routes, setRoutes] = useState<TransitRoute[]>([]);
  const [suggestions, setSuggestions] = useState<TransitRoute[]>([]);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<TransitRoute | null>(null);
  const [direction, setDirection] = useState<'outbound' | 'inbound'>('outbound');
  const [details, setDetails] = useState<RouteDetails | null>(null);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingSeq, setLoadingSeq] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const skipSuggestRef = useRef(false);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSuggestOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Debounced 250ms autocomplete dropdown for route numbers & corridor names
  useEffect(() => {
    if (skipSuggestRef.current) {
      skipSuggestRef.current = false;
      return;
    }

    const q = query.trim();
    if (!q) {
      setSuggestions([]);
      setSuggestOpen(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetchRoutes({ source, q });
        if (res.ok) {
          setSuggestions(res.data.slice(0, 8));
          setSuggestOpen(res.data.length > 0);
        }
      } catch {
        // ignore transient typing failures
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [query, source]);

  const loadRouteList = async (searchTerm: string) => {
    setLoadingList(true);
    setError(null);
    setSuggestOpen(false);
    try {
      const res = await fetchRoutes({ source, q: searchTerm });
      onApiMeta(res.meta);
      if (!res.ok) {
        setRoutes([]);
        setError(res.error || 'Failed to load routes');
        return;
      }
      setRoutes(res.data);
      if (res.data.length > 0) {
        await loadSequence(res.data[0], direction);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoadingList(false);
    }
  };

  const loadSequence = async (route: TransitRoute, dir: 'outbound' | 'inbound') => {
    setSelectedRoute(route);
    setSuggestOpen(false);
    setLoadingSeq(true);
    setError(null);
    try {
      const res = await fetchRouteSequence({
        source,
        routeId: route.id,
        direction: dir,
      });
      onApiMeta(res.meta);
      if (!res.ok || !res.data) {
        setError(res.error || 'Unable to load route geometry');
        return;
      }
      setDetails(res.data);
      onRouteLoaded(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoadingSeq(false);
    }
  };

  useEffect(() => {
    const defaultQ = source === 'tfl' ? '24' : '';
    skipSuggestRef.current = true;
    setQuery(defaultQ);
    setSuggestions([]);
    setSuggestOpen(false);
    setSelectedRoute(null);
    setDetails(null);
    setError(null);

    (async () => {
      setLoadingList(true);
      try {
        const res = await fetchRoutes({ source, q: defaultQ });
        onApiMeta(res.meta);
        if (!res.ok) {
          setRoutes([]);
          setError(res.error || 'Failed to load routes');
          return;
        }
        setRoutes(res.data);
        const initial =
          source === 'tfl'
            ? res.data.find((r) => r.id === '24') || res.data[0]
            : res.data.find((r) => r.id === '21G') || res.data[0];
        if (initial) {
          await loadSequence(initial, 'outbound');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Network error');
      } finally {
        setLoadingList(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadRouteList(query);
  };

  const handleDirectionToggle = () => {
    const nextDir = direction === 'outbound' ? 'inbound' : 'outbound';
    setDirection(nextDir);
    if (selectedRoute) {
      loadSequence(selectedRoute, nextDir);
    }
  };

  const handleSelectSuggestion = (route: TransitRoute) => {
    skipSuggestRef.current = true;
    setQuery(route.shortName);
    setSuggestOpen(false);
    loadSequence(route, direction);
  };

  const presets = source === 'chennai' ? PRESET_CHENNAI_ROUTES : PRESET_TFL_ROUTES;

  return (
    <div className="flex h-full flex-col gap-3">
      {/* Search Bar with Autocomplete Dropdown */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <div ref={searchBoxRef} className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onFocus={() => {
              if (suggestions.length > 0) setSuggestOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setSuggestOpen(false);
            }}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              source === 'chennai'
                ? 'Search Chennai MTC (e.g. 21, TAM, CMBT)...'
                : 'Search London bus (e.g. 24, 38, Camden)...'
            }
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
          />

          {suggestOpen && suggestions.length > 0 && (
            <ul
              role="listbox"
              className="absolute left-0 right-0 top-full z-50 mt-1 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl"
            >
              {suggestions.map((route) => (
                <li key={route.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectSuggestion(route)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition hover:bg-slate-50"
                  >
                    <span className="inline-flex min-w-[2.25rem] items-center justify-center rounded-md bg-red-600 px-1.5 py-0.5 font-mono text-xs font-bold text-white">
                      {route.shortName}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold text-slate-900">
                        {route.longName}
                      </div>
                      <div className="truncate text-[11px] text-slate-500">
                        {route.operator || route.mode}
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button
          type="submit"
          disabled={loadingList}
          className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
        >
          {loadingList ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Find'}
        </button>
      </form>

      {/* Popular Presets */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-medium text-slate-500">Popular:</span>
        {presets.map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => {
              skipSuggestRef.current = true;
              setQuery(num);
              loadSequence(
                { id: num, shortName: num, longName: `Route ${num}`, mode: 'bus' },
                direction
              );
            }}
            className={`rounded-lg px-2 py-0.5 font-mono text-xs font-semibold transition ${
              selectedRoute?.id === num
                ? 'bg-red-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {num}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          {error}
        </div>
      )}

      {/* Matching Routes Strip */}
      {routes.length > 0 && (
        <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
          {routes.slice(0, 12).map((route) => {
            const active = selectedRoute?.id === route.id;
            return (
              <button
                key={route.id}
                type="button"
                onClick={() => loadSequence(route, direction)}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                  active
                    ? 'border-red-500 bg-red-50/70 ring-1 ring-red-500/30'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`inline-flex min-w-[2.5rem] items-center justify-center rounded-lg px-2 py-0.5 font-mono text-xs font-bold ${
                      active ? 'bg-red-600 text-white' : 'bg-slate-900 text-white'
                    }`}
                  >
                    {route.shortName}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-slate-900">
                      {route.longName}
                    </div>
                    <div className="truncate text-[11px] text-slate-500">
                      {route.operator || route.mode}
                    </div>
                  </div>
                </div>
                <Bus className="h-4 w-4 shrink-0 text-slate-400" />
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Route Header + Direction Toggle */}
      {selectedRoute && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <div>
            <div className="text-xs font-bold text-slate-900">
              Route {selectedRoute.shortName} ·{' '}
              <span className="capitalize text-red-600">{direction}</span>
            </div>
            <div className="text-[11px] text-slate-500">
              {loadingSeq
                ? 'Loading road-snapped corridor...'
                : `${details?.stops.length || 0} stops mapped`}
            </div>
          </div>
          <button
            type="button"
            onClick={handleDirectionToggle}
            disabled={loadingSeq}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-100 disabled:opacity-50"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 text-red-600" />
            Flip
          </button>
        </div>
      )}

      {/* Ordered Stop List */}
      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        {loadingSeq ? (
          <div className="flex items-center justify-center py-10 text-xs text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-red-600" />
            Fetching ordered route stops & geometry...
          </div>
        ) : details && details.stops.length > 0 ? (
          <ol className="relative ml-2.5 space-y-2 border-l-2 border-red-200 pl-4">
            {details.stops.map((stop, idx) => (
              <li key={`${stop.id}-${idx}`} className="relative">
                <span className="absolute -left-[21px] top-2.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-red-600 shadow-xs" />
                <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2 hover:border-sky-300 hover:bg-sky-50/30">
                  <button
                    type="button"
                    onClick={() => onFocusStop(stop)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] font-bold text-slate-400">
                        #{stop.sequence || idx + 1}
                      </span>
                      <span className="truncate text-xs font-semibold text-slate-900">
                        {stop.name}
                      </span>
                      {stop.stopLetter && (
                        <span className="rounded bg-red-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-red-700">
                          {stop.stopLetter}
                        </span>
                      )}
                    </div>
                    {stop.towards && (
                      <div className="truncate text-[11px] text-slate-500">
                        Towards {stop.towards}
                      </div>
                    )}
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onFocusStop(stop)}
                      title="Locate on map"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-sky-600"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onViewStopSchedule(stop)}
                      title="View schedules at this stop"
                      className="rounded-lg bg-sky-50 px-2 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-100"
                    >
                      <Clock className="mr-1 inline h-3 w-3" />
                      Times
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          !loadingList &&
          !error && (
            <div className="py-10 text-center text-xs text-slate-400">
              Search and select a route to explore its stops and map polyline.
            </div>
          )
        )}
      </div>
    </div>
  );
}
