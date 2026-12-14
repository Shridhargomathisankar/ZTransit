import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  Bike,
  Bus,
  Calculator,
  Car,
  ChevronDown,
  ChevronUp,
  Clock,
  IndianRupee,
  Leaf,
  Loader2,
  Navigation,
  Sparkles,
  TrainFront,
} from 'lucide-react';
import { fetchTripBudget } from '../services/transitApi.ts';
import { PlaceAutocomplete } from './PlaceAutocomplete.tsx';
import type {
  ApiMeta,
  DataSource,
  TripDirectionMode,
  TripModeId,
  TripModeOption,
} from '../types/transit.ts';

interface HomeDashboardProps {
  source: DataSource;
  onApiMeta: (meta: ApiMeta) => void;
  onModeSelected: (mode: TripModeOption | null) => void;
  onOpenTripPlanner: () => void;
  mapSlot: React.ReactNode;
}

const INITIAL_MODES: TripModeOption[] = [
  {
    mode: 'bus',
    label: 'MTC Bus',
    subtitle: 'Cheapest • Live Tracked',
    tagText: 'Cheapest • Live Tracked',
    totalCostInr: 15,
    eachWayCostInr: 15,
    durationMinutes: 32,
    eachWayDurationMinutes: 32,
    distanceKm: 6.2,
    eachWayDistanceKm: 6.2,
    transfers: 0,
    co2Kg: 0.26,
    efficiencyLabel: 'MTC Live Corridor',
    withinBudget: true,
    overBudgetByInr: 0,
    badges: ['CHEAPEST', 'BEST BUDGET FIT'],
    breakdown: [
      { label: 'MTC Fare Slab', value: '₹15 each way' },
      { label: 'Live Corridor', value: 'MTC 21G / 47A' },
    ],
    geometry: [
      [13.0067, 80.2206],
      [13.0213, 80.2231],
      [13.0418, 80.2341],
    ],
    waypoints: [
      { name: 'Guindy Industrial Estate', lat: 13.0067, lon: 80.2206, role: 'origin' },
      { name: 'T. Nagar Bus Terminus', lat: 13.0418, lon: 80.2341, role: 'destination' },
    ],
  },
  {
    mode: 'metro',
    label: 'Metro CMRL',
    subtitle: 'Fastest • AC Comfort',
    tagText: 'Fastest • AC Comfort',
    totalCostInr: 40,
    eachWayCostInr: 40,
    durationMinutes: 22,
    eachWayDurationMinutes: 22,
    distanceKm: 5.4,
    eachWayDistanceKm: 5.4,
    transfers: 0,
    co2Kg: 0.14,
    efficiencyLabel: 'CMRL Blue / Green',
    withinBudget: true,
    overBudgetByInr: 0,
    badges: ['FASTEST'],
    breakdown: [
      { label: 'CMRL Smart Card', value: '₹40 each way' },
      { label: 'Headway', value: 'Every 5 min' },
    ],
    geometry: [
      [13.0067, 80.2206],
      [13.0260, 80.2275],
      [13.0418, 80.2341],
    ],
    waypoints: [
      { name: 'Guindy Metro', lat: 13.0067, lon: 80.2206, role: 'origin' },
      { name: 'T. Nagar / Nandanam', lat: 13.0418, lon: 80.2341, role: 'destination' },
    ],
  },
  {
    mode: 'auto',
    label: 'Auto-Rickshaw',
    subtitle: 'Direct • Door-to-Door',
    tagText: 'Direct • Door-to-Door',
    totalCostInr: 110,
    eachWayCostInr: 110,
    durationMinutes: 20,
    eachWayDurationMinutes: 20,
    distanceKm: 6.2,
    eachWayDistanceKm: 6.2,
    transfers: 0,
    co2Kg: 0.56,
    efficiencyLabel: 'Door-to-Door',
    withinBudget: true,
    overBudgetByInr: 0,
    badges: [],
    breakdown: [{ label: 'Direct Fare', value: '₹110 each way' }],
    geometry: [
      [13.0067, 80.2206],
      [13.0213, 80.2231],
      [13.0418, 80.2341],
    ],
    waypoints: [
      { name: 'Guindy', lat: 13.0067, lon: 80.2206, role: 'origin' },
      { name: 'T. Nagar', lat: 13.0418, lon: 80.2341, role: 'destination' },
    ],
  },
  {
    mode: 'cab',
    label: 'Cab / Ride-Share',
    subtitle: 'Comfort Choice',
    tagText: 'Comfort Choice',
    totalCostInr: 190,
    eachWayCostInr: 190,
    durationMinutes: 24,
    eachWayDurationMinutes: 24,
    distanceKm: 6.2,
    eachWayDistanceKm: 6.2,
    transfers: 0,
    co2Kg: 1.06,
    efficiencyLabel: 'AC Sedan',
    withinBudget: true,
    overBudgetByInr: 0,
    badges: [],
    breakdown: [{ label: 'Estimated Fare', value: '₹190 each way' }],
    geometry: [
      [13.0067, 80.2206],
      [13.0213, 80.2231],
      [13.0418, 80.2341],
    ],
    waypoints: [
      { name: 'Guindy', lat: 13.0067, lon: 80.2206, role: 'origin' },
      { name: 'T. Nagar', lat: 13.0418, lon: 80.2341, role: 'destination' },
    ],
  },
  {
    mode: 'bike',
    label: 'Two-Wheeler',
    subtitle: 'Quickest Route',
    tagText: 'Quickest Route',
    totalCostInr: 45,
    eachWayCostInr: 45,
    durationMinutes: 18,
    eachWayDurationMinutes: 18,
    distanceKm: 6.2,
    eachWayDistanceKm: 6.2,
    transfers: 0,
    co2Kg: 0.31,
    efficiencyLabel: '45 km/L Petrol',
    withinBudget: true,
    overBudgetByInr: 0,
    badges: [],
    breakdown: [{ label: 'Fuel + Ride Est.', value: '₹45 each way' }],
    geometry: [
      [13.0067, 80.2206],
      [13.0213, 80.2231],
      [13.0418, 80.2341],
    ],
    waypoints: [
      { name: 'Guindy', lat: 13.0067, lon: 80.2206, role: 'origin' },
      { name: 'T. Nagar', lat: 13.0418, lon: 80.2341, role: 'destination' },
    ],
  },
];

function getCardStyle(mode: TripModeId, active: boolean): string {
  const ring = active ? 'ring-2 ring-blue-600 shadow-lg scale-[1.01]' : 'hover:shadow-md';
  switch (mode) {
    case 'bus':
      return `bg-gradient-to-br from-sky-50/95 to-blue-100/85 border-sky-200/90 ${ring}`;
    case 'metro':
      return `bg-gradient-to-br from-indigo-50/95 to-violet-100/85 border-indigo-200/90 ${ring}`;
    case 'auto':
      return `bg-gradient-to-br from-amber-50/95 to-yellow-100/85 border-amber-200/90 ${ring}`;
    case 'cab':
      return `bg-gradient-to-br from-rose-50/95 to-pink-100/85 border-rose-200/90 ${ring}`;
    default:
      return `bg-gradient-to-br from-emerald-50/95 to-teal-100/85 border-emerald-200/90 ${ring}`;
  }
}

function getCardAccent(mode: TripModeId): string {
  switch (mode) {
    case 'bus':
      return 'bg-blue-600 text-white';
    case 'metro':
      return 'bg-indigo-600 text-white';
    case 'auto':
      return 'bg-amber-500 text-white';
    case 'cab':
      return 'bg-rose-500 text-white';
    default:
      return 'bg-emerald-600 text-white';
  }
}

function UrbanModeIcon({ mode }: { mode: TripModeId }) {
  switch (mode) {
    case 'bus':
      return <Bus className="h-4 w-4" />;
    case 'metro':
      return <TrainFront className="h-4 w-4" />;
    case 'auto':
      return <Navigation className="h-4 w-4" />;
    case 'cab':
      return <Car className="h-4 w-4" />;
    default:
      return <Bike className="h-4 w-4" />;
  }
}

export function HomeDashboard({
  source,
  onApiMeta,
  onModeSelected,
  onOpenTripPlanner,
  mapSlot,
}: HomeDashboardProps) {
  const [from, setFrom] = useState(source === 'chennai' ? 'Guindy' : 'Trafalgar Square');
  const [to, setTo] = useState(source === 'chennai' ? 'T. Nagar' : 'Waterloo Station');
  const [tripType, setTripType] = useState<TripDirectionMode>('oneway');
  const [modes, setModes] = useState<TripModeOption[]>(INITIAL_MODES);
  const [selectedModeId, setSelectedModeId] = useState<TripModeId>('bus');
  const [ecoSavedKg, setEcoSavedKg] = useState<number>(0.8);
  const [travelRangeText, setTravelRangeText] = useState<string>('22 - 35 min');
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(true);

  const compareModes = async (
    origin = from,
    dest = to,
    nextTripType: TripDirectionMode = tripType
  ) => {
    setLoading(true);
    try {
      const res = await fetchTripBudget({
        from: origin,
        to: dest,
        scope: 'urban',
        tripType: nextTripType,
        bikeType: 'petrol',
        bikeMileage: 45,
        bikeRange: 110,
        bikeBatteryKwh: 3.4,
        petrolPrice: 100.75,
        dieselPrice: 92.34,
        carType: 'petrol',
        carMileage: 16,
        evRangeKm: 320,
        evBatteryKwh: 40,
        evTariff: 8.5,
      });
      onApiMeta(res.meta);
      if (res.ok && res.data) {
        setModes(res.data.modes);
        const picked =
          res.data.modes.find((m) => m.mode === selectedModeId) || res.data.modes[0];
        if (picked) {
          setSelectedModeId(picked.mode);
          onModeSelected(picked);
        }
        if (res.data.ecoSavedKg !== undefined) {
          setEcoSavedKg(res.data.ecoSavedKg);
        }
        if (
          res.data.minDurationMin !== undefined &&
          res.data.maxDurationMin !== undefined
        ) {
          setTravelRangeText(`${res.data.minDurationMin} - ${res.data.maxDurationMin} min`);
        }
      }
    } catch {
      // keep existing modes gracefully
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const f = source === 'chennai' ? 'Guindy' : 'Trafalgar Square';
    const t = source === 'chennai' ? 'T. Nagar' : 'Waterloo Station';
    setFrom(f);
    setTo(t);
    compareModes(f, t, tripType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    compareModes(from, to, tripType);
  };

  const handleSwap = () => {
    setFrom(to);
    setTo(from);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {/* Upper Row: Center 3D Map + Right Trip Controls & Summary Widgets */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-12">
        {/* Center Interactive 3D Map Container (40vh on mobile, full height on desktop) */}
        <div className="h-[40vh] min-h-[270px] md:col-span-7 md:h-full lg:col-span-8">
          {mapSlot}
        </div>

        {/* Right Trip Controls Panel + Stacked Eco/Time Widgets */}
        <div className="flex flex-col gap-3 md:col-span-5 lg:col-span-4">
          {/* Floating White Frosted Trip Controls Card (Collapsible on Mobile) */}
          <div className="rounded-3xl border border-white/80 bg-white/85 p-3.5 shadow-[0_12px_36px_-12px_rgba(30,58,138,0.14)] backdrop-blur-xl">
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className="flex min-h-[44px] w-full items-center justify-between text-left md:hidden"
            >
              <div>
                <div className="text-xs font-extrabold text-slate-900">
                  {from} → {to}
                </div>
                <div className="text-[11px] text-slate-500">
                  Tap to {drawerOpen ? 'collapse' : 'edit'} trip controls
                </div>
              </div>
              {drawerOpen ? (
                <ChevronUp className="h-4 w-4 text-slate-500" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-500" />
              )}
            </button>

            <div className={`${drawerOpen ? 'mt-2 block md:mt-0' : 'hidden md:block'}`}>
              <div className="mb-2.5 hidden items-center justify-between md:flex">
                <span className="text-xs font-extrabold tracking-tight text-slate-900">
                  Quick Trip Controls
                </span>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-700">
                  Live OSRM
                </span>
              </div>

              <form onSubmit={handleSubmit} className="space-y-2.5">
                <div className="relative space-y-2">
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      From
                    </label>
                    <PlaceAutocomplete
                      source={source}
                      value={from}
                      onChange={setFrom}
                      onSelect={(s) => setFrom(s.label)}
                      ariaLabel="Origin stop or area"
                      focusRingClass="focus:border-blue-500 focus:ring-blue-500/20 min-h-[44px]"
                      placeholder="Guindy, Tambaram, Anna Nagar..."
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleSwap}
                    title="Swap From & To"
                    aria-label="Swap origin and destination"
                    className="absolute right-2 top-[39%] z-20 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-slate-200 bg-white text-blue-600 shadow-sm transition hover:bg-blue-50"
                  >
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>

                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      To
                    </label>
                    <PlaceAutocomplete
                      source={source}
                      value={to}
                      onChange={setTo}
                      onSelect={(s) => setTo(s.label)}
                      ariaLabel="Destination stop or area"
                      focusRingClass="focus:border-indigo-500 focus:ring-indigo-500/20 min-h-[44px]"
                      placeholder="T. Nagar, CMBT, Velachery..."
                    />
                  </div>
                </div>

                {/* One-Way / Round-Trip Toggle */}
                <div
                  className="grid grid-cols-2 gap-1 rounded-2xl border border-slate-200/90 bg-slate-100/80 p-1"
                  role="group"
                  aria-label="One-Way or Round-Trip"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setTripType('oneway');
                      compareModes(from, to, 'oneway');
                    }}
                    className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition md:min-h-[36px] ${
                      tripType === 'oneway'
                        ? 'bg-white text-blue-600 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                    <span>One-Way</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTripType('roundtrip');
                      compareModes(from, to, 'roundtrip');
                    }}
                    className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition md:min-h-[36px] ${
                      tripType === 'roundtrip'
                        ? 'bg-white text-blue-600 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ArrowUpDown className="h-3.5 w-3.5 rotate-90" />
                    <span>Round-Trip</span>
                  </button>
                </div>

                {/* Primary & Secondary Buttons */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">
                  <button
                    type="button"
                    onClick={onOpenTripPlanner}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-blue-200 bg-blue-50/90 px-3 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                  >
                    <Calculator className="h-3.5 w-3.5" />
                    <span>Trip Cost Estimator</span>
                  </button>

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-blue-600 px-3.5 text-xs font-bold text-white shadow-md shadow-blue-600/25 transition hover:bg-blue-700 disabled:opacity-60"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    <span>Compare All Modes</span>
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Desktop Stacked Summary Widgets (Hidden on < md, shown below cards on mobile) */}
          <div className="hidden grid-cols-1 gap-2.5 md:grid">
            <div className="flex items-center justify-between rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 to-teal-50/80 px-4 py-3 shadow-xs backdrop-blur-xl">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-sm">
                  <Leaf className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                    Eco Impact
                  </div>
                  <div className="text-sm font-extrabold text-slate-900">
                    ≈ {ecoSavedKg} kg CO₂ Saved
                  </div>
                </div>
              </div>
              <span className="rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                vs. Cab
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-50/90 to-indigo-50/80 px-4 py-3 shadow-xs backdrop-blur-xl">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                    Total Travel Time
                  </div>
                  <div className="text-sm font-extrabold text-slate-900">
                    ≈ {travelRangeText}
                  </div>
                </div>
              </div>
              <span className="rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-bold text-blue-700">
                {tripType === 'roundtrip' ? 'Round-Trip' : 'One-Way'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom 5-Column Mode Comparison Cards (Horizontal Swipe on Mobile, 5-Col Grid on Desktop) */}
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-5 md:overflow-visible md:pb-0">
        {modes.map((m) => {
          const active = selectedModeId === m.mode;
          return (
            <button
              key={m.mode}
              type="button"
              onClick={() => {
                setSelectedModeId(m.mode);
                onModeSelected(m);
              }}
              className={`flex min-h-[108px] min-w-[205px] shrink-0 snap-start flex-col justify-between rounded-2xl border p-3 text-left transition-all md:min-w-0 ${getCardStyle(
                m.mode,
                active
              )}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl shadow-xs ${getCardAccent(
                      m.mode
                    )}`}
                  >
                    <UrbanModeIcon mode={m.mode} />
                  </div>
                  <span className="truncate text-xs font-extrabold text-slate-900">
                    {m.label}
                  </span>
                </div>
              </div>

              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="inline-flex items-center font-mono text-base font-extrabold text-slate-900">
                  <IndianRupee className="h-3.5 w-3.5" />
                  {m.totalCostInr}
                </span>
                <span className="font-mono text-xs font-bold text-slate-700">
                  {m.durationMinutes} min
                </span>
              </div>

              <div className="mt-1.5 truncate text-[11px] font-semibold text-slate-600">
                {m.tagText || m.subtitle}
              </div>
            </button>
          );
        })}
      </div>

      {/* Mobile Compact 2-Column Summary Row (< 768px) */}
      <div className="grid grid-cols-2 gap-2.5 md:hidden">
        <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-teal-50 p-3 shadow-xs">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-emerald-700">
            <Leaf className="h-3.5 w-3.5" />
            Eco Impact
          </div>
          <div className="mt-1 text-xs font-extrabold text-slate-900">
            ≈ {ecoSavedKg} kg CO₂ Saved
          </div>
        </div>

        <div className="rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-50 to-indigo-50 p-3 shadow-xs">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-blue-700">
            <Clock className="h-3.5 w-3.5" />
            Travel Time
          </div>
          <div className="mt-1 text-xs font-extrabold text-slate-900">
            ≈ {travelRangeText}
          </div>
        </div>
      </div>
    </div>
  );
}
