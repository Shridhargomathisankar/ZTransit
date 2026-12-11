import { useEffect, useState } from 'react';
import { ArrowUpDown, Bus, Footprints, Loader2, Navigation, Route, TrainFront } from 'lucide-react';
import { fetchJourneyPlan } from '../services/transitApi.ts';
import { PlaceAutocomplete } from './PlaceAutocomplete.tsx';
import type { ApiMeta, DataSource, JourneyOption } from '../types/transit.ts';

interface JourneyPlannerProps {
  source: DataSource;
  onApiMeta: (meta: ApiMeta) => void;
  onJourneySelected: (journey: JourneyOption | null) => void;
}

const CHENNAI_PRESETS = [
  { label: 'Tambaram → T. Nagar', from: 'Tambaram', to: 'T. Nagar' },
  { label: 'CMBT → Kelambakkam', from: 'CMBT', to: 'Kelambakkam' },
  { label: 'Anna Nagar → Velachery', from: 'Anna Nagar', to: 'Velachery' },
];

const TFL_PRESETS = [
  { label: 'Trafalgar Sq → Waterloo', from: 'Trafalgar Square', to: 'Waterloo Station' },
  { label: 'Victoria → Camden', from: 'Victoria Station', to: 'Camden Town' },
  { label: 'Paddington → King’s Cross', from: 'Paddington Station', to: 'Kings Cross' },
];

function formatTime(iso: string): string {
  if (!iso) return '--:--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function ModeIcon({ mode }: { mode: string }) {
  const m = mode.toLowerCase();
  if (m === 'walking' || m === 'walk') return <Footprints className="h-3.5 w-3.5 text-slate-500" />;
  if (m === 'tube' || m === 'metro' || m === 'rail' || m === 'dlr' || m === 'overground') {
    return <TrainFront className="h-3.5 w-3.5 text-blue-600" />;
  }
  return <Bus className="h-3.5 w-3.5 text-red-600" />;
}

export function JourneyPlanner({
  source,
  onApiMeta,
  onJourneySelected,
}: JourneyPlannerProps) {
  const [from, setFrom] = useState(source === 'chennai' ? 'Tambaram' : 'Trafalgar Square');
  const [to, setTo] = useState(source === 'chennai' ? 'T. Nagar' : 'Waterloo Station');
  const [journeys, setJourneys] = useState<JourneyOption[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runPlan = async (origin: string, dest: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchJourneyPlan({ source, from: origin, to: dest });
      onApiMeta(res.meta);
      if (!res.ok) {
        setJourneys([]);
        onJourneySelected(null);
        setError(res.error || 'Could not calculate journey');
        return;
      }
      setJourneys(res.data);
      const first = res.data[0] || null;
      setSelectedId(first?.id || null);
      onJourneySelected(first);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const defaultFrom = source === 'chennai' ? 'Tambaram' : 'Trafalgar Square';
    const defaultTo = source === 'chennai' ? 'T. Nagar' : 'Waterloo Station';
    setFrom(defaultFrom);
    setTo(defaultTo);
    runPlan(defaultFrom, defaultTo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runPlan(from, to);
  };

  const handleSwap = () => {
    setFrom(to);
    setTo(from);
  };

  const presets = source === 'chennai' ? CHENNAI_PRESETS : TFL_PRESETS;

  return (
    <div className="flex h-full flex-col gap-3">
      <form onSubmit={handleSubmit} className="space-y-2">
        <div className="relative space-y-2">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Origin
            </label>
            <PlaceAutocomplete
              source={source}
              value={from}
              onChange={setFrom}
              onSelect={(item) => {
                setFrom(item.label);
              }}
              ariaLabel="Origin location"
              focusRingClass="focus:border-emerald-500 focus:ring-emerald-500/20"
              placeholder={
                source === 'chennai' ? 'e.g. Tambaram, Anna Nagar, CMBT' : 'Place name or lat,lon'
              }
            />
          </div>

          <button
            type="button"
            onClick={handleSwap}
            title="Swap origin and destination"
            className="absolute right-2.5 top-[42%] z-20 rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 shadow-xs hover:bg-slate-50 hover:text-slate-900"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
          </button>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Destination
            </label>
            <PlaceAutocomplete
              source={source}
              value={to}
              onChange={setTo}
              onSelect={(item) => {
                setTo(item.label);
                runPlan(from, item.label);
              }}
              ariaLabel="Destination location"
              focusRingClass="focus:border-red-500 focus:ring-red-500/20"
              placeholder={
                source === 'chennai' ? 'e.g. T. Nagar, Velachery, Guindy' : 'Place name or lat,lon'
              }
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Calculating Multi-Leg Itinerary...
            </>
          ) : (
            <>
              <Navigation className="h-3.5 w-3.5" />
              Plan Transit Journey
            </>
          )}
        </button>
      </form>

      {/* Preset Journeys */}
      <div className="flex flex-wrap gap-1.5">
        {presets.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => {
              setFrom(preset.from);
              setTo(preset.to);
              runPlan(preset.from, preset.to);
            }}
            className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          {error}
        </div>
      )}

      {/* Results */}
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1">
        {journeys.map((j, idx) => {
          const active = selectedId === j.id;
          return (
            <div
              key={j.id}
              onClick={() => {
                setSelectedId(j.id);
                onJourneySelected(j);
              }}
              className={`cursor-pointer rounded-xl border p-3 transition ${
                active
                  ? 'border-sky-500 bg-sky-50/50 ring-1 ring-sky-500/25'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white">
                    {j.durationMinutes} min
                  </span>
                  <span className="text-xs font-semibold text-slate-700">
                    Option {idx + 1}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  {formatTime(j.startTime)} → {formatTime(j.arrivalTime)}
                </span>
              </div>

              {/* Legs Summary */}
              <div className="mt-2.5 space-y-2">
                {j.legs.map((leg, legIdx) => (
                  <div key={legIdx} className="flex items-start gap-2.5 text-xs">
                    <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                      <ModeIcon mode={leg.mode} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold capitalize text-slate-900">
                          {leg.lineName ? `${leg.mode} ${leg.lineName}` : leg.mode}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          · {leg.durationMinutes}m
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">{leg.instruction}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {!loading && journeys.length === 0 && !error && (
          <div className="flex flex-col items-center justify-center py-10 text-center text-xs text-slate-400">
            <Route className="mb-2 h-6 w-6 text-slate-300" />
            Enter an origin and destination (or pick a preset above) to compute a live transit itinerary.
          </div>
        )}
      </div>
    </div>
  );
}
