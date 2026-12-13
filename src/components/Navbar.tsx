import { Activity, Bus, Compass, Globe, Radio, Terminal } from 'lucide-react';
import type { ApiMeta, AppMode, DataSource, HealthStatus } from '../types/transit.ts';

interface NavbarProps {
  appMode: AppMode;
  onAppModeChange: (mode: AppMode) => void;
  source: DataSource;
  onSourceChange: (source: DataSource) => void;
  inspectorOpen: boolean;
  onToggleInspector: () => void;
  latestMeta: ApiMeta | null;
  health: HealthStatus | null;
}

export function Navbar({
  appMode,
  onAppModeChange,
  source,
  onSourceChange,
  inspectorOpen,
  onToggleInspector,
  latestMeta,
}: NavbarProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5 shadow-xs">
      {/* Left: Brand + Curved Pill Mode Switcher */}
      <div className="flex flex-wrap items-center gap-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-600 text-white shadow-sm">
            <Bus className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-slate-900">ZTransit</h1>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-200">
                {appMode === 'planner'
                  ? 'All-India Planner'
                  : source === 'chennai'
                    ? 'Chennai MTC'
                    : 'TfL Live'}
              </span>
            </div>
            <p className="text-xs text-slate-500">Public Transport Assistant</p>
          </div>
        </div>

        {/* Sleek Curved Pill Switcher */}
        <div
          className="inline-flex items-center rounded-full border border-slate-200/90 bg-slate-100 p-1 shadow-inner"
          role="group"
          aria-label="ZTransit Workspace Switcher"
        >
          <button
            type="button"
            onClick={() => onAppModeChange('transit')}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
              appMode === 'transit'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Bus className="h-3.5 w-3.5" />
            <span>ZTransit</span>
          </button>
          <button
            type="button"
            onClick={() => onAppModeChange('planner')}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
              appMode === 'planner'
                ? 'bg-gradient-to-r from-indigo-600 to-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>ZTransit Trip Planner</span>
          </button>
        </div>
      </div>

      {/* Right: Data Source Switcher + API Inspector Toggle */}
      <div className="flex flex-wrap items-center gap-2.5">
        {appMode === 'transit' ? (
          <div
            className="inline-flex rounded-xl bg-slate-100 p-1 ring-1 ring-slate-200/80"
            role="group"
            aria-label="Data Source Switcher"
          >
            <button
              type="button"
              onClick={() => onSourceChange('chennai')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                source === 'chennai'
                  ? 'bg-white text-red-600 shadow-xs ring-1 ring-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-red-500" />
              Chennai MTC
            </button>

            <button
              type="button"
              onClick={() => onSourceChange('tfl')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                source === 'tfl'
                  ? 'bg-white text-sky-600 shadow-xs ring-1 ring-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Radio className="h-3.5 w-3.5 text-emerald-500" />
              Demo: TfL Live Telemetry
            </button>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800">
            <Globe className="h-3.5 w-3.5 text-indigo-600" />
            <span>Pan-India Multi-Modal Budget Engine</span>
          </div>
        )}

        {/* Live API Inspector Button */}
        <button
          type="button"
          onClick={onToggleInspector}
          className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
            inspectorOpen
              ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Terminal className="h-3.5 w-3.5" />
          <span>API Inspector</span>
          {latestMeta && (
            <span
              className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                latestMeta.statusCode >= 200 && latestMeta.statusCode < 300
                  ? inspectorOpen
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-emerald-50 text-emerald-700'
                  : inspectorOpen
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'bg-amber-50 text-amber-700'
              }`}
            >
              <Activity className="h-2.5 w-2.5" />
              {latestMeta.statusCode} · {latestMeta.latencyMs}ms
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
