import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Layers, LocateFixed, MousePointerClick } from 'lucide-react';
import type { JourneyOption, LiveVehicle, TransitStop } from '../types/transit.ts';

type TileStyle = 'street' | 'light' | 'opentopo';

interface TransitMapProps {
  center: [number, number];
  stops: TransitStop[];
  routePolylines: [number, number][][];
  journey: JourneyOption | null;
  liveVehicles: LiveVehicle[];
  focusedPoint: [number, number] | null;
  focusedZoom?: number;
  userLocation: [number, number] | null;
  selectedStopId?: string | null;
  onSelectStop?: (stop: TransitStop) => void;
  onLocateMe: () => void;
  onUserLocationChange: (coords: [number, number]) => void;
}

const TILE_LAYERS: Record<
  TileStyle,
  { label: string; url: string; attribution: string; maxZoom: number }
> = {
  street: {
    label: 'Street Map',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  },
  light: {
    label: 'Clean Light',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
    maxZoom: 16,
  },
  opentopo: {
    label: 'OpenTopoMap',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: 'Map data: &copy; OpenStreetMap contributors, SRTM | Style: &copy; OpenTopoMap',
    maxZoom: 17,
  },
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getLegColor(mode: string): string {
  const m = mode.toLowerCase();
  if (m === 'walking' || m === 'walk') return '#64748b';
  if (m === 'tube' || m === 'metro' || m === 'subway') return '#2563eb';
  if (m === 'dlr' || m === 'overground' || m === 'elizabeth-line' || m === 'rail') return '#7c3aed';
  return '#dc2626';
}

export function TransitMap({
  center,
  stops,
  routePolylines,
  journey,
  liveVehicles,
  focusedPoint,
  focusedZoom = 15,
  userLocation,
  selectedStopId,
  onSelectStop,
  onLocateMe,
  onUserLocationChange,
}: TransitMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const overlayLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const onUserLocationChangeRef = useRef(onUserLocationChange);
  const [tileStyle, setTileStyle] = useState<TileStyle>('street');
  const [setLocationMode, setSetLocationMode] = useState(false);

  onUserLocationChangeRef.current = onUserLocationChange;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom: 12,
      zoomControl: true,
    });

    const cfg = TILE_LAYERS.street;
    const tileLayer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(map);

    const overlays = L.layerGroup().addTo(map);
    const userLayer = L.layerGroup().addTo(map);

    mapRef.current = map;
    tileLayerRef.current = tileLayer;
    overlayLayerRef.current = overlays;
    userLayerRef.current = userLayer;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      overlayLayerRef.current = null;
      userLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap tile layer when Street Map / Clean Light / OpenTopoMap changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const cfg = TILE_LAYERS[tileStyle];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(map);
    tileLayerRef.current.bringToBack();
  }, [tileStyle]);

  // Handle "Set Location" click-on-map mode
  useEffect(() => {
    const map = mapRef.current;
    const el = containerRef.current;
    if (!map || !el) return;

    el.style.cursor = setLocationMode ? 'crosshair' : '';

    if (!setLocationMode) return;

    const handleMapClick = (e: L.LeafletMouseEvent) => {
      onUserLocationChangeRef.current([e.latlng.lat, e.latlng.lng]);
    };

    map.on('click', handleMapClick);
    return () => {
      map.off('click', handleMapClick);
      el.style.cursor = '';
    };
  }, [setLocationMode]);

  // Render route polylines, stops, journey legs, and live vehicles
  useEffect(() => {
    const map = mapRef.current;
    const overlays = overlayLayerRef.current;
    if (!map || !overlays) return;

    overlays.clearLayers();
    const boundsPoints: [number, number][] = [];

    // 1. Route geometry polylines
    for (const line of routePolylines) {
      if (line.length < 2) continue;
      L.polyline(line, {
        color: '#dc2626',
        weight: 4.5,
        opacity: 0.85,
      }).addTo(overlays);
      for (const pt of line) boundsPoints.push(pt);
    }

    // 2. Journey legs
    if (journey) {
      journey.legs.forEach((leg, index) => {
        const isWalk = leg.mode.toLowerCase() === 'walking' || leg.mode.toLowerCase() === 'walk';
        const color = getLegColor(leg.mode);
        if (leg.geometry.length >= 2) {
          L.polyline(leg.geometry, {
            color,
            weight: isWalk ? 4 : 5.5,
            opacity: 0.9,
            dashArray: isWalk ? '6, 8' : undefined,
          })
            .bindPopup(
              `<div style="font-size:12px;">
                <strong>${escapeHtml(leg.mode.toUpperCase())}${leg.lineName ? ` · ${escapeHtml(leg.lineName)}` : ''}</strong><br/>
                ${escapeHtml(leg.instruction)}<br/>
                <span style="color:#64748b;">${leg.durationMinutes} min</span>
              </div>`
            )
            .addTo(overlays);
          for (const pt of leg.geometry) boundsPoints.push(pt);
        }

        if (leg.fromCoord) {
          const isStart = index === 0;
          L.circleMarker(leg.fromCoord, {
            radius: isStart ? 8 : 6,
            color: '#ffffff',
            weight: 2,
            fillColor: isStart ? '#059669' : color,
            fillOpacity: 1,
          })
            .bindPopup(
              `<div style="font-size:12px;"><strong>${isStart ? 'Origin' : 'Transfer'}:</strong> ${escapeHtml(leg.fromName)}</div>`
            )
            .addTo(overlays);
          boundsPoints.push(leg.fromCoord);
        }

        if (index === journey.legs.length - 1 && leg.toCoord) {
          L.circleMarker(leg.toCoord, {
            radius: 8,
            color: '#ffffff',
            weight: 2,
            fillColor: '#dc2626',
            fillOpacity: 1,
          })
            .bindPopup(
              `<div style="font-size:12px;"><strong>Destination:</strong> ${escapeHtml(leg.toName)}</div>`
            )
            .addTo(overlays);
          boundsPoints.push(leg.toCoord);
        }
      });
    }

    // 3. Stops
    for (const stop of stops) {
      const isSelected = selectedStopId === stop.id;
      const marker = L.circleMarker([stop.lat, stop.lon], {
        radius: isSelected ? 8 : 5.5,
        color: isSelected ? '#0f172a' : '#ffffff',
        weight: isSelected ? 2.5 : 1.8,
        fillColor: isSelected ? '#f59e0b' : '#0284c7',
        fillOpacity: 0.95,
      });

      const badge = stop.stopLetter ? `Stop ${escapeHtml(stop.stopLetter)}` : 'Bus Stop';
      const linesText = stop.lines?.length
        ? `<br/><span style="color:#475569;">Routes: ${escapeHtml(stop.lines.slice(0, 6).join(', '))}</span>`
        : '';
      marker.bindPopup(
        `<div style="font-size:12px;min-width:150px;">
          <div style="font-weight:700;color:#0f172a;">${escapeHtml(stop.name)}</div>
          <div style="color:#0284c7;font-size:11px;margin-top:2px;">${badge}${stop.sequence ? ` · #${stop.sequence}` : ''}</div>
          ${linesText}
        </div>`
      );

      if (onSelectStop) {
        marker.on('click', () => onSelectStop(stop));
      }

      marker.addTo(overlays);
      boundsPoints.push([stop.lat, stop.lon]);
    }

    // 4. Live Bus Vehicles
    for (const vehicle of liveVehicles) {
      const etaLabel = vehicle.etaSeconds < 60 ? 'Due' : `${Math.round(vehicle.etaSeconds / 60)}m`;
      const icon = L.divIcon({
        className: 'ztransit-vehicle-icon',
        html: `<div class="ztransit-bus-pulse" style="display:flex;align-items:center;gap:4px;background:#dc2626;color:#fff;border:2px solid #fff;border-radius:9999px;padding:2px 7px;font-size:11px;font-weight:700;box-shadow:0 2px 6px rgba(0,0,0,0.28);white-space:nowrap;">
          <span>🚌</span>
          <span>${escapeHtml(vehicle.lineName)}</span>
        </div>`,
        iconSize: [58, 24],
        iconAnchor: [29, 12],
      });

      L.marker([vehicle.lat, vehicle.lon], { icon })
        .bindPopup(
          `<div style="font-size:12px;min-width:170px;">
            <div style="font-weight:700;color:#dc2626;">Route ${escapeHtml(vehicle.lineName)} · ${escapeHtml(vehicle.vehicleId)}</div>
            <div style="margin-top:3px;"><strong>To:</strong> ${escapeHtml(vehicle.destination)}</div>
            <div><strong>Next Stop:</strong> ${escapeHtml(vehicle.nextStopName)}</div>
            <div style="color:#059669;font-weight:600;margin-top:2px;">ETA: ${etaLabel} (${vehicle.etaSeconds}s)</div>
          </div>`
        )
        .addTo(overlays);
      boundsPoints.push([vehicle.lat, vehicle.lon]);
    }

    if (boundsPoints.length > 1 && !userLocation) {
      const bounds = L.latLngBounds(boundsPoints);
      map.fitBounds(bounds, { padding: [42, 42], maxZoom: 15 });
    } else if (boundsPoints.length === 1 && !userLocation) {
      map.flyTo(boundsPoints[0], 15, { duration: 0.6 });
    }
  }, [stops, routePolylines, journey, liveVehicles, selectedStopId, onSelectStop, userLocation]);

  // Render draggable pulsing blue "You Are Here" marker when userLocation is active
  useEffect(() => {
    const map = mapRef.current;
    const userLayer = userLayerRef.current;
    if (!map || !userLayer) return;

    userLayer.clearLayers();
    if (!userLocation) return;

    const icon = L.divIcon({
      className: 'ztransit-user-location',
      html: `<div style="position:relative;display:flex;align-items:center;justify-content:center;cursor:grab;">
        <div class="ztransit-user-pulse" style="width:18px;height:18px;border-radius:9999px;background:#2563eb;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(37,99,235,0.5);"></div>
      </div>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });

    const marker = L.marker(userLocation, { icon, draggable: true })
      .bindPopup(
        `<div style="font-size:12px;">
          <strong style="color:#2563eb;">You Are Here</strong><br/>
          <span style="font-family:monospace;font-size:11px;color:#475569;">${userLocation[0].toFixed(4)}, ${userLocation[1].toFixed(4)}</span><br/>
          <span style="font-size:10px;color:#64748b;">Drag pin to fine-tune location</span>
        </div>`
      )
      .addTo(userLayer);

    marker.on('dragend', () => {
      const ll = marker.getLatLng();
      onUserLocationChangeRef.current([ll.lat, ll.lng]);
    });

    marker.openPopup();
    map.flyTo(userLocation, Math.max(map.getZoom(), 15), { duration: 0.6 });
  }, [userLocation]);

  // Smooth flyTo when user clicks a specific stop or vehicle card
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusedPoint) return;
    map.flyTo(focusedPoint, focusedZoom, { duration: 0.65 });
  }, [focusedPoint, focusedZoom]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-100">
      <div ref={containerRef} className="h-full w-full" />

      {/* Top-Right Tile Switcher, Set Location & Locate Me Controls */}
      <div className="absolute right-3 top-3 z-[400] flex flex-wrap items-center justify-end gap-2">
        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white/95 p-1 shadow-md backdrop-blur-xs">
          <Layers className="ml-1.5 h-3.5 w-3.5 text-slate-400" />
          {(Object.keys(TILE_LAYERS) as TileStyle[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTileStyle(key)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                tileStyle === key
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {TILE_LAYERS[key].label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setSetLocationMode((v) => !v)}
          title="Toggle Set Location mode: click anywhere on the map to drop your pin"
          className={`flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold shadow-md backdrop-blur-xs transition-colors ${
            setLocationMode
              ? 'border-blue-600 bg-blue-600 text-white'
              : 'border-slate-200 bg-white/95 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <MousePointerClick className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{setLocationMode ? 'Click Map...' : 'Set Location'}</span>
        </button>

        <button
          type="button"
          onClick={onLocateMe}
          title="Locate Me (Find nearest stops & zoom to level 15)"
          className="flex h-9 items-center gap-1.5 rounded-xl border border-blue-200 bg-white/95 px-2.5 text-xs font-semibold text-blue-700 shadow-md backdrop-blur-xs transition-colors hover:bg-blue-50"
        >
          <LocateFixed className="h-4 w-4 text-blue-600" />
          <span className="hidden sm:inline">Locate Me</span>
        </button>
      </div>

      {/* Set Location Active Hint */}
      {setLocationMode && (
        <div className="pointer-events-none absolute left-1/2 top-14 z-[400] -translate-x-1/2 rounded-full bg-blue-600 px-3.5 py-1 text-xs font-semibold text-white shadow-lg">
          Click anywhere on the map to move your blue pin
        </div>
      )}

      {/* Bottom-Left Map Legend */}
      <div className="absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 text-[11px] font-medium text-slate-700 shadow-md backdrop-blur-xs">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-600 ring-2 ring-white" />
          You Are Here (Draggable)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-600 ring-2 ring-white" />
          Bus Stop
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-1 w-4 rounded-full bg-red-600" />
          Bus / Route
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 border-t-2 border-dashed border-slate-500" />
          Walk Leg
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-flex h-4 items-center rounded-full bg-red-600 px-1.5 text-[9px] font-bold text-white">
            🚌
          </span>
          Live Bus
        </span>
      </div>
    </div>
  );
}
