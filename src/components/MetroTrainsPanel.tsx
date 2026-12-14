import { TrainFront, ArrowRight, Clock } from 'lucide-react';
import type { DataSource, RouteDetails } from '../types/transit.ts';

interface MetroTrainsPanelProps {
  source: DataSource;
  onHighlightCorridor: (details: RouteDetails) => void;
}

const CHENNAI_METRO_LINES = [
  {
    id: 'cmrl-blue',
    name: 'CMRL Blue Line',
    corridor: 'Wimco Nagar ↔ Chennai International Airport',
    headway: 'Every 5 min',
    color: 'bg-blue-600',
    stops: [
      { id: 'cmrl-wimco', name: 'Wimco Nagar', lat: 13.1750, lon: 80.3075, sequence: 1 },
      { id: 'cmrl-central', name: 'Puratchi Thalaivar Dr. M.G.R. Central', lat: 13.0818, lon: 80.2725, sequence: 2 },
      { id: 'cmrl-ag-dms', name: 'AG-DMS / Anna Salai', lat: 13.0445, lon: 80.2481, sequence: 3 },
      { id: 'cmrl-guindy', name: 'Guindy Metro', lat: 13.0091, lon: 80.2131, sequence: 4 },
      { id: 'cmrl-airport', name: 'Chennai Airport Metro', lat: 12.9808, lon: 80.1642, sequence: 5 },
    ],
  },
  {
    id: 'cmrl-green',
    name: 'CMRL Green Line',
    corridor: 'Chennai Central ↔ St. Thomas Mount (via CMBT)',
    headway: 'Every 7 min',
    color: 'bg-emerald-600',
    stops: [
      { id: 'cmrl-g-central', name: 'Chennai Central Metro', lat: 13.0818, lon: 80.2725, sequence: 1 },
      { id: 'cmrl-egmore', name: 'Egmore Metro', lat: 13.0793, lon: 80.2611, sequence: 2 },
      { id: 'cmrl-cmbt', name: 'CMBT Metro', lat: 13.0686, lon: 80.2089, sequence: 3 },
      { id: 'cmrl-alandur', name: 'Alandur Interchange', lat: 13.0041, lon: 80.2015, sequence: 4 },
      { id: 'cmrl-stmount', name: 'St. Thomas Mount', lat: 12.9951, lon: 80.1986, sequence: 5 },
    ],
  },
  {
    id: 'sr-beach-tbm',
    name: 'Suburban Rail (EMU)',
    corridor: 'Chennai Beach ↔ Tambaram ↔ Chengalpattu',
    headway: 'Every 6 min',
    color: 'bg-violet-600',
    stops: [
      { id: 'sr-beach', name: 'Chennai Beach', lat: 13.0931, lon: 80.2921, sequence: 1 },
      { id: 'sr-egmore', name: 'Chennai Egmore', lat: 13.0782, lon: 80.2610, sequence: 2 },
      { id: 'sr-mambalam', name: 'Mambalam (T. Nagar)', lat: 13.0384, lon: 80.2282, sequence: 3 },
      { id: 'sr-guindy', name: 'Guindy Railway', lat: 13.0091, lon: 80.2131, sequence: 4 },
      { id: 'sr-tambaram', name: 'Tambaram', lat: 12.9259, lon: 80.1180, sequence: 5 },
    ],
  },
];

export function MetroTrainsPanel({ source, onHighlightCorridor }: MetroTrainsPanelProps) {
  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto pr-1">
      <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3">
        <div className="flex items-center gap-2 text-xs font-extrabold text-indigo-900">
          <TrainFront className="h-4 w-4 text-indigo-600" />
          <span>
            {source === 'chennai' ? 'Chennai CMRL Metro & Suburban Rail' : 'London Rail & Tube'}
          </span>
        </div>
        <p className="mt-1 text-[11px] text-indigo-700">
          Tap any corridor below to visualize stations and path on the 3D map.
        </p>
      </div>

      <div className="space-y-2.5">
        {CHENNAI_METRO_LINES.map((line) => (
          <button
            key={line.id}
            type="button"
            onClick={() =>
              onHighlightCorridor({
                routeId: line.id,
                routeName: line.name,
                direction: 'outbound',
                stops: line.stops,
                geometry: [line.stops.map((s) => [s.lat, s.lon] as [number, number])],
              })
            }
            className="w-full rounded-2xl border border-slate-200/90 bg-white p-3 text-left transition hover:border-blue-400 hover:shadow-md"
          >
            <div className="flex items-center justify-between gap-2">
              <span className={`rounded-lg px-2.5 py-1 text-xs font-extrabold text-white ${line.color}`}>
                {line.name}
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-700">
                <Clock className="h-3 w-3" />
                {line.headway}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs font-semibold text-slate-800">
              <span>{line.corridor}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
