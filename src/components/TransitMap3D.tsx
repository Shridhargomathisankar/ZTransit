import { useEffect, useRef, useState } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import * as maplibregl from 'maplibre-gl';
import { Box, Compass, Eye, Layers, LocateFixed, MousePointerClick } from 'lucide-react';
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

const RASTER_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    'osm-raster': {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '&copy; OpenStreetMap contributors',
    },
  },
  layers: [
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
  raster: { label: '2D Flat / Raster', style: RASTER_STYLE },
};

const TERRAIN_SOURCE_ID = 'terrainSource';
const BUILDING_3D_LAYER_ID = '3d-buildings';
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

  const [mapTheme, setMapTheme] = useState<MapTheme>('liberty');
  const [cameraMode, setCameraMode] = useState<'eye3d' | 'top2d'>('eye3d');
  const [setLocationMode, setSetLocationMode] = useState(false);

  const cameraModeRef = useRef(cameraMode);
  const mapThemeRef = useRef(mapTheme);
  onLocationChangeRef.current = onLocationChange;
  onSelectStopRef.current = onSelectStop;
  cameraModeRef.current = cameraMode;
  mapThemeRef.current = mapTheme;

  const activePolylines = routePolylines ?? routes ?? [];
  const activeLegs = journeyLegs ?? journey?.legs ?? [];
  const activeStopId = selectedStopId ?? selectedStop?.id ?? null;

  const apply3DEnvironment = (map: maplibregl.Map, enable3D: boolean, theme: MapTheme) => {
    const isVector = theme !== 'raster';

    // 1. Add / configure 3D Extruded Buildings (minzoom: 12, height-interpolated shading)
    if (isVector && map.getSource('openmaptiles')) {
      const buildingColorExpr: maplibregl.ExpressionSpecification = [
        'interpolate',
        ['linear'],
        ['coalesce', ['get', 'render_height'], 12],
        0,
        '#cbd5e1',
        25,
        '#94a3b8',
        60,
        '#6366f1',
      ];
      const buildingHeightExpr: maplibregl.ExpressionSpecification = [
        'coalesce',
        ['get', 'render_height'],
        12,
      ];
      const buildingBaseExpr: maplibregl.ExpressionSpecification = [
        'coalesce',
        ['get', 'render_min_height'],
        0,
      ];

      // Replace or upgrade built-in 'building-3d' / add custom '3d-buildings'
      if (map.getLayer('building-3d')) {
        try {
          map.setLayerZoomRange('building-3d', 12, 24);
          map.setPaintProperty('building-3d', 'fill-extrusion-color', buildingColorExpr);
          map.setPaintProperty('building-3d', 'fill-extrusion-opacity', enable3D ? 0.92 : 0.3);
        } catch {
          // ignore style property diffs
        }
      } else if (!map.getLayer(BUILDING_3D_LAYER_ID)) {
        try {
          map.addLayer({
            id: BUILDING_3D_LAYER_ID,
            source: 'openmaptiles',
            'source-layer': 'building',
            type: 'fill-extrusion',
            minzoom: 12,
            paint: {
              'fill-extrusion-color': buildingColorExpr,
              'fill-extrusion-height': buildingHeightExpr,
              'fill-extrusion-base': buildingBaseExpr,
              'fill-extrusion-opacity': enable3D ? 0.92 : 0.3,
            },
          });
        } catch {
          // ignore if building source-layer unavailable
        }
      } else {
        try {
          map.setPaintProperty(
            BUILDING_3D_LAYER_ID,
            'fill-extrusion-opacity',
            enable3D ? 0.92 : 0.3
          );
        } catch {
          // ignore
        }
      }
    }

    // 2. AWS Terrarium 3D DEM Terrain (capped at maxzoom 14 to avoid 404s) + Sky Horizon
    if (isVector) {
      try {
        if (!map.getSource(TERRAIN_SOURCE_ID)) {
          map.addSource(TERRAIN_SOURCE_ID, {
            type: 'raster-dem',
            tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
            encoding: 'terrarium',
            tileSize: 256,
            maxzoom: 14,
          });
        }
        map.setTerrain(
          enable3D ? { source: TERRAIN_SOURCE_ID, exaggeration: 1.4 } : null
        );
      } catch {
        // ignore if terrain source fails
      }

      try {
        map.setSky({
          'sky-color': '#7dd3fc',
          'sky-horizon-blend': 0.5,
          'horizon-color': '#e2e8f0',
          'horizon-fog-blend': 0.55,
          'fog-color': '#f1f5f9',
          'fog-ground-blend': 0.35,
          'atmosphere-blend': 0.85,
        });
      } catch {
        // ignore
      }
    } else {
      try {
        map.setTerrain(null);
      } catch {
        // ignore
      }
    }
  };

  // Ensure route GeoJSON layers & 3D buildings/terrain exist on active style
  const setupMapLayers = (map: maplibregl.Map) => {
    apply3DEnvironment(map, cameraModeRef.current === 'eye3d', mapThemeRef.current);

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
          'line-width': 12,
          'line-opacity': 0.28,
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
          'line-width': 4.8,
          'line-opacity': 0.96,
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

  // Initialize MapLibre GL JS once (locked on OpenFreeMap Liberty unless user toggles)
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = new maplibregl.Map({
      container: el,
      style: STYLES.liberty.style,
      center: [center[1], center[0]],
      zoom: 13.5,
      pitch: 60,
      bearing: -20,
      maxPitch: 85,
    });

    map.addControl(
      new maplibregl.NavigationControl({ visualizePitch: true, showCompass: true }),
      'bottom-right'
    );

    map.on('style.load', () => {
      setupMapLayers(map);
      map.resize();
    });

    map.on('load', () => {
      map.resize();
    });

    const resizeObserver = new ResizeObserver(() => {
      map.resize();
    });
    resizeObserver.observe(el);

    mapRef.current = map;

    return () => {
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

  // Explicit user style switch (never auto-downgrades)
  const handleSelectTheme = (theme: MapTheme) => {
    const map = mapRef.current;
    setMapTheme(theme);
    mapThemeRef.current = theme;
    if (theme === 'raster') {
      setCameraMode('top2d');
      cameraModeRef.current = 'top2d';
    }
    if (map) {
      map.setStyle(STYLES[theme].style);
      if (theme === 'raster') {
        map.easeTo({ pitch: 0, bearing: 0, duration: 500 });
      }
    }
  };

  // Camera perspective buttons: Eye-Level 3D vs 2D Top-Down
  const handleCameraPreset = (mode: 'eye3d' | 'top2d') => {
    const map = mapRef.current;
    setCameraMode(mode);
    cameraModeRef.current = mode;

    if (!map) return;

    if (mode === 'eye3d') {
      if (mapThemeRef.current === 'raster') {
        setMapTheme('liberty');
        mapThemeRef.current = 'liberty';
        map.setStyle(STYLES.liberty.style);
      } else {
        apply3DEnvironment(map, true, mapThemeRef.current);
      }
      map.easeTo({
        pitch: 72,
        zoom: Math.max(map.getZoom(), 16),
        bearing: -20,
        duration: 750,
      });
    } else {
      apply3DEnvironment(map, false, mapThemeRef.current);
      map.easeTo({
        pitch: 0,
        bearing: 0,
        duration: 600,
      });
    }
  };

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

      const targetPitch = cameraModeRef.current === 'eye3d' ? 66 : 0;

      if (boundsPts.length > 1 && !userLocation) {
        const bounds = boundsPts.reduce(
          (b, coord) => b.extend(coord),
          new maplibregl.LngLatBounds(boundsPts[0], boundsPts[0])
        );
        map.fitBounds(bounds, {
          padding: 55,
          maxZoom: 15.5,
          pitch: targetPitch,
          duration: 750,
        });
      } else if (boundsPts.length === 1 && !userLocation) {
        map.flyTo({ center: boundsPts[0], zoom: 15.5, pitch: targetPitch, duration: 650 });
      }
    };

    dataSyncRef.current = syncData;
    syncData();
  }, [activePolylines, activeLegs, budgetMode, stops, liveVehicles, activeStopId, userLocation]);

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
      zoom: Math.max(map.getZoom(), 15.5),
      pitch: cameraModeRef.current === 'eye3d' ? 68 : 0,
      duration: 650,
    });

    userMarkerRef.current = marker;
  }, [userLocation, userAreaLabel, userAccuracyMeters]);

  // Smooth flyTo when user focuses a stop or vehicle
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusedPoint) return;
    map.flyTo({
      center: [focusedPoint[1], focusedPoint[0]],
      zoom: 16,
      pitch: cameraModeRef.current === 'eye3d' ? 70 : 0,
      duration: 650,
    });
  }, [focusedPoint]);

  return (
    <div className="relative h-full min-h-[520px] w-full overflow-hidden bg-slate-900">
      <div ref={containerRef} className="h-full min-h-[520px] w-full" />

      {/* Top-Right Glassmorphic 3D HUD Controls */}
      <div className="absolute right-3 top-3 z-20 flex flex-wrap items-center justify-end gap-2">
        {/* Map Style Switcher (Locked unless user selects) */}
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

        {/* Camera Perspective Switcher: Eye-Level 3D vs 2D Top-Down */}
        <div className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-slate-900/85 p-1 text-white shadow-lg backdrop-blur-md">
          <button
            type="button"
            onClick={() => handleCameraPreset('eye3d')}
            title="Low-angle Eye-Level 3D street perspective (pitch 72°, zoom 16)"
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              cameraMode === 'eye3d'
                ? 'bg-gradient-to-r from-indigo-500 to-cyan-500 text-white shadow-xs'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Eye-Level 3D</span>
          </button>
          <button
            type="button"
            onClick={() => handleCameraPreset('top2d')}
            title="Top-down 2D map view (pitch 0°)"
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              cameraMode === 'top2d'
                ? 'bg-slate-700 text-white shadow-xs'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            <span>2D Top-Down</span>
          </button>
        </div>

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

      {/* Set Location Active Banner */}
      {setLocationMode && (
        <div className="pointer-events-none absolute left-1/2 top-16 z-20 -translate-x-1/2 rounded-full border border-blue-400/40 bg-blue-600/95 px-3.5 py-1 text-xs font-semibold text-white shadow-xl backdrop-blur-md">
          Click anywhere on the 3D map to drop your blue pin
        </div>
      )}

      {/* Bottom-Left Glassmorphic Legend */}
      <div className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-3 rounded-xl border border-white/15 bg-slate-900/85 px-3 py-1.5 text-[11px] font-medium text-slate-200 shadow-lg backdrop-blur-md">
        <span className="flex items-center gap-1.5">
          <Compass className="h-3.5 w-3.5 text-indigo-400" />
          3D Buildings + Terrain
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
