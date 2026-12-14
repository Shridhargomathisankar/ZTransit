import { useState } from 'react';
import {
  Bell,
  Bus,
  ChevronDown,
  CloudSun,
  Compass,
  MapPin,
  Terminal,
  User,
} from 'lucide-react';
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
  const [notifOpen, setNotifOpen] = useState(false);

  return (
    <header className="relative z-30 border-b border-white/70 bg-white/75 px-3 py-2.5 shadow-xs backdrop-blur-xl sm:px-5">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2.5">
        {/* Left: ZTransit Brand */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/25">
            <Bus className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <h1 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                ZTransit
              </h1>
              <span className="hidden rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-700 ring-1 ring-blue-200 sm:inline-block">
                3D Live
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-500">
              Move Smart. Travel Better.
            </p>
          </div>
        </div>

        {/* Center: Segmented Toggle Pill */}
        <div
          className="order-3 flex w-full items-center rounded-full border border-slate-200/80 bg-slate-100/90 p-1 shadow-inner lg:order-2 lg:w-auto"
          role="group"
          aria-label="ZTransit Mode Switcher"
        >
          <button
            type="button"
            onClick={() => onAppModeChange('transit')}
            className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all lg:min-h-[38px] lg:flex-none ${
              appMode === 'transit'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Bus className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">ZTransit - Local Public Transport</span>
          </button>

          <button
            type="button"
            onClick={() => onAppModeChange('planner')}
            className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all lg:min-h-[38px] lg:flex-none ${
              appMode === 'planner'
                ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-md shadow-indigo-600/25'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Compass className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">ZTransit Trip Planner - Pan-India Multi-Modal</span>
          </button>
        </div>

        {/* Right: City Selector, Weather Badge, Notifications/API, Avatar */}
        <div className="order-2 flex items-center gap-1.5 sm:gap-2 lg:order-3">
          {/* City Selector */}
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-blue-600" />
            <select
              value={source}
              onChange={(e) => onSourceChange(e.target.value as DataSource)}
              aria-label="Select City Network"
              className="min-h-[44px] appearance-none rounded-full border border-slate-200/90 bg-white/90 py-1.5 pl-8 pr-7 text-xs font-bold text-slate-800 shadow-2xs transition hover:bg-white focus:border-blue-500 focus:outline-none sm:min-h-[38px]"
            >
              <option value="chennai">Chennai</option>
              <option value="tfl">London (TfL Demo)</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>

          {/* Live Weather Badge */}
          <div
            title={source === 'chennai' ? 'Chennai Live Weather' : 'London Weather'}
            className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-amber-200/80 bg-amber-50/90 px-3 py-1 text-xs font-bold text-amber-800 shadow-2xs sm:min-h-[38px]"
          >
            <CloudSun className="h-4 w-4 text-amber-500" />
            <span>{source === 'chennai' ? '31°C' : '14°C'}</span>
          </div>

          {/* API Inspector Quick Pill (Desktop) */}
          <button
            type="button"
            onClick={onToggleInspector}
            title="Toggle Live API Inspector"
            className={`hidden min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition xl:inline-flex ${
              inspectorOpen
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200/90 bg-white/90 text-slate-700 hover:bg-white'
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>API</span>
            {latestMeta && (
              <span className="font-mono text-[10px] text-emerald-600">
                {latestMeta.statusCode}
              </span>
            )}
          </button>

          {/* Notification Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="Live transit notifications"
              className="relative flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-slate-200/90 bg-white/90 text-slate-700 shadow-2xs transition hover:bg-white sm:min-h-[38px] sm:min-w-[38px]"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-slate-200 bg-white/95 p-3 text-xs shadow-xl backdrop-blur-xl">
                <div className="mb-2 flex items-center justify-between font-bold text-slate-900">
                  <span>Live Transit Alerts</span>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onToggleInspector();
                    }}
                    className="text-[11px] font-semibold text-blue-600 hover:underline"
                  >
                    API Inspector
                  </button>
                </div>
                <ul className="space-y-2 text-[11px] text-slate-600">
                  <li className="rounded-xl bg-blue-50/80 p-2">
                    <strong className="text-blue-800">MTC Bus 21G:</strong> 2 min away from Guindy Estate
                  </li>
                  <li className="rounded-xl bg-indigo-50/80 p-2">
                    <strong className="text-indigo-800">CMRL Metro:</strong> Blue &amp; Green Lines on schedule
                  </li>
                  <li className="rounded-xl bg-amber-50/80 p-2">
                    <strong className="text-amber-800">Anna Salai:</strong> Moderate traffic near Saidapet
                  </li>
                </ul>
              </div>
            )}
          </div>

          {/* User Avatar */}
          <div
            title="Commuter Profile"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 text-xs font-bold text-white shadow-sm ring-2 ring-white sm:min-h-[38px] sm:min-w-[38px]"
          >
            <User className="h-4 w-4" />
          </div>
        </div>
      </div>
    </header>
  );
}
