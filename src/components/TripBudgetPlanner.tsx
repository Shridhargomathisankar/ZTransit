import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  Bike,
  Bus,
  Calculator,
  Car,
  CheckCircle2,
  Clock,
  IndianRupee,
  Leaf,
  Loader2,
  Plane,
  SlidersHorizontal,
  Sparkles,
  TrainFront,
  Wallet,
} from 'lucide-react';
import { fetchTripBudget } from '../services/transitApi.ts';
import { PlaceAutocomplete } from './PlaceAutocomplete.tsx';
import type {
  ApiMeta,
  BikeFuelType,
  CarFuelType,
  DataSource,
  TripBadge,
  TripBudgetResult,
  TripDirectionMode,
  TripModeId,
  TripModeOption,
} from '../types/transit.ts';

type PlannerSubMode = 'estimator' | 'advisor';

interface TripBudgetPlannerProps {
  source: DataSource;
  onApiMeta: (meta: ApiMeta) => void;
  onModeSelected: (mode: TripModeOption | null) => void;
}

const PRESET_TRIPS = [
  { label: 'Chennai → Bengaluru (₹1,500)', from: 'Chennai Central', to: 'Bengaluru', budget: '1500' },
  { label: 'Chennai → Madurai (₹1,200)', from: 'Chennai Central', to: 'Madurai', budget: '1200' },
  { label: 'Mumbai → Goa (₹3,500)', from: 'Mumbai', to: 'Goa', budget: '3500' },
  { label: 'Delhi → Jaipur (₹1,000)', from: 'New Delhi', to: 'Jaipur', budget: '1000' },
  { label: 'Tambaram → T. Nagar (₹150)', from: 'Tambaram', to: 'T. Nagar', budget: '150' },
];

function ModeIcon({ mode, className = 'h-4 w-4' }: { mode: TripModeId; className?: string }) {
  switch (mode) {
    case 'bike':
      return <Bike className={className} />;
    case 'car':
      return <Car className={className} />;
    case 'bus':
      return <Bus className={className} />;
    case 'train':
      return <TrainFront className={className} />;
    case 'flight':
      return <Plane className={className} />;
  }
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

function badgeClass(badge: TripBadge): string {
  switch (badge) {
    case 'BEST BUDGET FIT':
      return 'bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]';
    case 'CHEAPEST':
      return 'bg-cyan-500/15 text-cyan-700 ring-1 ring-cyan-500/40';
    case 'FASTEST':
      return 'bg-indigo-500/15 text-indigo-700 ring-1 ring-indigo-500/40';
  }
}

function buildAdvisorReason(result: TripBudgetResult, winner: TripModeOption): string {
  const cap = result.maxBudgetInr;
  const withinCount = result.modes.filter((m) => m.withinBudget && !m.warning).length;
  const tripLabel = result.tripType === 'roundtrip' ? 'Up & Down round-trip' : 'Up Only one-way';
  if (cap !== null) {
    if (winner.withinBudget) {
      const savings = cap - winner.totalCostInr;
      return `${winner.label} fits within your ₹${cap.toLocaleString(
        'en-IN'
      )} budget for this ${tripLabel} at ₹${winner.totalCostInr.toLocaleString(
        'en-IN'
      )} (saving ₹${savings.toLocaleString(
        'en-IN'
      )}) while delivering the fastest practical time (${formatDuration(
        winner.durationMinutes
      )}) across ${result.roadDistanceKm} km. ${withinCount} of 5 modes fit your budget.`;
    }
    return `All 5 modes exceed ₹${cap.toLocaleString('en-IN')} for this ${
      result.roadDistanceKm
    } km ${tripLabel}. ${winner.label} is the closest affordable option at ₹${winner.totalCostInr.toLocaleString(
      'en-IN'
    )}.`;
  }
  return `${winner.label} offers the best balance of cost (₹${winner.totalCostInr.toLocaleString(
    'en-IN'
  )}) and travel time (${formatDuration(winner.durationMinutes)}) across ${
    result.roadDistanceKm
  } km (${tripLabel}).`;
}

export function TripBudgetPlanner({
  source,
  onApiMeta,
  onModeSelected,
}: TripBudgetPlannerProps) {
  const [subMode, setSubMode] = useState<PlannerSubMode>('estimator');
  const [tripType, setTripType] = useState<TripDirectionMode>('roundtrip');
  const [from, setFrom] = useState('Chennai Central');
  const [to, setTo] = useState('Bengaluru');
  const [budgetStr, setBudgetStr] = useState('1500');

  // Exact Vehicle Configurator State (Bike Petrol/EV + Car Petrol/Diesel/EV)
  const [bikeType, setBikeType] = useState<BikeFuelType>('petrol');
  const [bikeMileage, setBikeMileage] = useState(45);
  const [bikeRange, setBikeRange] = useState(110);
  const [bikeBatteryKwh, setBikeBatteryKwh] = useState(3.4);

  const [petrolPrice, setPetrolPrice] = useState(100.75);
  const [dieselPrice, setDieselPrice] = useState(92.34);

  const [carType, setCarType] = useState<CarFuelType>('petrol');
  const [carMileage, setCarMileage] = useState(16);
  const [evRangeKm, setEvRangeKm] = useState(320);
  const [evBatteryKwh, setEvBatteryKwh] = useState(40);
  const [evTariff, setEvTariff] = useState(8.5);

  const [onlyWithinBudget, setOnlyWithinBudget] = useState(false);
  const [result, setResult] = useState<TripBudgetResult | null>(null);
  const [selectedMode, setSelectedMode] = useState<TripModeId | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runBudgetEngine = async (
    origin = from,
    dest = to,
    budgetText = budgetStr,
    includeBudgetCap = subMode === 'advisor',
    nextTripType: TripDirectionMode = tripType
  ) => {
    setLoading(true);
    setError(null);
    try {
      const parsedBudget =
        includeBudgetCap && budgetText.trim() ? Number(budgetText) : null;
      const res = await fetchTripBudget({
        from: origin,
        to: dest,
        tripType: nextTripType,
        budget: parsedBudget,
        bikeType,
        bikeMileage,
        bikeRange,
        bikeBatteryKwh,
        petrolPrice,
        dieselPrice,
        carType,
        carMileage,
        evRangeKm,
        evBatteryKwh,
        evTariff,
      });
      onApiMeta(res.meta);
      if (!res.ok || !res.data) {
        setResult(null);
        onModeSelected(null);
        setError(res.error || 'Could not compute multi-mode comparison.');
        return;
      }

      setResult(res.data);
      const rec =
        res.data.modes.find((m) => m.mode === res.data?.recommendedMode) ||
        res.data.modes[0] ||
        null;
      setSelectedMode(rec?.mode || null);
      onModeSelected(rec);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runBudgetEngine('Chennai Central', 'Bengaluru', '1500', false, 'roundtrip');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubModeSwitch = (next: PlannerSubMode) => {
    setSubMode(next);
    runBudgetEngine(from, to, budgetStr, next === 'advisor', tripType);
  };

  const handleTripTypeSwitch = (nextTripType: TripDirectionMode) => {
    setTripType(nextTripType);
    runBudgetEngine(from, to, budgetStr, subMode === 'advisor', nextTripType);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runBudgetEngine(from, to, budgetStr, subMode === 'advisor', tripType);
  };

  const handleSwap = () => {
    setFrom(to);
    setTo(from);
  };

  const activeModeObj =
    result?.modes.find((m) => m.mode === selectedMode) || null;
  const recommendedObj =
    result?.modes.find((m) => m.mode === result.recommendedMode) || null;

  const displayedModes =
    result?.modes.filter((m) =>
      subMode === 'advisor' && onlyWithinBudget ? m.withinBudget : true
    ) || [];

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto pr-0.5">
      {/* Two-Pill Sub-Switcher above Origin */}
      <div
        className="grid grid-cols-2 rounded-full border border-slate-200 bg-slate-100 p-1 shadow-inner"
        role="group"
        aria-label="Trip Planner Sub-Mode"
      >
        <button
          type="button"
          onClick={() => handleSubModeSwitch('estimator')}
          className={`flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all ${
            subMode === 'estimator'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Trip Cost Estimator</span>
        </button>
        <button
          type="button"
          onClick={() => handleSubModeSwitch('advisor')}
          className={`flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all ${
            subMode === 'advisor'
              ? 'bg-gradient-to-r from-indigo-600 to-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Calculator className="h-3.5 w-3.5" />
          <span>Find Exact &amp; Budget Fit</span>
        </button>
      </div>

      {/* Inputs & Exact Vehicle Configurator Card */}
      <form
        onSubmit={handleSubmit}
        className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3"
      >
        <div className="relative space-y-2">
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Origin (Pan-India)
            </label>
            <PlaceAutocomplete
              source={source}
              mode="trip"
              value={from}
              onChange={setFrom}
              onSelect={(s) => setFrom(s.label)}
              ariaLabel="Trip budget origin"
              focusRingClass="focus:border-emerald-500 focus:ring-emerald-500/20"
              placeholder="City, area, railway station, or airport..."
            />
          </div>

          <button
            type="button"
            onClick={handleSwap}
            title="Swap origin and destination"
            className="absolute right-2.5 top-[41%] z-20 rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 shadow-xs hover:text-slate-900"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
          </button>

          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Destination (Pan-India)
            </label>
            <PlaceAutocomplete
              source={source}
              mode="trip"
              value={to}
              onChange={setTo}
              onSelect={(s) => setTo(s.label)}
              ariaLabel="Trip budget destination"
              focusRingClass="focus:border-indigo-500 focus:ring-indigo-500/20"
              placeholder="e.g. Bengaluru, Goa, Madurai, T. Nagar..."
            />
          </div>
        </div>

        {/* Prominent Up Only (One-Way) vs Up & Down (Round-Trip) Toggle */}
        <div
          className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-white p-1"
          role="group"
          aria-label="Trip Direction Type"
        >
          <button
            type="button"
            onClick={() => handleTripTypeSwitch('oneway')}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
              tripType === 'oneway'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <ArrowRight className="h-3.5 w-3.5" />
            <span>Up Only (One-Way)</span>
          </button>
          <button
            type="button"
            onClick={() => handleTripTypeSwitch('roundtrip')}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
              tripType === 'roundtrip'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <ArrowUpDown className="h-3.5 w-3.5 rotate-90" />
            <span>Up &amp; Down (Round-Trip)</span>
          </button>
        </div>

        {/* Advanced Sub-Mode: Exact Cost Calculator + Affordable Budget Advisor */}
        {subMode === 'advisor' && (
          <div className="space-y-2.5 rounded-xl border border-indigo-200/80 bg-white p-3 text-xs shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="flex items-center gap-1.5 text-[11px] font-bold text-indigo-700">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Exact Vehicle &amp; Budget Configurator
              </span>
              <label className="flex cursor-pointer items-center gap-1.5 text-[10px] font-semibold text-slate-600">
                <input
                  type="checkbox"
                  checked={onlyWithinBudget}
                  onChange={(e) => setOnlyWithinBudget(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                Within budget only
              </label>
            </div>

            {/* Affordable Budget Input */}
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Affordable Budget (₹ INR)
              </label>
              <div className="relative">
                <Wallet className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-emerald-600" />
                <input
                  type="number"
                  min={0}
                  value={budgetStr}
                  onChange={(e) => setBudgetStr(e.target.value)}
                  placeholder="Enter max budget (e.g. 1500)"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-2.5 font-mono text-xs font-bold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            {/* Bike Petrol / EV */}
            <div className="border-t border-slate-100 pt-2">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase text-slate-500">
                  Bike Powertrain
                </span>
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                  {(['petrol', 'ev'] as BikeFuelType[]).map((bt) => (
                    <button
                      key={bt}
                      type="button"
                      onClick={() => setBikeType(bt)}
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase transition ${
                        bikeType === bt
                          ? 'bg-amber-500 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {bt}
                    </button>
                  ))}
                </div>
              </div>

              {bikeType === 'ev' ? (
                <div className="grid grid-cols-3 gap-1.5">
                  <div>
                    <label className="mb-0.5 block text-[10px] text-slate-500">Range (km)</label>
                    <input
                      type="number"
                      min={20}
                      value={bikeRange}
                      onChange={(e) => setBikeRange(Number(e.target.value) || 110)}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] text-slate-500">Battery (kWh)</label>
                    <input
                      type="number"
                      step="0.1"
                      min={0.5}
                      value={bikeBatteryKwh}
                      onChange={(e) => setBikeBatteryKwh(Number(e.target.value) || 3.4)}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] text-slate-500">₹/kWh</label>
                    <input
                      type="number"
                      step="0.1"
                      min={1}
                      value={evTariff}
                      onChange={(e) => setEvTariff(Number(e.target.value) || 8.5)}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 font-mono text-xs"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-0.5 block text-[10px] text-slate-500">
                      Mileage (km/L)
                    </label>
                    <input
                      type="number"
                      min={10}
                      value={bikeMileage}
                      onChange={(e) => setBikeMileage(Number(e.target.value) || 45)}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] text-slate-500">
                      Petrol Price (₹/L)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={1}
                      value={petrolPrice}
                      onChange={(e) => setPetrolPrice(Number(e.target.value) || 100.75)}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 font-mono text-xs"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Car Petrol / Diesel / EV */}
            <div className="border-t border-slate-100 pt-2">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase text-slate-500">Car Powertrain</span>
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                  {(['petrol', 'diesel', 'ev'] as CarFuelType[]).map((ft) => (
                    <button
                      key={ft}
                      type="button"
                      onClick={() => setCarType(ft)}
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase transition ${
                        carType === ft
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {ft}
                    </button>
                  ))}
                </div>
              </div>

              {carType === 'ev' ? (
                <div className="grid grid-cols-3 gap-1.5">
                  <div>
                    <label className="mb-0.5 block text-[10px] text-slate-500">Range (km)</label>
                    <input
                      type="number"
                      min={50}
                      value={evRangeKm}
                      onChange={(e) => setEvRangeKm(Number(e.target.value) || 320)}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] text-slate-500">Battery (kWh)</label>
                    <input
                      type="number"
                      min={10}
                      value={evBatteryKwh}
                      onChange={(e) => setEvBatteryKwh(Number(e.target.value) || 40)}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] text-slate-500">₹/kWh</label>
                    <input
                      type="number"
                      step="0.1"
                      min={1}
                      value={evTariff}
                      onChange={(e) => setEvTariff(Number(e.target.value) || 8.5)}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 font-mono text-xs"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-0.5 block text-[10px] text-slate-500">
                      Car Mileage (km/L)
                    </label>
                    <input
                      type="number"
                      min={4}
                      value={carMileage}
                      onChange={(e) => setCarMileage(Number(e.target.value) || 16)}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 font-mono text-xs"
                    />
                  </div>
                  {carType === 'diesel' ? (
                    <div>
                      <label className="mb-0.5 block text-[10px] text-slate-500">
                        Diesel Price (₹/L)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min={1}
                        value={dieselPrice}
                        onChange={(e) => setDieselPrice(Number(e.target.value) || 92.34)}
                        className="w-full rounded-lg border border-slate-200 px-2 py-1 font-mono text-xs"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="mb-0.5 block text-[10px] text-slate-500">
                        Petrol Price (₹/L)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min={1}
                        value={petrolPrice}
                        onChange={(e) => setPetrolPrice(Number(e.target.value) || 100.75)}
                        className="w-full rounded-lg border border-slate-200 px-2 py-1 font-mono text-xs"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Primary CTA */}
        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:from-indigo-700 hover:to-emerald-700 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Calculating All 5 Modes...
            </>
          ) : subMode === 'advisor' ? (
            <>
              <Calculator className="h-3.5 w-3.5" />
              Compute Exact Cost &amp; Best Budget Fit
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              Estimate Trip Costs
            </>
          )}
        </button>
      </form>

      {/* Pan-India + Local Preset Chips */}
      <div className="flex flex-wrap gap-1.5">
        {PRESET_TRIPS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setFrom(p.from);
              setTo(p.to);
              setBudgetStr(p.budget);
              runBudgetEngine(p.from, p.to, p.budget, subMode === 'advisor');
            }}
            className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-200"
          >
            {p.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          {error}
        </div>
      )}

      {/* Budget Advisor Verdict Card (in Find Exact & Budget Fit mode) */}
      {subMode === 'advisor' && result && recommendedObj && (
        <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-50 to-cyan-50 p-3 text-xs text-slate-800 shadow-2xs">
          <div className="mb-1 flex items-center gap-1.5 font-bold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>Budget Advisor Recommendation: {recommendedObj.label}</span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-700">
            {buildAdvisorReason(result, recommendedObj)}
          </p>
        </div>
      )}

      {/* Distance Summary Strip */}
      {result && (
        <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-100">
          <div className="min-w-0 truncate">
            <span className="font-semibold text-white">{result.origin.name}</span>
            <span className="mx-1.5 text-slate-400">
              {result.tripType === 'roundtrip' ? '↔' : '→'}
            </span>
            <span className="font-semibold text-white">{result.destination.name}</span>
          </div>
          <span className="ml-2 shrink-0 rounded-md bg-indigo-500/20 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-300">
            {result.roadDistanceKm} km {result.tripType === 'roundtrip' ? 'round-trip' : 'one-way'}
          </span>
        </div>
      )}

      {/* 5-Mode Comparison Cards */}
      {result && (
        <div className="space-y-2">
          {displayedModes.map((m) => {
            const active = selectedMode === m.mode;
            const budgetCap = result.maxBudgetInr;
            const pct = budgetCap ? Math.min(100, Math.round((m.totalCostInr / budgetCap) * 100)) : 0;

            return (
              <button
                key={m.mode}
                type="button"
                onClick={() => {
                  setSelectedMode(m.mode);
                  onModeSelected(m);
                }}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  active
                    ? 'border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-500/20'
                    : m.withinBudget
                      ? 'border-slate-200 bg-white hover:border-slate-300'
                      : 'border-slate-200/70 bg-slate-50/80 opacity-70 hover:opacity-100'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        active
                          ? 'bg-indigo-600 text-white'
                          : m.withinBudget
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      <ModeIcon mode={m.mode} />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-slate-900">{m.label}</div>
                      <div className="truncate text-[11px] text-slate-500">
                        {result.tripType === 'roundtrip'
                          ? `₹${m.eachWayCostInr.toLocaleString('en-IN')} each way • ${m.distanceKm} km round-trip`
                          : m.subtitle}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <div className="flex items-center justify-end font-mono text-sm font-extrabold text-slate-900">
                      <IndianRupee className="h-3.5 w-3.5" />
                      {m.totalCostInr.toLocaleString('en-IN')}
                    </div>
                    <div className="text-[9px] font-semibold uppercase tracking-wide text-indigo-600">
                      {result.tripType === 'roundtrip' ? 'Total (Up & Down)' : 'Up Only'}
                    </div>
                    <div className="flex items-center justify-end gap-1 text-[11px] font-medium text-slate-500">
                      <Clock className="h-3 w-3" />
                      {formatDuration(m.durationMinutes)}
                    </div>
                  </div>
                </div>

                {/* Badges & Over-Budget Indicator */}
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {m.badges.map((b) => (
                    <span
                      key={b}
                      className={`rounded-md px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide ${badgeClass(
                        b
                      )}`}
                    >
                      {b}
                    </span>
                  ))}
                  {!m.withinBudget && (
                    <span className="rounded-md bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-bold text-rose-700 ring-1 ring-rose-500/30">
                      Over Budget by ₹{m.overBudgetByInr.toLocaleString('en-IN')}
                    </span>
                  )}
                  {m.warning && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                      <AlertTriangle className="h-2.5 w-2.5" />
                      {m.warning}
                    </span>
                  )}
                  <span className="ml-auto inline-flex items-center gap-1 text-[10px] font-medium text-slate-500">
                    <Leaf className="h-3 w-3 text-emerald-600" />
                    {m.co2Kg} kg CO₂
                  </span>
                </div>

                {/* Animated Budget Utilization Bar */}
                {budgetCap !== null && (
                  <div className="mt-2">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full transition-all duration-500 ${
                          m.withinBudget ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )}
              </button>
            );
          })}

          {displayedModes.length === 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-center text-xs text-amber-800">
              No transport modes fit under ₹{budgetStr}. Uncheck &ldquo;Within budget only&rdquo; or raise your budget.
            </div>
          )}
        </div>
      )}

      {/* Selected Mode Cost Breakdown Receipt */}
      {activeModeObj && (
        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-3.5 text-xs text-slate-200">
          <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="font-bold text-white">{activeModeObj.label} Receipt</span>
            <span className="font-mono text-[11px] text-emerald-400">
              {activeModeObj.distanceKm} km · {formatDuration(activeModeObj.durationMinutes)}
            </span>
          </div>

          <div className="space-y-1.5">
            {activeModeObj.breakdown.map((row) => (
              <div key={row.label} className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">{row.label}</span>
                <span className="font-mono font-semibold text-slate-100">{row.value}</span>
              </div>
            ))}
          </div>

          {activeModeObj.fareTiers && activeModeObj.fareTiers.length > 0 && (
            <div className="mt-2.5 border-t border-slate-800 pt-2">
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                Available Ticket Classes
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {activeModeObj.fareTiers.map((ft) => (
                  <div
                    key={ft.tier}
                    className="rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-white">{ft.tier}</span>
                      <span className="font-mono text-[11px] font-bold text-emerald-400">
                        ₹{ft.priceInr}
                      </span>
                    </div>
                    {ft.note && <div className="text-[10px] text-slate-400">{ft.note}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
