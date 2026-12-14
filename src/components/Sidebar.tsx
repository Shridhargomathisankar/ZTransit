import { useState } from 'react';
import {
  Clock,
  Compass,
  Home,
  MoreHorizontal,
  Navigation,
  Radio,
  Route,
  Settings,
  Terminal,
  TrainFront,
  X,
} from 'lucide-react';
import type { ActiveTab, AppMode } from '../types/transit.ts';

interface SidebarProps {
  appMode: AppMode;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onSelectPlanner: () => void;
  onToggleInspector: () => void;
}

const DESKTOP_NAV: Array<{ id: ActiveTab; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'routes', label: 'Routes', icon: Route },
  { id: 'stops', label: 'Schedules', icon: Clock },
  { id: 'journey', label: 'Journey Planner', icon: Navigation },
  { id: 'live', label: 'Live Bus Tracking', icon: Radio },
  { id: 'metro', label: 'Metro & Trains', icon: TrainFront },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  appMode,
  activeTab,
  onSelectTab,
  onSelectPlanner,
  onToggleInspector,
}: SidebarProps) {
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <>
      {/* Desktop Soft-Glassmorphic Sidebar */}
      <aside className="hidden w-56 shrink-0 flex-col justify-between rounded-3xl border border-white/80 bg-white/80 p-3 shadow-[0_12px_36px_-12px_rgba(30,58,138,0.12)] backdrop-blur-xl md:flex xl:w-60">
        <div className="space-y-1.5">
          <div className="px-3 pb-1.5 pt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Navigation
          </div>

          {DESKTOP_NAV.map((item) => {
            const Icon = item.icon;
            const active = appMode === 'transit' && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-xs font-bold transition-all ${
                  active
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                    : 'text-slate-600 hover:bg-blue-50/70 hover:text-blue-700'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Pinned Footer Attribution Badge */}
        <div className="space-y-2 border-t border-slate-200/70 pt-3">
          <button
            type="button"
            onClick={onToggleInspector}
            className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/90 px-3 py-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <Terminal className="h-3.5 w-3.5 text-emerald-600" />
            <span>Live API Inspector</span>
          </button>

          <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/90 to-indigo-50/80 px-3 py-2.5 text-center text-[10px] font-semibold leading-snug text-slate-600">
            Powered by <span className="font-bold text-blue-700">OpenStreetMap</span> &amp;{' '}
            <span className="font-bold text-indigo-700">Chennai Transit Data</span>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar (< 768px) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-slate-200/90 bg-white/95 px-1 py-1 shadow-[0_-6px_24px_rgba(15,23,42,0.08)] backdrop-blur-xl md:hidden"
      >
        <button
          type="button"
          onClick={() => {
            setMoreOpen(false);
            onSelectTab('home');
          }}
          className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-bold transition ${
            appMode === 'transit' && activeTab === 'home'
              ? 'bg-blue-50 text-blue-600'
              : 'text-slate-500'
          }`}
        >
          <Home className="h-4 w-4" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMoreOpen(false);
            onSelectTab('routes');
          }}
          className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-bold transition ${
            appMode === 'transit' && activeTab === 'routes'
              ? 'bg-blue-50 text-blue-600'
              : 'text-slate-500'
          }`}
        >
          <Route className="h-4 w-4" />
          <span>Routes</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMoreOpen(false);
            onSelectTab('live');
          }}
          className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-bold transition ${
            appMode === 'transit' && activeTab === 'live'
              ? 'bg-blue-50 text-blue-600'
              : 'text-slate-500'
          }`}
        >
          <Radio className="h-4 w-4" />
          <span>Live Bus</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMoreOpen(false);
            onSelectPlanner();
          }}
          className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-bold transition ${
            appMode === 'planner' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500'
          }`}
        >
          <Compass className="h-4 w-4" />
          <span>Planner</span>
        </button>

        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-bold transition ${
            moreOpen ||
            (appMode === 'transit' &&
              ['stops', 'journey', 'metro', 'settings'].includes(activeTab))
              ? 'bg-blue-50 text-blue-600'
              : 'text-slate-500'
          }`}
        >
          <MoreHorizontal className="h-4 w-4" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile "More" Drawer */}
      {moreOpen && (
        <div className="fixed inset-x-3 bottom-16 z-50 rounded-3xl border border-slate-200 bg-white/95 p-3 shadow-2xl backdrop-blur-xl md:hidden">
          <div className="mb-2 flex items-center justify-between px-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              More Tools
            </span>
            <button
              type="button"
              onClick={() => setMoreOpen(false)}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'stops', label: 'Schedules', icon: Clock },
                { id: 'journey', label: 'Journey Planner', icon: Navigation },
                { id: 'metro', label: 'Metro & Trains', icon: TrainFront },
                { id: 'settings', label: 'Settings', icon: Settings },
              ] as const
            ).map((sub) => {
              const Icon = sub.icon;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onSelectTab(sub.id);
                  }}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 hover:bg-blue-50"
                >
                  <Icon className="h-4 w-4 text-blue-600" />
                  <span>{sub.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              onToggleInspector();
            }}
            className="mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-3 text-xs font-bold text-white"
          >
            <Terminal className="h-4 w-4 text-emerald-400" />
            <span>Open Live API Inspector</span>
          </button>
        </div>
      )}
    </>
  );
}
