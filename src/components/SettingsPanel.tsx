import { LocateFixed, MapPin, Terminal } from 'lucide-react';
import type { DataSource } from '../types/transit.ts';

interface SettingsPanelProps {
  source: DataSource;
  onSourceChange: (source: DataSource) => void;
  inspectorOpen: boolean;
  onToggleInspector: () => void;
  onLocateMe: () => void;
}

export function SettingsPanel({
  source,
  onSourceChange,
  inspectorOpen,
  onToggleInspector,
  onLocateMe,
}: SettingsPanelProps) {
  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto pr-1">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5">
        <div className="mb-2 flex items-center gap-2 text-xs font-extrabold text-slate-900">
          <MapPin className="h-4 w-4 text-blue-600" />
          <span>Active City Network</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onSourceChange('chennai')}
            className={`min-h-[44px] rounded-xl border text-xs font-bold transition ${
              source === 'chennai'
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            Chennai MTC
          </button>
          <button
            type="button"
            onClick={() => onSourceChange('tfl')}
            className={`min-h-[44px] rounded-xl border text-xs font-bold transition ${
              source === 'tfl'
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            London (TfL Demo)
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5">
        <div className="mb-2 text-xs font-extrabold text-slate-900">GPS &amp; Developer Tools</div>
        <div className="space-y-2">
          <button
            type="button"
            onClick={onLocateMe}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-blue-50 px-3 text-xs font-bold text-blue-700 hover:bg-blue-100"
          >
            <LocateFixed className="h-4 w-4" />
            Re-lock High-Accuracy GPS
          </button>

          <button
            type="button"
            onClick={onToggleInspector}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 text-xs font-bold text-white hover:bg-slate-800"
          >
            <Terminal className="h-4 w-4 text-emerald-400" />
            {inspectorOpen ? 'Hide Live API Inspector' : 'Show Live API Inspector'}
          </button>
        </div>
      </div>
    </div>
  );
}
