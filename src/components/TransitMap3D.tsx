import { useEffect, useRef, useState } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import * as maplibregl from 'maplibre-gl';
import {
  Box,
  Bus,
  Compass,
  Eye,
  LocateFixed,
  Minus,
  MousePointerClick,
  Plus,
} from 'lucide-react';
import type {
  DataSource,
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
  source?: DataSource;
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
  positron: { label: 'Positron', style: 'https://tiles.openfreemap.org/styles/positron' },
  raster: { label: 'Raster', style: RASTER_STYLE },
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
  if (m === 'metro' || m === 'tube' || m === 'subway' || m === 'flight') return '#4f46e5';
  if (m === 'train' || m === 'dlr' || m === 'overground' || m === 'elizabeth-line' || m === 'rail') {
    return '#7c3aed';
  }
  if (m === 'auto') return '#f59e0b';
  if (m === 'cab' || m === 'car') return '#10b981';
  if (m === 'bike') return '#0d9488';
  return '#2563eb';
}

function toLngLat(pt: [number, number]): [number, number] {
  return [pt[1], pt[0]];
}

export function TransitMap3D({
  center,
  source = 'chennai',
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

    if (isVector && map.getSource('openmaptiles')) {
      const buildingColorExpr: maplibregl.ExpressionSpecification = [
        'interpolate',
        ['linear'],
        ['coalesce', ['get', 'render_height'], 12],
        0,
        '#dbeafe',
        25,
        '#93c5fd',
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

      if (map.getLayer('building-3d')) {
        try {
          map.setLayerZoomRange('building-3d', 12, 24);
          map.setPaintProperty('building-3d', 'fill-extrusion-color', buildingColorExpr);
          map.setPaintProperty('building-3d', 'fill-extrusion-opacity', enable3D ? 0.92 : 0.3);
        } catch {
          // ignore style diffs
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
          // ignore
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
        map.setTerrain(enable3D ? { source: TERRAIN_SOURCE_ID, exaggeration: 1.4 } : null);
      } catch {
        // ignore
      }

      try {
        map.setSky({
          'sky-color': '#7dd3fc',
          'sky-horizon-blend': 0.5,
          'horizon-color': '#e0f2fe',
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
          'line-color': ['get', 'glowColor'],
          'line-width': 14,
          'line-opacity': 0.35,
          'line-blur': 5,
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
          'line-width': 5,
          'line-opacity': 0.98,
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
        pitch: 68,
        zoom: Math.max(map.getZoom(), 15.5),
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

  useEffect(() => {
    const syncData = () => {
      const map = mapRef.current;
      if (!map) return;

      const sourceGeo = map.getSource(SOURCE_ROUTES_ID) as maplibregl.GeoJSONSource | undefined;
      if (!sourceGeo) return;

      const features: GeoJSON.Feature<GeoJSON.LineString>[] = [];
      const boundsPts: [number, number][] = [];

      // 1. Standard route polylines (glowing vibrant blue)
      for (const line of activePolylines) {
        if (line.length < 2) continue;
        features.push({
          type: 'Feature',
          properties: { color: '#2563eb', glowColor: '#38bdf8', dashed: false },
          geometry: { type: 'LineString', coordinates: line.map(toLngLat) },
        });
        for (const pt of line) boundsPts.push(toLngLat(pt));
      }

      // 2. Journey legs
      for (const leg of activeLegs) {
        if (leg.geometry.length < 2) continue;
        const isWalk = leg.mode.toLowerCase() === 'walking' || leg.mode.toLowerCase() === 'walk';
        const c = getModeColor(leg.mode);
        features.push({
          type: 'Feature',
          properties: { color: c, glowColor: '#38bdf8', dashed: isWalk },
          geometry: { type: 'LineString', coordinates: leg.geometry.map(toLngLat) },
        });
        for (const pt of leg.geometry) boundsPts.push(toLngLat(pt));
      }

      // 3. Trip / Dashboard mode geometry (glowing blue primary route)
      if (budgetMode && budgetMode.geometry.length >= 2) {
        const isAir = budgetMode.mode === 'flight';
        const c = budgetMode.mode === 'bus' ? '#2563eb' : getModeColor(budgetMode.mode);
        features.push({
          type: 'Feature',
          properties: { color: c, glowColor: '#38bdf8', dashed: isAir },
          geometry: { type: 'LineString', coordinates: budgetMode.geometry.map(toLngLat) },
        });
        for (const pt of budgetMode.geometry) boundsPts.push(toLngLat(pt));
      }

      sourceGeo.setData({ type: 'FeatureCollection', features });

      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];

      activeLegs.forEach((leg, idx) => {
        if (leg.fromCoord) {
          const isStart = idx === 0;
          const el = document.createElement('div');
          el.style.cssText = `width:15px;height:15px;border-radius:9999px;border:2.5px solid #fff;background:${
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

      if (budgetMode) {
        for (const wp of budgetMode.waypoints) {
          const bg =
            wp.role === 'origin' ? '#10b981' : wp.role === 'destination' ? '#ef4444' : '#4f46e5';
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

      for (const stop of stops) {
        const isSel = activeStopId === stop.id;
        const el = document.createElement('div');
        el.style.cssText = `width:${isSel ? 15 : 11}px;height:${
          isSel ? 15 : 11
        }px;border-radius:9999px;cursor:pointer;border:2px solid ${
          isSel ? '#0f172a' : '#ffffff'
        };background:${isSel ? '#f59e0b' : '#2563eb'};box-shadow:0 2px 6px rgba(37,99,235,0.35);`;

        const badge = stop.stopLetter ? `Stop ${escapeHtml(stop.stopLetter)}` : 'Bus Stop';
        const linesText = stop.lines?.length
          ? `<br/><span style="color:#475569;">Routes: ${escapeHtml(stop.lines.slice(0, 6).join(', '))}</span>`
          : '';

        const popup = new maplibregl.Popup({ offset: 12 }).setHTML(
          `<div style="font-size:12px;min-width:150px;">
            <div style="font-weight:700;color:#0f172a;">${escapeHtml(stop.name)}</div>
            <div style="color:#2563eb;font-size:11px;margin-top:2px;">${badge}${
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

      for (const vehicle of liveVehicles) {
        const etaLabel =
          vehicle.etaSeconds < 60 ? 'Due' : `${Math.round(vehicle.etaSeconds / 60)}m`;
        const el = document.createElement('div');
        el.className = 'ztransit-bus-pulse';
        el.style.cssText =
          'display:flex;align-items:center;gap:4px;background:#2563eb;color:#fff;border:2px solid #fff;border-radius:9999px;padding:2px 8px;font-size:11px;font-weight:700;box-shadow:0 3px 10px rgba(37,99,235,0.45);white-space:nowrap;cursor:pointer;';
        el.innerHTML = `<span>🚌</span><span>${escapeHtml(vehicle.lineName)}</span>`;

        const popup = new maplibregl.Popup({ offset: 14 }).setHTML(
          `<div style="font-size:12px;min-width:170px;">
            <div style="font-weight:700;color:#2563eb;">Route ${escapeHtml(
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

      const targetPitch = cameraModeRef.current === 'eye3d' ? 60 : 0;

      if (boundsPts.length > 1 && !userLocation) {
        const bounds = boundsPts.reduce(
          (b, coord) => b.extend(coord),
          new maplibregl.LngLatBounds(boundsPts[0], boundsPts[0])
        );
        map.fitBounds(bounds, {
          padding: 48,
          maxZoom: 15,
          pitch: targetPitch,
          duration: 750,
        });
      } else if (boundsPts.length === 1 && !userLocation) {
        map.flyTo({ center: boundsPts[0], zoom: 15, pitch: targetPitch, duration: 650 });
      }
    };

    dataSyncRef.current = syncData;
    syncData();
  }, [activePolylines, activeLegs, budgetMode, stops, liveVehicles, activeStopId, userLocation]);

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
      pitch: cameraModeRef.current === 'eye3d' ? 62 : 0,
      duration: 650,
    });

    userMarkerRef.current = marker;
  }, [userLocation, userAreaLabel, userAccuracyMeters]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusedPoint) return;
    map.flyTo({
      center: [focusedPoint[1], focusedPoint[0]],
      zoom: 15.5,
      pitch: cameraModeRef.current === 'eye3d' ? 64 : 0,
      duration: 650,
    });
  }, [focusedPoint]);

  const nearestLive = liveVehicles[0];
  const liveStatusText = nearestLive
    ? `${source === 'chennai' ? 'MTC Bus' : 'Route'} ${nearestLive.lineName} - ${
        nearestLive.etaSeconds < 60 ? 'Due' : `${Math.round(nearestLive.etaSeconds / 60)} min away`
      }`
    : source === 'chennai'
      ? 'MTC Bus 21G - 2 min away'
      : 'TfL Bus 24 - 2 min away';

  return (
    <div className="relative h-full min-h-[260px] w-full overflow-hidden rounded-3xl border border-white/80 bg-slate-200 shadow-[0_14px_38px_-12px_rgba(30,58,138,0.18)]">
      <div ref={containerRef} className="h-full min-h-[260px] w-full" />

      {/* Top-Left: 3D/2D View Toggle Pill + Style Selector */}
      <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-1.5">
        <div className="inline-flex items-center gap-1 rounded-full border border-white/80 bg-white/85 p-1 shadow-md backdrop-blur-xl">
          <button
            type="button"
            onClick={() => handleCameraPreset('eye3d')}
            className={`flex min-h-[36px] items-center gap-1 rounded-full px-3 text-xs font-extrabold transition ${
              cameraMode === 'eye3d'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>3D</span>
          </button>
          <button
            type="button"
            onClick={() => handleCameraPreset('top2d')}
            className={`flex min-h-[36px] items-center gap-1 rounded-full px-3 text-xs font-extrabold transition ${
              cameraMode === 'top2d'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            <span>2D</span>
          </button>
        </div>

        <div className="hidden items-center gap-1 rounded-full border border-white/80 bg-white/85 p-1 shadow-md backdrop-blur-xl sm:inline-flex">
          {(Object.keys(STYLES) as MapTheme[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleSelectTheme(key)}
              className={`min-h-[32px] rounded-full px-2.5 text-[11px] font-bold transition ${
                mapTheme === key
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {STYLES[key].label}
            </button>
          ))}
        </div>
      </div>

      {/* Top-Right: Compass, Zoom & Location Controls */}
      <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5">
        <div className="inline-flex items-center overflow-hidden rounded-full border border-white/80 bg-white/85 shadow-md backdrop-blur-xl">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn({ duration: 250 })}
            aria-label="Zoom in"
            className="flex min-h-[38px] min-w-[38px] items-center justify-center text-slate-700 hover:bg-blue-50"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut({ duration: 250 })}
            aria-label="Zoom out"
            className="flex min-h-[38px] min-w-[38px] items-center justify-center border-x border-slate-200/70 text-slate-700 hover:bg-blue-50"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.easeTo({ bearing: 0, duration: 400 })}
            aria-label="Reset compass north"
            title="Reset Compass North"
            className="flex min-h-[38px] min-w-[38px] items-center justify-center text-blue-600 hover:bg-blue-50"
          >
            <Compass className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setSetLocationMode((v) => !v)}
          title="Click map to place location pin"
          aria-label="Set location on map"
          className={`flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full border px-2.5 text-xs font-bold shadow-md backdrop-blur-xl transition ${
            setLocationMode
              ? 'border-blue-600 bg-blue-600 text-white'
              : 'border-white/80 bg-white/85 text-slate-700 hover:bg-white'
          }`}
        >
          <MousePointerClick className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onLocateMe}
          title="Locate Me (High-Accuracy GPS)"
          aria-label="Locate Me"
          className="flex min-h-[38px] items-center gap-1.5 rounded-full border border-blue-200 bg-white/90 px-3 text-xs font-bold text-blue-700 shadow-md backdrop-blur-xl transition hover:bg-blue-50"
        >
          <LocateFixed className="h-4 w-4 text-blue-600" />
          <span className="hidden xl:inline">Locate</span>
        </button>
      </div>

      {/* Set Location Active Hint */}
      {setLocationMode && (
        <div className="pointer-events-none absolute left-1/2 top-16 z-20 -translate-x-1/2 rounded-full bg-blue-600 px-3.5 py-1 text-xs font-bold text-white shadow-lg">
          Tap anywhere on the 3D map to drop your pin
        </div>
      )}

      {/* Live Floating Bus Status Tooltip */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-20 inline-flex items-center gap-2.5 rounded-2xl border border-white/85 bg-white/90 px-3.5 py-2 shadow-lg backdrop-blur-xl">
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
          <Bus className="h-3.5 w-3.5" />
        </span>
        <div>
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            <span>{liveStatusText}</span>
          </div>
          <div className="text-[10px] font-semibold text-slate-500">
            {nearestLive
              ? `Next: ${nearestLive.nextStopName}`
              : '3D Isometric Corridor • Live Telemetry'}
          </div>
        </div>
      </div>
    </div>
  );
}
