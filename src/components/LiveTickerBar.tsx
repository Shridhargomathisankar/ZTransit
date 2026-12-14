import { useEffect, useState } from 'react';
import { Radio, Sparkles, Terminal, TrainFront, TrafficCone } from 'lucide-react';
import type { DataSource } from '../types/transit.ts';

interface LiveTickerBarProps {
  source: DataSource;
  onQuickAction: () => void;
  onOpenInspector: () => void;
}

const CHENNAI_ALERTS = [
  {
    icon: Radio,
    color: 'text-emerald-600',
    badge: 'MTC LIVE',
    text: 'MTC Bus 21G arriving in 2 min at Guindy Industrial Estate • Route 570 running every 8 min on OMR',
  },
  {
    icon: TrainFront,
    color: 'text-indigo-600',
    badge: 'CMRL METRO',
    text: 'CMRL Blue & Green Lines operating on schedule (5-min headway at Central & Alandur)',
  },
  {
    icon: TrafficCone,
    color: 'text-amber-600',
    badge: 'TRAFFIC',
    text: 'Anna Salai traffic status: Moderate flow near Saidapet • GST Road smooth toward Tambaram',
  },
];

const TFL_ALERTS = [
  {
    icon: Radio,
    color: 'text-emerald-600',
    badge: 'TfL LIVE',
    text: 'London Bus Route 24 active predictions streaming live • Trafalgar Square departures on time',
  },
  {
    icon: TrainFront,
    color: 'text-indigo-600',
    badge: 'UNDERGROUND',
    text: 'Victoria & Northern Lines operating with Good Service across Zone 1',
  },
];

export function LiveTickerBar({
  source,
  onQuickAction,
  onOpenInspector,
}: LiveTickerBarProps) {
  const alerts = source === 'chennai' ? CHENNAI_ALERTS : TFL_ALERTS;
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % alerts.length);
    }, 5000);
    return () => window.clearInterval(id);
  }, [alerts.length]);

  const active = alerts[index % alerts.length];
  const Icon = active.icon;

  return (
    <div className="relative flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/80 bg-white/80 px-3.5 py-2 shadow-sm backdrop-blur-xl">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
          {active.badge}
        </span>
        <Icon className={`h-4 w-4 shrink-0 ${active.color}`} />
        <p className="truncate text-xs font-semibold text-slate-700">{active.text}</p>
      </div>

      {/* Quick Ticker Controls + Floating Action Button */}
      <div className="flex items-center gap-2">
        <div className="hidden items-center gap-1 sm:flex">
          {alerts.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Alert ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`h-1.5 rounded-full transition-all ${
                i === index % alerts.length ? 'w-5 bg-blue-600' : 'w-1.5 bg-slate-300'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={onOpenInspector}
          title="Open Live API Inspector"
          className="hidden min-h-[36px] items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 sm:inline-flex"
        >
          <Terminal className="h-3 w-3 text-emerald-600" />
          <span>API Proof</span>
        </button>

        {/* Floating Action Button */}
        <button
          type="button"
          onClick={onQuickAction}
          title="Quick GPS & Nearest Stops"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/30 transition hover:scale-105 active:scale-95"
        >
          <Sparkles className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
