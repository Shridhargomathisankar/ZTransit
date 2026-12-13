import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchReverseGeocode } from '../services/transitApi.ts';
import type { ApiMeta } from '../types/transit.ts';

export interface AccurateLocationState {
  coords: [number, number] | null;
  accuracyMeters: number | null;
  areaLabel: string | null;
  locating: boolean;
  diagnosticToast: string | null;
  isManualPin: boolean;
}

export function useAccurateLocation(options: {
  fallbackCoords: [number, number];
  onApiMeta?: (meta: ApiMeta) => void;
}) {
  const { fallbackCoords, onApiMeta } = options;
  const [state, setState] = useState<AccurateLocationState>({
    coords: null,
    accuracyMeters: null,
    areaLabel: null,
    locating: false,
    diagnosticToast: null,
    isManualPin: false,
  });

  const watchIdRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const bestFixRef = useRef<GeolocationPosition | null>(null);

  const cleanupWatch = useCallback(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => cleanupWatch, [cleanupWatch]);

  const reverseLookup = useCallback(
    async (lat: number, lon: number) => {
      try {
        const res = await fetchReverseGeocode({ lat, lon });
        if (onApiMeta && res.meta) onApiMeta(res.meta);
        if (res.ok && res.data?.displayName) {
          setState((prev) => ({
            ...prev,
            areaLabel: res.data.displayName,
          }));
        }
      } catch {
        // Keep coordinates even if reverse geocode fails
      }
    },
    [onApiMeta]
  );

  const finalizeFix = useCallback(
    (pos: GeolocationPosition) => {
      cleanupWatch();
      const { latitude, longitude, accuracy } = pos.coords;
      const roundedAcc = Math.round(accuracy);
      const isCoarseIp = roundedAcc > 500;

      setState({
        coords: [latitude, longitude],
        accuracyMeters: roundedAcc,
        areaLabel: null,
        locating: false,
        isManualPin: false,
        diagnosticToast: isCoarseIp
          ? `Browser returned coarse IP location (±${roundedAcc}m). Drag the blue pin or click Set Location to fine-tune.`
          : null,
      });

      reverseLookup(latitude, longitude);
    },
    [cleanupWatch, reverseLookup]
  );

  const locate = useCallback(() => {
    cleanupWatch();
    bestFixRef.current = null;

    if (!navigator.geolocation) {
      setState({
        coords: fallbackCoords,
        accuracyMeters: null,
        areaLabel: null,
        locating: false,
        isManualPin: false,
        diagnosticToast:
          'Geolocation API is unavailable in this browser; centered on default city hub.',
      });
      reverseLookup(fallbackCoords[0], fallbackCoords[1]);
      return;
    }

    setState((prev) => ({
      ...prev,
      locating: true,
      diagnosticToast: null,
    }));

    // Refine watchPosition fixes for up to 8 seconds or until accuracy <= 100m
    timerRef.current = window.setTimeout(() => {
      if (bestFixRef.current) {
        finalizeFix(bestFixRef.current);
      } else {
        cleanupWatch();
        setState((prev) => ({
          ...prev,
          locating: false,
          diagnosticToast:
            'GPS fix timed out before locking. Check browser location permissions or click Set Location on the map.',
        }));
      }
    }, 8000);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const best = bestFixRef.current;
        if (!best || pos.coords.accuracy < best.coords.accuracy) {
          bestFixRef.current = pos;
          setState((prev) => ({
            ...prev,
            coords: [pos.coords.latitude, pos.coords.longitude],
            accuracyMeters: Math.round(pos.coords.accuracy),
            isManualPin: false,
          }));
        }

        if (pos.coords.accuracy <= 100) {
          finalizeFix(pos);
        }
      },
      (err) => {
        cleanupWatch();
        if (bestFixRef.current) {
          finalizeFix(bestFixRef.current);
          return;
        }

        if (err.code === err.PERMISSION_DENIED) {
          setState({
            coords: fallbackCoords,
            accuracyMeters: null,
            areaLabel: null,
            locating: false,
            isManualPin: false,
            diagnosticToast:
              'Location permission denied; defaulted to city hub. Enable GPS or use Set Location.',
          });
          reverseLookup(fallbackCoords[0], fallbackCoords[1]);
        } else {
          setState((prev) => ({
            ...prev,
            locating: false,
            diagnosticToast: `GPS unavailable (${err.message}). Click Set Location to place your pin manually.`,
          }));
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 15000,
      }
    );
  }, [cleanupWatch, fallbackCoords, finalizeFix, reverseLookup]);

  const setManualLocation = useCallback(
    (coords: [number, number]) => {
      cleanupWatch();
      setState({
        coords,
        accuracyMeters: null,
        areaLabel: null,
        locating: false,
        isManualPin: true,
        diagnosticToast: null,
      });
      reverseLookup(coords[0], coords[1]);
    },
    [cleanupWatch, reverseLookup]
  );

  const resetLocation = useCallback(() => {
    cleanupWatch();
    setState({
      coords: null,
      accuracyMeters: null,
      areaLabel: null,
      locating: false,
      diagnosticToast: null,
      isManualPin: false,
    });
  }, [cleanupWatch]);

  return {
    ...state,
    locate,
    setManualLocation,
    resetLocation,
  };
}
