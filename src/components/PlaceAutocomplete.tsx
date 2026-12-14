import { useEffect, useRef, useState } from 'react';
import { Loader2, MapPin, Search } from 'lucide-react';
import { fetchPlaceSuggestions } from '../services/transitApi.ts';
import type { DataSource, PlaceSuggestion } from '../types/transit.ts';

interface PlaceAutocompleteProps {
  source: DataSource;
  mode?: 'transit' | 'trip';
  value: string;
  onChange: (value: string) => void;
  onSelect: (suggestion: PlaceSuggestion) => void;
  placeholder?: string;
  showSearchIcon?: boolean;
  focusRingClass?: string;
  ariaLabel?: string;
}

export function PlaceAutocomplete({
  source,
  mode = 'transit',
  value,
  onChange,
  onSelect,
  placeholder,
  showSearchIcon = false,
  focusRingClass = 'focus:border-sky-500 focus:ring-sky-500/20',
  ariaLabel,
}: PlaceAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const skipNextFetchRef = useRef(false);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Debounced (250ms) live suggestion fetch
  useEffect(() => {
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }

    const trimmed = value.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setOpen(false);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetchPlaceSuggestions({
          source,
          mode,
          q: trimmed,
          signal: controller.signal,
        });
        if (res.ok && Array.isArray(res.data)) {
          setSuggestions(res.data);
          if (document.activeElement === inputRef.current) {
            setOpen(res.data.length > 0);
          }
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSuggestions([]);
        }
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value, source, mode]);

  const handleChoose = (item: PlaceSuggestion) => {
    skipNextFetchRef.current = true;
    setOpen(false);
    onChange(item.label);
    onSelect(item);
  };

  return (
    <div ref={containerRef} className="relative flex-1">
      {showSearchIcon && (
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      )}
      <input
        ref={inputRef}
        type="text"
        value={value}
        aria-label={ariaLabel}
        onFocus={() => {
          if (suggestions.length > 0) setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
        }}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`min-h-[44px] w-full rounded-xl border border-slate-200 bg-white py-2 ${
          showSearchIcon ? 'pl-9' : 'pl-3'
        } pr-8 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 ${focusRingClass}`}
      />
      {loading && (
        <Loader2 className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-slate-400" />
      )}

      {open && suggestions.length > 0 && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl"
        >
          {suggestions.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => handleChoose(item)}
                className="flex min-h-[44px] w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition hover:bg-slate-50"
              >
                <div className="flex min-w-0 items-start gap-2">
                  <MapPin
                    className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                      item.kind === 'stop' ? 'text-red-600' : 'text-sky-600'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-slate-900">
                      {item.label}
                    </div>
                    {item.sublabel && (
                      <div className="truncate text-[11px] text-slate-500">{item.sublabel}</div>
                    )}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                    item.kind === 'stop'
                      ? 'bg-red-50 text-red-700'
                      : 'bg-sky-50 text-sky-700'
                  }`}
                >
                  {item.kind === 'stop' ? 'MTC Stop' : 'Place'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
