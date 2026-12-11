import { useState } from 'react';
import { Check, ChevronDown, Copy, ShieldCheck, ShieldAlert, Terminal, X } from 'lucide-react';
import type { ApiMeta } from '../types/transit.ts';

interface ApiInspectorProps {
  open: boolean;
  onClose: () => void;
  history: ApiMeta[];
}

export function ApiInspector({ open, onClose, history }: ApiInspectorProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const activeMeta = history[selectedIndex] || history[0] || null;

  const handleCopyJson = async () => {
    if (!activeMeta) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(activeMeta.rawPayload, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <section className="border-t border-slate-800 bg-slate-950 text-slate-100 shadow-2xl">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-2">
        <div className="flex items-center gap-2.5">
          <Terminal className="h-4 w-4 text-emerald-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Live API Inspector
          </span>
          <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400">
            Third-Party Proxy Proof
          </span>
        </div>

        <div className="flex items-center gap-2">
          {history.length > 0 && (
            <div className="relative flex items-center">
              <select
                value={Math.min(selectedIndex, history.length - 1)}
                onChange={(e) => setSelectedIndex(Number(e.target.value))}
                className="appearance-none rounded-lg border border-slate-700 bg-slate-900 py-1 pl-2.5 pr-7 font-mono text-[11px] text-slate-200 focus:border-sky-500 focus:outline-none"
                aria-label="Select recorded API request"
              >
                {history.map((item, idx) => (
                  <option key={`${item.timestamp}-${idx}`} value={idx}>
                    #{idx + 1} [{item.provider.toUpperCase()}] {item.statusCode} · {item.latencyMs}ms
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-slate-400" />
            </div>
          )}

          {activeMeta && (
            <button
              type="button"
              onClick={handleCopyJson}
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-800"
            >
              {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
              {copied ? 'Copied' : 'Copy JSON'}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close API Inspector"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Body */}
      {!activeMeta ? (
        <div className="px-4 py-6 text-center text-xs text-slate-400">
          Make any route, stop, journey, or live tracking request to inspect the genuine third-party API call and raw JSON response.
        </div>
      ) : (
        <div className="grid max-h-64 grid-cols-1 divide-y divide-slate-800 overflow-hidden lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Request Metadata */}
          <div className="space-y-2.5 overflow-y-auto p-3.5 text-xs lg:col-span-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-sky-500/20 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-300">
                {activeMeta.method}
              </span>
              <span
                className={`rounded px-2 py-0.5 font-mono text-[11px] font-bold ${
                  activeMeta.statusCode >= 200 && activeMeta.statusCode < 300
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                HTTP {activeMeta.statusCode}
              </span>
              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                {activeMeta.latencyMs} ms
              </span>
              <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                {activeMeta.authStatus === 'missing_key' || activeMeta.authStatus === 'error' ? (
                  <ShieldAlert className="h-3 w-3 text-amber-400" />
                ) : (
                  <ShieldCheck className="h-3 w-3 text-emerald-400" />
                )}
                auth: {activeMeta.authStatus}
              </span>
            </div>

            <div>
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Third-Party Endpoint Called
              </div>
              <div className="break-all rounded-lg border border-slate-800 bg-slate-900 p-2 font-mono text-[11px] text-emerald-300">
                {activeMeta.endpoint}
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>
                Provider:{' '}
                <strong className="text-slate-200">
                  {activeMeta.provider === 'tfl'
                    ? 'TfL Unified API'
                    : 'Chennai MTC (OSRM / Transitland)'}
                </strong>
              </span>
              <span>{new Date(activeMeta.timestamp).toLocaleTimeString()}</span>
            </div>

            {activeMeta.note && (
              <p className="rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 text-[11px] text-slate-300">
                {activeMeta.note}
              </p>
            )}
          </div>

          {/* Raw JSON Payload */}
          <div className="overflow-auto bg-slate-950 p-3.5 lg:col-span-7">
            <pre className="font-mono text-[11px] leading-relaxed text-slate-200">
              {JSON.stringify(activeMeta.rawPayload, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </section>
  );
}
