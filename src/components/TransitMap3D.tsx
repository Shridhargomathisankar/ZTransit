import { useEffect, useRef, useState } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import * as maplibregl from 'maplibre-gl';
import { Box, Compass, Layers, LocateFixed, MousePointerClick } from 'lucide-react';
import type {
  JourneyLeg,
  JourneyOption,
  LiveVehicle,
  TransitStop,
  TripModeId,
  TripModeOption,
} from '../types/transit.ts';

type MapTheme = 'liberty' | 'positron' | 'raster';

export interface TransitMap3DProps {
  center: [number, number];
  routes?: [number, number][][];
  routePolylines?: [number, number][][];
  stops: TransitStop[];
  selectedStop?: TransitStop | null;
  selectedStopId?: string | null;
  journey?: JourneyOption | null;
  journeyLegs?: JourneyLeg[];
  budgetMode?: TripModeOption | null;
  liveVehicles: LiveVehicle[];
  focusedPoint: [number, number] | null;
  userLocation: [number, number] | null;
  userAreaLabel?: string | null;
  userAccuracyMeters?: number | null;
  onSelectStop?: (stop: TransitStop) => void;
  onLocateMe: () => void;
  onLocationChange: (coords: [number, number]) => void;
}

const RASTER_FALLBACK_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    'osm-raster': {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '&copy; OpenStreetMap contributors',
    },
    'esri-light': {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      attribution: 'Tiles &copy; Esri',
    },
  },
  layers: [
    {
      id: 'esri-light-layer',
      type: 'raster',
      source: 'esri-light',
      paint: { 'raster-opacity': 0.35 },
    },
    {
      id: 'osm-raster-layer',
      type: 'raster',
      source: 'osm-raster',
      paint: { 'raster-opacity': 1 },
    },
  ],
};

const STYLES: Record<MapTheme, { label: string; style: string | maplibregl.StyleSpecification }> = {
  liberty: { label: '3D Liberty', style: 'https://tiles.openfreemap.org/styles/liberty' },
  positron: { label: 'Clean Positron', style: 'https://tiles.openfreemap.org/styles/positron' },
  raster: { label: 'OSM Raster', style: RASTER_FALLBACK_STYLE },
};

const SOURCE_ROUTES_ID = 'ztransit-routes-source';
const LAYER_GLOW_ID = 'ztransit-routes-glow';
const LAYER_LINE_ID = 'ztransit-routes-line';
const LAYER_WALK_ID = 'ztransit-routes-walk';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getModeColor(mode: string | TripModeId): string {
  const m = mode.toLowerCase();
  if (m === 'walking' || m === 'walk') return '#64748b';
  if (m === 'tube' || m === 'metro' || m === 'subway' || m === 'flight') return '#0ea5e9';
  if (m === 'train' || m === 'dlr' || m === 'overground' || m === 'elizabeth-line' || m === 'rail') {
    return '#7c3aed';
  }
  if (m === 'bike') return '#f59e0b';
  if (m === 'car') return '#10b981';
  return '#ef4444';
}

function toLngLat(pt: [number, number]): [number, number] {
  return [pt[1], pt[0]];
}

export function TransitMap3D({
  center,
  routes,
  routePolylines,
  stops,
  selectedStop,
  selectedStopId,
  journey,
  journeyLegs,
  budgetMode,
  liveVehicles,
  focusedPoint,
  userLocation,
  userAreaLabel,
  userAccuracyMeters,
  onSelectStop,
  onLocateMe,
  onLocationChange,
}: TransitMap3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const onLocationChangeRef = useRef(onLocationChange);
  const onSelectStopRef = useRef(onSelectStop);
  const dataSyncRef = useRef<() => void>(() => {});
  const vectorWatchdogRef = useRef<number | null>(null);
  const mapThemeRef = useRef<MapTheme>('liberty');

  const [mapTheme, setMapTheme] = useState<MapTheme>('liberty');
  const [is3D, setIs3D] = useState(true);
  const [setLocationMode, setSetLocationMode] = useState(false);
  const [fallbackNotice, setFallbackNotice] = useState(false);

  onLocationChangeRef.current = onLocationChange;
  onSelectStopRef.current = onSelectStop;
  mapThemeRef.current = mapTheme;

  const activePolylines = routePolylines ?? routes ?? [];
  const activeLegs = journeyLegs ?? journey?.legs ?? [];
  const activeStopId = selectedStopId ?? selectedStop?.id ?? null;

  const clearWatchdog = () => {
    if (vectorWatchdogRef.current !== null) {
      window.clearTimeout(vectorWatchdogRef.current);
      vectorWatchdogRef.current = null;
    }
  };

  // Ensure 3D extruded buildings & route GeoJSON layers exist on the active style
  const setupMapLayers = (map: maplibregl.Map) => {
    // 1. Configure or add 3D buildings layer for zoom >= 14
    if (map.getLayer('building-3d')) {
      try {
        map.setLayerZoomRange('building-3d', 14, 24);
        map.setPaintProperty('building-3d', 'fill-extrusion-opacity', 0.78);
      } catch {
        // Ignore if style layer properties differ
      }
    } else if (map.getSource('openmaptiles')) {
      try {
        map.addLayer({
          id: 'building-3d',
          source: 'openmaptiles',
          'source-layer': 'building',
          type: 'fill-extrusion',
          minzoom: 14,
          paint: {
            'fill-extrusion-color': '#cbd5e1',
            'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 12],
            'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
            'fill-extrusion-opacity': 0.72,
          },
        });
      } catch {
        // Ignore if source layer unavailable
      }
    }

    // 2. Add GeoJSON source + glowing route layers
    if (!map.getSource(SOURCE_ROUTES_ID)) {
      map.addSource(SOURCE_ROUTES_ID, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
    }

    if (!map.getLayer(LAYER_GLOW_ID)) {
      map.addLayer({
        id: LAYER_GLOW_ID,
        type: 'line',
        source: SOURCE_ROUTES_ID,
        filter: ['!=', ['get', 'dashed'], true],
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 11,
          'line-opacity': 0.25,
          'line-blur': 4,
        },
      });
    }

    if (!map.getLayer(LAYER_LINE_ID)) {
      map.addLayer({
        id: LAYER_LINE_ID,
        type: 'line',
        source: SOURCE_ROUTES_ID,
        filter: ['!=', ['get', 'dashed'], true],
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 4.5,
          'line-opacity': 0.95,
        },
      });
    }

    if (!map.getLayer(LAYER_WALK_ID)) {
      map.addLayer({
        id: LAYER_WALK_ID,
        type: 'line',
        source: SOURCE_ROUTES_ID,
        filter: ['==', ['get', 'dashed'], true],
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 3.5,
          'line-dasharray': [2, 2],
          'line-opacity': 0.9,
        },
      });
    }

    dataSyncRef.current();
  };

  // Initialize MapLibre GL JS map once + ResizeObserver + vector->raster fallback
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = new maplibregl.Map({
      container: el,
      style: STYLES.liberty.style,
      center: [center[1], center[0]],
      zoom: 12.5,
      pitch: 55,
      bearing: -18,
      maxPitch: 75,
    });

    map.addControl(
      new maplibregl.NavigationControl({ visualizePitch: true, showCompass: true }),
      'bottom-right'
    );

    const triggerRasterFallback = () => {
      clearWatchdog();
      if (mapThemeRef.current !== 'raster') {
        mapThemeRef.current = 'raster';
        setMapTheme('raster');
        setFallbackNotice(true);
        map.setStyle(RASTER_FALLBACK_STYLE);
      }
    };

    // Start 3.5s watchdog on initial vector load
    vectorWatchdogRef.current = window.setTimeout(() => {
      if (mapThemeRef.current !== 'raster' && !map.isStyleLoaded()) {
        triggerRasterFallback();
      }
    }, 3500);

    map.on('style.load', () => {
      setupMapLayers(map);
      map.resize();
    });

    map.on('styledata', () => {
      if (map.isStyleLoaded()) {
        clearWatchdog();
      }
    });

    map.on('load', () => {
      clearWatchdog();
      map.resize();
    });

    map.on('error', (evt) => {
      const errMsg = evt?.error?.message || '';
      const isVectorSourceErr =
        mapThemeRef.current !== 'raster' &&
        (errMsg.includes('openfreemap') ||
          errMsg.includes('Failed to fetch') ||
          errMsg.includes('Load failed') ||
          !map.isStyleLoaded());
      if (isVectorSourceErr) {
        triggerRasterFallback();
      }
    });

    const resizeObserver = new ResizeObserver(() => {
      map.resize();
    });
    resizeObserver.observe(el);

    mapRef.current = map;

    return () => {
      clearWatchdog();
      resizeObserver.disconnect();
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch style when user picks 3D Liberty / Clean Positron / OSM Raster
  const handleSelectTheme = (theme: MapTheme) => {
    const map = mapRef.current;
    setMapTheme(theme);
    setFallbackNotice(false);
    if (!map) return;

    clearWatchdog();
    if (theme !== 'raster') {
      vectorWatchdogRef.current = window.setTimeout(() => {
        if (mapThemeRef.current !== 'raster' && !map.isStyleLoaded()) {
          setMapTheme('raster');
          setFallbackNotice(true);
          map.setStyle(RASTER_FALLBACK_STYLE);
        }
      }, 3500);
    }
    map.setStyle(STYLES[theme].style);
  };

  // Toggle 2D / 3D tilt
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({
      pitch: is3D ? 60 : 0,
      bearing: is3D ? -20 : 0,
      duration: 650,
    });
  }, [is3D]);

  // Handle "Set Location" click-on-map mode
  useEffect(() => {
    const map = mapRef.current;
    const canvas = map?.getCanvas();
    if (!map || !canvas) return;

    canvas.style.cursor = setLocationMode ? 'crosshair' : '';
    if (!setLocationMode) return;

    const handleClick = (e: maplibregl.MapMouseEvent) => {
      onLocationChangeRef.current([e.lngLat.lat, e.lngLat.lng]);
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
      canvas.style.cursor = '';
    };
  }, [setLocationMode]);

  // Sync routes, journey legs, budget routes, stops, and live vehicles
  useEffect(() => {
    const syncData = () => {
      const map = mapRef.current;
      if (!map) return;

      const source = map.getSource(SOURCE_ROUTES_ID) as maplibregl.GeoJSONSource | undefined;
      if (!source) return;

      const features: GeoJSON.Feature<GeoJSON.LineString>[] = [];
      const boundsPts: [number, number][] = [];

      // 1. Standard route polylines
      for (const line of activePolylines) {
        if (line.length < 2) continue;
        features.push({
          type: 'Feature',
          properties: { color: '#ef4444', dashed: false },
          geometry: { type: 'LineString', coordinates: line.map(toLngLat) },
        });
        for (const pt of line) boundsPts.push(toLngLat(pt));
      }

      // 2. Journey legs
      for (const leg of activeLegs) {
        if (leg.geometry.length < 2) continue;
        const isWalk = leg.mode.toLowerCase() === 'walking' || leg.mode.toLowerCase() === 'walk';
        features.push({
          type: 'Feature',
          properties: { color: getModeColor(leg.mode), dashed: isWalk },
          geometry: { type: 'LineString', coordinates: leg.geometry.map(toLngLat) },
        });
        for (const pt of leg.geometry) boundsPts.push(toLngLat(pt));
      }

      // 3. Trip Budget selected mode geometry
      if (budgetMode && budgetMode.geometry.length >= 2) {
        const isAir = budgetMode.mode === 'flight';
        features.push({
          type: 'Feature',
          properties: { color: getModeColor(budgetMode.mode), dashed: isAir },
          geometry: { type: 'LineString', coordinates: budgetMode.geometry.map(toLngLat) },
        });
        for (const pt of budgetMode.geometry) boundsPts.push(toLngLat(pt));
      }

      source.setData({ type: 'FeatureCollection', features });

      // Clear old markers
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];

      // Journey origin/destination/transfer markers
      activeLegs.forEach((leg, idx) => {
        if (leg.fromCoord) {
          const isStart = idx === 0;
          const el = document.createElement('div');
          el.className = 'ztransit-3d-pin';
          el.style.cssText = `width:14px;height:14px;border-radius:9999px;border:2.5px solid #fff;background:${
            isStart ? '#10b981' : getModeColor(leg.mode)
          };box-shadow:0 2px 8px rgba(0,0,0,0.35);`;
          const m = new maplibregl.Marker({ element: el })
            .setLngLat(toLngLat(leg.fromCoord))
            .setPopup(
              new maplibregl.Popup({ offset: 12 }).setHTML(
                `<div style="font-size:12px;"><strong>${isStart ? 'Origin' : 'Transfer'}:</strong> ${escapeHtml(
                  leg.fromName
                )}</div>`
              )
            )
            .addTo(map);
          markersRef.current.push(m);
          boundsPts.push(toLngLat(leg.fromCoord));
        }

        if (idx === activeLegs.length - 1 && leg.toCoord) {
          const el = document.createElement('div');
          el.style.cssText =
            'width:15px;height:15px;border-radius:9999px;border:2.5px solid #fff;background:#ef4444;box-shadow:0 2px 8px rgba(0,0,0,0.35);';
          const m = new maplibregl.Marker({ element: el })
            .setLngLat(toLngLat(leg.toCoord))
            .setPopup(
              new maplibregl.Popup({ offset: 12 }).setHTML(
                `<div style="font-size:12px;"><strong>Destination:</strong> ${escapeHtml(leg.toName)}</div>`
              )
            )
            .addTo(map);
          markersRef.current.push(m);
          boundsPts.push(toLngLat(leg.toCoord));
        }
      });

      // Trip Budget waypoints (origin, station/airport hubs, destination)
      if (budgetMode) {
        for (const wp of budgetMode.waypoints) {
          const bg =
            wp.role === 'origin' ? '#10b981' : wp.role === 'destination' ? '#ef4444' : '#6366f1';
          const el = document.createElement('div');
          el.style.cssText = `width:16px;height:16px;border-radius:9999px;border:2.5px solid #fff;background:${bg};box-shadow:0 0 12px ${bg}aa;`;
          const m = new maplibregl.Marker({ element: el })
            .setLngLat([wp.lon, wp.lat])
            .setPopup(
              new maplibregl.Popup({ offset: 12 }).setHTML(
                `<div style="font-size:12px;">
                  <strong style="text-transform:uppercase;color:${bg};">${escapeHtml(wp.role)}</strong><br/>
                  ${escapeHtml(wp.name)}
                </div>`
              )
            )
            .addTo(map);
          markersRef.current.push(m);
          boundsPts.push([wp.lon, wp.lat]);
        }
      }

      // Stop markers
      for (const stop of stops) {
        const isSel = activeStopId === stop.id;
        const el = document.createElement('div');
        el.style.cssText = `width:${isSel ? 15 : 11}px;height:${
          isSel ? 15 : 11
        }px;border-radius:9999px;cursor:pointer;border:2px solid ${
          isSel ? '#0f172a' : '#ffffff'
        };background:${isSel ? '#f59e0b' : '#0284c7'};box-shadow:0 2px 6px rgba(0,0,0,0.3);`;

        const badge = stop.stopLetter ? `Stop ${escapeHtml(stop.stopLetter)}` : 'Bus Stop';
        const linesText = stop.lines?.length
          ? `<br/><span style="color:#475569;">Routes: ${escapeHtml(stop.lines.slice(0, 6).join(', '))}</span>`
          : '';

        const popup = new maplibregl.Popup({ offset: 12 }).setHTML(
          `<div style="font-size:12px;min-width:150px;">
            <div style="font-weight:700;color:#0f172a;">${escapeHtml(stop.name)}</div>
            <div style="color:#0284c7;font-size:11px;margin-top:2px;">${badge}${
              stop.sequence ? ` · #${stop.sequence}` : ''
            }</div>
            ${linesText}
          </div>`
        );

        el.addEventListener('click', () => {
          if (onSelectStopRef.current) onSelectStopRef.current(stop);
        });

        const m = new maplibregl.Marker({ element: el })
          .setLngLat([stop.lon, stop.lat])
          .setPopup(popup)
          .addTo(map);
        markersRef.current.push(m);
        boundsPts.push([stop.lon, stop.lat]);
      }

      // Live Bus Vehicle markers
      for (const vehicle of liveVehicles) {
        const etaLabel =
          vehicle.etaSeconds < 60 ? 'Due' : `${Math.round(vehicle.etaSeconds / 60)}m`;
        const el = document.createElement('div');
        el.className = 'ztransit-bus-pulse';
        el.style.cssText =
          'display:flex;align-items:center;gap:4px;background:#dc2626;color:#fff;border:2px solid #fff;border-radius:9999px;padding:2px 8px;font-size:11px;font-weight:700;box-shadow:0 3px 10px rgba(220,38,38,0.45);white-space:nowrap;cursor:pointer;';
        el.innerHTML = `<span>🚌</span><span>${escapeHtml(vehicle.lineName)}</span>`;

        const popup = new maplibregl.Popup({ offset: 14 }).setHTML(
          `<div style="font-size:12px;min-width:170px;">
            <div style="font-weight:700;color:#dc2626;">Route ${escapeHtml(
              vehicle.lineName
            )} · ${escapeHtml(vehicle.vehicleId)}</div>
            <div style="margin-top:3px;"><strong>To:</strong> ${escapeHtml(vehicle.destination)}</div>
            <div><strong>Next Stop:</strong> ${escapeHtml(vehicle.nextStopName)}</div>
            <div style="color:#059669;font-weight:600;margin-top:2px;">ETA: ${etaLabel} (${
              vehicle.etaSeconds
            }s)</div>
          </div>`
        );

        const m = new maplibregl.Marker({ element: el })
          .setLngLat([vehicle.lon, vehicle.lat])
          .setPopup(popup)
          .addTo(map);
        markersRef.current.push(m);
        boundsPts.push([vehicle.lon, vehicle.lat]);
      }

      // Fit bounds cleanly unless user location lock is driving the camera
      if (boundsPts.length > 1 && !userLocation) {
        const bounds = boundsPts.reduce(
          (b, coord) => b.extend(coord),
          new maplibregl.LngLatBounds(boundsPts[0], boundsPts[0])
        );
        map.fitBounds(bounds, {
          padding: 55,
          maxZoom: 15,
          pitch: is3D ? 55 : 0,
          duration: 750,
        });
      } else if (boundsPts.length === 1 && !userLocation) {
        map.flyTo({ center: boundsPts[0], zoom: 15, duration: 650 });
      }
    };

    dataSyncRef.current = syncData;
    syncData();
  }, [activePolylines, activeLegs, budgetMode, stops, liveVehicles, activeStopId, userLocation, is3D]);

  // Render draggable pulsing blue "You Are Here" marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    userMarkerRef.current?.remove();
    userMarkerRef.current = null;

    if (!userLocation) return;

    const el = document.createElement('div');
    el.className = 'ztransit-user-pulse';
    el.style.cssText =
      'width:18px;height:18px;border-radius:9999px;background:#2563eb;border:3px solid #ffffff;box-shadow:0 2px 10px rgba(37,99,235,0.65);cursor:grab;';

    const accText =
      userAccuracyMeters !== null && userAccuracyMeters !== undefined
        ? `±${userAccuracyMeters}m`
        : 'Manual Pin';
    const areaHtml = userAreaLabel
      ? `<div style="font-weight:600;color:#0f172a;margin-top:2px;">${escapeHtml(userAreaLabel)}</div>`
      : '';

    const popup = new maplibregl.Popup({ offset: 14 }).setHTML(
      `<div style="font-size:12px;min-width:165px;">
        <div style="font-weight:700;color:#2563eb;">You Are Here · ${accText}</div>
        ${areaHtml}
        <div style="font-family:monospace;font-size:10px;color:#475569;margin-top:2px;">${userLocation[0].toFixed(
          5
        )}, ${userLocation[1].toFixed(5)}</div>
        <div style="font-size:10px;color:#64748b;margin-top:2px;">Drag pin to fine-tune</div>
      </div>`
    );

    const marker = new maplibregl.Marker({ element: el, draggable: true })
      .setLngLat([userLocation[1], userLocation[0]])
      .setPopup(popup)
      .addTo(map);

    marker.on('dragend', () => {
      const ll = marker.getLngLat();
      onLocationChangeRef.current([ll.lat, ll.lng]);
    });

    marker.togglePopup();
    map.flyTo({
      center: [userLocation[1], userLocation[0]],
      zoom: Math.max(map.getZoom(), 15),
      pitch: is3D ? 58 : 0,
      duration: 650,
    });

    userMarkerRef.current = marker;
  }, [userLocation, userAreaLabel, userAccuracyMeters, is3D]);

  // Smooth flyTo when user focuses a stop or vehicle
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusedPoint) return;
    map.flyTo({
      center: [focusedPoint[1], focusedPoint[0]],
      zoom: 15.5,
      pitch: is3D ? 58 : 0,
      duration: 650,
    });
  }, [focusedPoint, is3D]);

  return (
    <div className="relative h-full min-h-[520px] w-full overflow-hidden bg-slate-200">
      <div ref={containerRef} className="h-full min-h-[520px] w-full" />

      {/* Top-Right Glassmorphic 3D HUD Controls */}
      <div className="absolute right-3 top-3 z-20 flex flex-wrap items-center justify-end gap-2">
        {/* Hybrid Vector / Raster Style Switcher */}
        <div className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-slate-900/85 p-1 text-white shadow-lg backdrop-blur-md">
          <Layers className="ml-1.5 h-3.5 w-3.5 text-slate-300" />
          {(Object.keys(STYLES) as MapTheme[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleSelectTheme(key)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                mapTheme === key
                  ? 'bg-indigo-500 text-white shadow-xs'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {STYLES[key].label}
            </button>
          ))}
        </div>

        {/* 2D / 3D Tilt Toggle */}
        <button
          type="button"
          onClick={() => setIs3D((v) => !v)}
          title="Toggle 2D top-down vs 3D isometric city tilt"
          className={`flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold shadow-lg backdrop-blur-md transition ${
            is3D
              ? 'border-indigo-400/50 bg-indigo-600/90 text-white'
              : 'border-white/20 bg-slate-900/85 text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Box className="h-3.5 w-3.5" />
          <span>{is3D ? '3D Tilt' : '2D Flat'}</span>
        </button>

        {/* Set Location Mode */}
        <button
          type="button"
          onClick={() => setSetLocationMode((v) => !v)}
          title="Click anywhere on the map to place your pin"
          className={`flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold shadow-lg backdrop-blur-md transition ${
            setLocationMode
              ? 'border-blue-400 bg-blue-600 text-white'
              : 'border-white/20 bg-slate-900/85 text-slate-200 hover:bg-slate-800'
          }`}
        >
          <MousePointerClick className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">
            {setLocationMode ? 'Click Map...' : 'Set Location'}
          </span>
        </button>

        {/* High-Accuracy Locate Me */}
        <button
          type="button"
          onClick={onLocateMe}
          title="Lock high-accuracy GPS location"
          className="flex h-9 items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-slate-900/85 px-3 text-xs font-semibold text-cyan-300 shadow-lg backdrop-blur-md transition hover:bg-slate-800"
        >
          <LocateFixed className="h-4 w-4 text-cyan-400" />
          <span className="hidden sm:inline">Locate Me</span>
        </button>
      </div>

      {/* Auto-Fallback Notification */}
      {fallbackNotice && (
        <div className="pointer-events-none absolute left-1/2 top-14 z-20 -translate-x-1/2 rounded-full border border-slate-700 bg-slate-900/90 px-3.5 py-1 text-[11px] font-semibold text-slate-100 shadow-xl backdrop-blur-md">
          Switched to OSM Raster tiles for reliable map display
        </div>
      )}

      {/* Set Location Active Banner */}
      {setLocationMode && (
        <div className="pointer-events-none absolute left-1/2 top-24 z-20 -translate-x-1/2 rounded-full border border-blue-400/40 bg-blue-600/95 px-3.5 py-1 text-xs font-semibold text-white shadow-xl backdrop-blur-md">
          Click anywhere on the map to drop your blue pin
        </div>
      )}

      {/* Bottom-Left Glassmorphic Legend */}
      <div className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-3 rounded-xl border border-white/15 bg-slate-900/85 px-3 py-1.5 text-[11px] font-medium text-slate-200 shadow-lg backdrop-blur-md">
        <span className="flex items-center gap-1.5">
          <Compass className="h-3.5 w-3.5 text-indigo-400" />
          WebGL 3D
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-500 ring-2 ring-white" />
          You (Draggable)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-500 ring-2 ring-white" />
          Stop
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-1 w-4 rounded-full bg-red-500" />
          Bus / Road
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-1 w-4 rounded-full bg-violet-500" />
          Train
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 border-t-2 border-dashed border-sky-400" />
          Flight / Walk
        </span>
      </div>
    </div>
  );
}
