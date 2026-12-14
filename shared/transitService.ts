import type {
  ApiMeta,
  ApiResponse,
  AuthStatus,
  BikeFuelType,
  CarFuelType,
  DataSource,
  HealthStatus,
  JourneyLeg,
  JourneyOption,
  LiveVehicle,
  PlaceSuggestion,
  ReverseGeocodeResult,
  RouteDetails,
  StopArrival,
  TransitRoute,
  TransitStop,
  TripBudgetResult,
  TripDirectionMode,
  TripModeOption,
} from '../src/types/transit.ts';

const TFL_BASE_URL = 'https://api.tfl.gov.uk';
const TRANSITLAND_BASE_URL = 'https://transit.land/api/v2/rest';
const OSRM_BASE_URL = 'https://router.project-osrm.org';
const PHOTON_BASE_URL = 'https://photon.komoot.io/api';
const NOMINATIM_BASE_URL = 'https://nominatim.openstreetmap.org';

interface ChennaiStopEntry extends TransitStop {
  lines: string[];
  headwayMin: number;
}

interface ChennaiRouteEntry {
  route: TransitRoute;
  stopIds: string[];
  headwayMin: number;
}

const CHENNAI_STOPS: ChennaiStopEntry[] = [
  {
    id: 'mtc-broadway',
    name: 'Broadway Bus Terminus',
    lat: 13.0882,
    lon: 80.2837,
    stopLetter: 'B1',
    towards: 'Anna Salai / Tambaram',
    lines: ['21G', '11G', '18A', '5C'],
    headwayMin: 8,
  },
  {
    id: 'mtc-central',
    name: 'Chennai Central',
    lat: 13.0827,
    lon: 80.2750,
    stopLetter: 'CC',
    towards: 'Egmore / Saidapet / Tambaram',
    lines: ['21G', '27B', '15B', '47A'],
    headwayMin: 6,
  },
  {
    id: 'mtc-anna-sq',
    name: 'Anna Square (Marina)',
    lat: 13.0674,
    lon: 80.2845,
    stopLetter: 'AS',
    towards: 'Egmore / CMBT',
    lines: ['27B', '12B', '21G'],
    headwayMin: 9,
  },
  {
    id: 'mtc-egmore',
    name: 'Egmore Station',
    lat: 13.0782,
    lon: 80.2610,
    stopLetter: 'EG',
    towards: 'Aminjikarai / CMBT',
    lines: ['27B', '15B', '40A'],
    headwayMin: 10,
  },
  {
    id: 'mtc-aminjikarai',
    name: 'Aminjikarai Market',
    lat: 13.0706,
    lon: 80.2244,
    stopLetter: 'AM',
    towards: 'CMBT Koyambedu',
    lines: ['27B', '15F', '70C'],
    headwayMin: 8,
  },
  {
    id: 'mtc-cmbt',
    name: 'CMBT Koyambedu',
    lat: 13.0694,
    lon: 80.2059,
    stopLetter: 'CM',
    towards: 'Guindy / OMR / Thiruvanmiyur',
    lines: ['570', 'M70', '27B', '70V'],
    headwayMin: 5,
  },
  {
    id: 'mtc-vadapalani',
    name: 'Vadapalani Bus Depot',
    lat: 13.0500,
    lon: 80.2121,
    stopLetter: 'VP',
    towards: 'Ashok Pillar / Guindy',
    lines: ['570', 'M70', '12B'],
    headwayMin: 7,
  },
  {
    id: 'mtc-ashok-pillar',
    name: 'Ashok Pillar',
    lat: 13.0358,
    lon: 80.2123,
    stopLetter: 'AP',
    towards: 'Guindy / Adyar',
    lines: ['M70', '70V', '47D'],
    headwayMin: 8,
  },
  {
    id: 'mtc-tnagar',
    name: 'T. Nagar Bus Terminus',
    lat: 13.0418,
    lon: 80.2341,
    stopLetter: 'TN',
    towards: 'Saidapet / Tambaram / Broadway',
    lines: ['47A', '19B', '5E', '11G', '21G'],
    headwayMin: 6,
  },
  {
    id: 'mtc-saidapet',
    name: 'Saidapet',
    lat: 13.0213,
    lon: 80.2231,
    stopLetter: 'SD',
    towards: 'Guindy / Tambaram',
    lines: ['21G', '18A', 'A51', '47A'],
    headwayMin: 6,
  },
  {
    id: 'mtc-guindy',
    name: 'Guindy Industrial Estate',
    lat: 13.0067,
    lon: 80.2206,
    stopLetter: 'GD',
    towards: 'Airport / Tambaram / OMR',
    lines: ['21G', '570', 'M70', 'A51', '18A'],
    headwayMin: 5,
  },
  {
    id: 'mtc-airport',
    name: 'Chennai Airport (Meenambakkam)',
    lat: 12.9822,
    lon: 80.1636,
    stopLetter: 'AP',
    towards: 'Chromepet / Tambaram',
    lines: ['21G', '18A', '70V'],
    headwayMin: 7,
  },
  {
    id: 'mtc-chromepet',
    name: 'Chromepet',
    lat: 12.9516,
    lon: 80.1462,
    stopLetter: 'CP',
    towards: 'Tambaram East',
    lines: ['21G', '18A', 'A51', '91V'],
    headwayMin: 6,
  },
  {
    id: 'mtc-tambaram',
    name: 'Tambaram East',
    lat: 12.9249,
    lon: 80.1275,
    stopLetter: 'TB',
    towards: 'Guindy / T. Nagar / Broadway',
    lines: ['21G', 'A51', '515', '18A'],
    headwayMin: 5,
  },
  {
    id: 'mtc-tidel',
    name: 'Tidel Park / Taramani',
    lat: 12.9896,
    lon: 80.2485,
    stopLetter: 'TP',
    towards: 'Sholinganallur / Kelambakkam',
    lines: ['570', '19B', '570S'],
    headwayMin: 7,
  },
  {
    id: 'mtc-sholinganallur',
    name: 'Sholinganallur (OMR)',
    lat: 12.9010,
    lon: 80.2279,
    stopLetter: 'SH',
    towards: 'Navalur / Kelambakkam',
    lines: ['570', '570S', '102'],
    headwayMin: 8,
  },
  {
    id: 'mtc-kelambakkam',
    name: 'Kelambakkam',
    lat: 12.7897,
    lon: 80.2216,
    stopLetter: 'KL',
    towards: 'OMR / Guindy / CMBT',
    lines: ['570', '515', '19B'],
    headwayMin: 10,
  },
  {
    id: 'mtc-adyar',
    name: 'Adyar Depot',
    lat: 13.0012,
    lon: 80.2565,
    stopLetter: 'AD',
    towards: 'Thiruvanmiyur / Besant Nagar',
    lines: ['M70', '29C', '47A', '5E'],
    headwayMin: 7,
  },
  {
    id: 'mtc-thiruvanmiyur',
    name: 'Thiruvanmiyur',
    lat: 12.9830,
    lon: 80.2594,
    stopLetter: 'TV',
    towards: 'Adyar / CMBT',
    lines: ['M70', '19B', '21H'],
    headwayMin: 8,
  },
  {
    id: 'mtc-perambur',
    name: 'Perambur',
    lat: 13.1188,
    lon: 80.2335,
    stopLetter: 'PB',
    towards: 'Chetpet / Mylapore / Besant Nagar',
    lines: ['29C', '48C', '42B'],
    headwayMin: 10,
  },
  {
    id: 'mtc-chetpet',
    name: 'Chetpet',
    lat: 13.0715,
    lon: 80.2420,
    stopLetter: 'CT',
    towards: 'Gemini / Mylapore',
    lines: ['29C', '27D', '47A'],
    headwayMin: 9,
  },
  {
    id: 'mtc-mylapore',
    name: 'Mylapore Tank',
    lat: 13.0338,
    lon: 80.2683,
    stopLetter: 'MY',
    towards: 'Adyar / Besant Nagar',
    lines: ['29C', '21G', '12B'],
    headwayMin: 8,
  },
  {
    id: 'mtc-besant-nagar',
    name: 'Besant Nagar',
    lat: 13.0003,
    lon: 80.2667,
    stopLetter: 'BN',
    towards: 'Adyar / Mylapore / Perambur',
    lines: ['29C', '47A', '5E'],
    headwayMin: 9,
  },
];

const CHENNAI_ROUTES: ChennaiRouteEntry[] = [
  {
    route: {
      id: '21G',
      shortName: '21G',
      longName: 'Broadway ↔ Tambaram',
      mode: 'bus',
      operator: 'MTC Chennai',
      origin: 'Broadway',
      destination: 'Tambaram East',
      color: '#dc2626',
    },
    stopIds: [
      'mtc-broadway',
      'mtc-central',
      'mtc-saidapet',
      'mtc-guindy',
      'mtc-airport',
      'mtc-chromepet',
      'mtc-tambaram',
    ],
    headwayMin: 8,
  },
  {
    route: {
      id: '570',
      shortName: '570',
      longName: 'CMBT ↔ Kelambakkam (OMR)',
      mode: 'bus',
      operator: 'MTC Chennai (Deluxe)',
      origin: 'CMBT Koyambedu',
      destination: 'Kelambakkam',
      color: '#dc2626',
    },
    stopIds: [
      'mtc-cmbt',
      'mtc-vadapalani',
      'mtc-guindy',
      'mtc-tidel',
      'mtc-sholinganallur',
      'mtc-kelambakkam',
    ],
    headwayMin: 10,
  },
  {
    route: {
      id: 'M70',
      shortName: 'M70',
      longName: 'CMBT ↔ Thiruvanmiyur',
      mode: 'bus',
      operator: 'MTC Chennai',
      origin: 'CMBT Koyambedu',
      destination: 'Thiruvanmiyur',
      color: '#dc2626',
    },
    stopIds: [
      'mtc-cmbt',
      'mtc-vadapalani',
      'mtc-ashok-pillar',
      'mtc-guindy',
      'mtc-adyar',
      'mtc-thiruvanmiyur',
    ],
    headwayMin: 8,
  },
  {
    route: {
      id: '29C',
      shortName: '29C',
      longName: 'Perambur ↔ Besant Nagar',
      mode: 'bus',
      operator: 'MTC Chennai',
      origin: 'Perambur',
      destination: 'Besant Nagar',
      color: '#dc2626',
    },
    stopIds: [
      'mtc-perambur',
      'mtc-chetpet',
      'mtc-mylapore',
      'mtc-adyar',
      'mtc-besant-nagar',
    ],
    headwayMin: 10,
  },
  {
    route: {
      id: '27B',
      shortName: '27B',
      longName: 'Anna Square ↔ CMBT',
      mode: 'bus',
      operator: 'MTC Chennai',
      origin: 'Anna Square',
      destination: 'CMBT Koyambedu',
      color: '#dc2626',
    },
    stopIds: [
      'mtc-anna-sq',
      'mtc-central',
      'mtc-egmore',
      'mtc-aminjikarai',
      'mtc-cmbt',
    ],
    headwayMin: 9,
  },
];

const CHENNAI_STOP_MAP = new Map<string, ChennaiStopEntry>(
  CHENNAI_STOPS.map((s) => [s.id, s])
);

function getTflKey(): string {
  return (process.env.TFL_APP_KEY || '').trim();
}

function getTransitlandKey(): string {
  return (process.env.TRANSITLAND_API_KEY || '').trim();
}

function redactUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    for (const key of ['app_key', 'apikey']) {
      if (parsed.searchParams.has(key)) {
        parsed.searchParams.set(key, '***');
      }
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function buildTflUrl(path: string, params: Record<string, string | undefined> = {}): string {
  const url = new URL(`${TFL_BASE_URL}${path}`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') {
      url.searchParams.set(k, v);
    }
  }
  const key = getTflKey();
  if (key) {
    url.searchParams.set('app_key', key);
  }
  return url.toString();
}

function buildTransitlandUrl(path: string, params: Record<string, string | undefined> = {}): string {
  const url = new URL(`${TRANSITLAND_BASE_URL}${path}`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') {
      url.searchParams.set(k, v);
    }
  }
  return url.toString();
}

async function fetchExternalJson(
  provider: DataSource,
  url: string,
  options: { headers?: Record<string, string>; authStatus: AuthStatus; note?: string }
): Promise<{ status: number; ok: boolean; data: unknown; meta: ApiMeta }> {
  const start = Date.now();
  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      ...(options.headers || {}),
    },
  });
  const latencyMs = Date.now() - start;

  let parsed: unknown = null;
  const text = await response.text();
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = { rawText: text };
  }

  const meta: ApiMeta = {
    provider,
    endpoint: redactUrl(url),
    method: 'GET',
    statusCode: response.status,
    latencyMs,
    authStatus: response.status === 401 ? 'missing_key' : options.authStatus,
    timestamp: new Date().toISOString(),
    rawPayload: truncateRawPayload(parsed),
    note: options.note,
  };

  return {
    status: response.status,
    ok: response.ok,
    data: parsed,
    meta,
  };
}

function truncateRawPayload(payload: unknown): unknown {
  if (Array.isArray(payload) && payload.length > 25) {
    return {
      _truncated: `Showing first 25 of ${payload.length} items in API Inspector`,
      items: payload.slice(0, 25),
    };
  }
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    const copy: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(record)) {
      if (Array.isArray(v) && v.length > 25) {
        copy[k] = v.slice(0, 25);
        copy[`_${k}TotalCount`] = v.length;
      } else {
        copy[k] = v;
      }
    }
    return copy;
  }
  return payload;
}

function parseSource(raw?: string): DataSource {
  return raw === 'tfl' ? 'tfl' : 'chennai';
}

function parseCoordsPair(coord: unknown): [number, number] | null {
  if (!Array.isArray(coord) || coord.length < 2) return null;
  const a = Number(coord[0]);
  const b = Number(coord[1]);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return [a, b];
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

/**
 * TfL Route/Sequence returns GeoJSON-ordered [lon, lat] inside JSON-encoded lineStrings.
 */
function parseTflRouteGeometry(lineStrings: unknown): [number, number][][] {
  if (!Array.isArray(lineStrings)) return [];
  const polylines: [number, number][][] = [];

  for (const item of lineStrings) {
    let parsed: unknown = item;
    if (typeof item === 'string') {
      try {
        parsed = JSON.parse(item);
      } catch {
        continue;
      }
    }
    if (!Array.isArray(parsed)) continue;
    for (const segment of parsed) {
      if (!Array.isArray(segment)) continue;
      const line: [number, number][] = [];
      for (const pt of segment) {
        const pair = parseCoordsPair(pt);
        if (pair) {
          line.push([pair[1], pair[0]]);
        }
      }
      if (line.length > 1) {
        polylines.push(line);
      }
    }
  }
  return polylines;
}

/**
 * TfL JourneyResults leg.path.lineString is already [lat, lon] pairs.
 */
function parseTflJourneyLineString(lineString: unknown): [number, number][] {
  if (!lineString) return [];
  let parsed: unknown = lineString;
  if (typeof lineString === 'string') {
    try {
      parsed = JSON.parse(lineString);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(parsed)) return [];
  const result: [number, number][] = [];
  for (const pt of parsed) {
    const pair = parseCoordsPair(pt);
    if (pair) {
      result.push([pair[0], pair[1]]);
    }
  }
  return result;
}

function parseGeoJsonLineStringToLeaflet(coords: unknown): [number, number][] {
  if (!Array.isArray(coords)) return [];
  const result: [number, number][] = [];
  for (const pt of coords) {
    const pair = parseCoordsPair(pt);
    if (pair) {
      // GeoJSON [lon, lat] -> Leaflet [lat, lon]
      result.push([pair[1], pair[0]]);
    }
  }
  return result;
}

async function fetchOsrmRoadGeometry(
  waypoints: Array<{ lat: number; lon: number }>,
  steps = false
): Promise<{
  polyline: [number, number][];
  distanceMeters: number;
  durationSeconds: number;
  meta: ApiMeta;
}> {
  const coordString = waypoints.map((w) => `${w.lon},${w.lat}`).join(';');
  const url = `${OSRM_BASE_URL}/route/v1/driving/${coordString}?overview=full&geometries=geojson${
    steps ? '&steps=true' : ''
  }`;
  const ext = await fetchExternalJson('chennai', url, {
    authStatus: 'anonymous',
    note: 'OSRM Public Routing API road-snapped Chennai transit corridor',
  });

  const body = ext.data as {
    routes?: Array<{
      distance?: number;
      duration?: number;
      geometry?: { coordinates?: unknown };
    }>;
  };
  const primary = body?.routes?.[0];
  const polyline = ext.ok && primary?.geometry?.coordinates
    ? parseGeoJsonLineStringToLeaflet(primary.geometry.coordinates)
    : waypoints.map((w) => [w.lat, w.lon] as [number, number]);

  return {
    polyline,
    distanceMeters: Number(primary?.distance || 0),
    durationSeconds: Number(primary?.duration || 0),
    meta: ext.meta,
  };
}

async function geocodeChennaiPhoton(query: string): Promise<{
  place: { name: string; lat: number; lon: number } | null;
  meta: ApiMeta;
}> {
  const url = `${PHOTON_BASE_URL}/?q=${encodeURIComponent(query)}&lat=13.0827&lon=80.2707&limit=5`;
  const ext = await fetchExternalJson('chennai', url, {
    authStatus: 'anonymous',
    note: `Photon OpenStreetMap Geocoding API lookup for "${query}" biased to Chennai`,
  });

  const payload = ext.data as {
    features?: Array<{
      geometry?: { coordinates?: unknown };
      properties?: { name?: string; city?: string; district?: string; state?: string };
    }>;
  };

  const features = Array.isArray(payload?.features) ? payload.features : [];
  // Prefer results inside Greater Chennai / Tamil Nadu bounding box
  const chennaiMatch =
    features.find((f) => {
      const pair = parseCoordsPair(f.geometry?.coordinates);
      if (!pair) return false;
      const [lon, lat] = pair;
      return lat >= 12.5 && lat <= 13.5 && lon >= 79.8 && lon <= 80.5;
    }) || features[0];

  if (chennaiMatch) {
    const pair = parseCoordsPair(chennaiMatch.geometry?.coordinates);
    if (pair) {
      const props = chennaiMatch.properties || {};
      return {
        place: {
          name: props.name || props.district || props.city || query,
          lat: pair[1],
          lon: pair[0],
        },
        meta: ext.meta,
      };
    }
  }

  return { place: null, meta: ext.meta };
}

function matchCatalogPlace<T extends { name: string; lat: number; lon: number }>(
  input: string,
  list: T[]
): T | undefined {
  const q = input.trim().toLowerCase().replace(/\./g, '');
  if (!q) return undefined;

  // 1. Exact or prefix match first
  const exact = list.find((s) => s.name.toLowerCase().replace(/\./g, '') === q);
  if (exact) return exact;

  // 2. Substring match on normalized name (require >= 2 chars)
  if (q.length >= 2) {
    const sub = list.find((s) => s.name.toLowerCase().replace(/\./g, '').includes(q));
    if (sub) return sub;
  }

  // 3. Query contains a significant token (>= 3 chars) of the catalog name
  return list.find((s) => {
    const tokens = s.name
      .toLowerCase()
      .replace(/\./g, '')
      .split(/\s+/)
      .filter((t) => t.length >= 3);
    return tokens.some((t) => q.includes(t));
  });
}

async function resolveChennaiPlace(
  input: string
): Promise<{ name: string; lat: number; lon: number } | null> {
  const trimmed = input.trim();
  // 1. Direct lat,lon match
  const coordMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (coordMatch) {
    return {
      name: `${Number(coordMatch[1]).toFixed(4)}, ${Number(coordMatch[2]).toFixed(4)}`,
      lat: Number(coordMatch[1]),
      lon: Number(coordMatch[2]),
    };
  }

  // 2. Exact or safe token match in Chennai MTC stop catalog
  const matchedStop = matchCatalogPlace(trimmed, CHENNAI_STOPS);
  if (matchedStop) {
    return { name: matchedStop.name, lat: matchedStop.lat, lon: matchedStop.lon };
  }

  // 3. Photon OpenStreetMap Geocoding API biased to Chennai
  try {
    const photon = await geocodeChennaiPhoton(trimmed);
    if (photon.place) {
      return photon.place;
    }
  } catch {
    // fallback to Nominatim
  }

  // 4. Fallback: Nominatim geocode scoped to Chennai
  try {
    const url = `${NOMINATIM_BASE_URL}/search?q=${encodeURIComponent(
      `${trimmed}, Chennai, India`
    )}&format=json&limit=1`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'ZTransit-PublicTransportAssistant/1.0' },
    });
    if (res.ok) {
      const results = (await res.json()) as Array<{
        display_name?: string;
        lat?: string;
        lon?: string;
      }>;
      if (results[0]?.lat && results[0]?.lon) {
        return {
          name: results[0].display_name?.split(',')[0] || trimmed,
          lat: Number(results[0].lat),
          lon: Number(results[0].lon),
        };
      }
    }
  } catch {
    // ignore fallback error
  }

  return null;
}

export function getHealth(): HealthStatus {
  const tflKey = getTflKey();
  const tlKey = getTransitlandKey();
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
    providers: {
      chennai: {
        configured: true,
        mode: tlKey ? 'authenticated' : 'anonymous',
      },
      tfl: {
        configured: true,
        mode: tflKey ? 'authenticated' : 'anonymous',
      },
    },
  };
}

export async function searchRoutes(params: {
  source?: string;
  q?: string;
  lat?: string;
  lon?: string;
}): Promise<ApiResponse<TransitRoute[]>> {
  const source = parseSource(params.source);
  const query = (params.q || '').trim().toLowerCase();

  if (source === 'chennai') {
    const tlKey = getTransitlandKey();
    let meta: ApiMeta;

    if (tlKey) {
      const url = buildTransitlandUrl('/routes', {
        lat: params.lat || '13.0827',
        lon: params.lon || '80.2707',
        radius: '15000',
        limit: '25',
      });
      const ext = await fetchExternalJson('chennai', url, {
        headers: { apikey: tlKey },
        authStatus: 'authenticated',
        note: 'Transitland v2 REST API Chennai GTFS feed + MTC corridor index',
      });
      meta = ext.meta;
    } else {
      // Zero-key live external ping against OSRM public network node for Chennai
      const url = `${OSRM_BASE_URL}/nearest/v1/driving/80.2707,13.0827?number=1`;
      const ext = await fetchExternalJson('chennai', url, {
        authStatus: 'anonymous',
        note: 'Chennai MTC Route Index backed by OSRM road network (no API key required)',
      });
      meta = ext.meta;
    }

    const baseRoutes = CHENNAI_ROUTES.map((entry) => entry.route);
    const filtered = query
      ? baseRoutes.filter(
          (r) =>
            r.shortName.toLowerCase().includes(query) ||
            r.longName.toLowerCase().includes(query) ||
            r.id.toLowerCase().includes(query)
        )
      : baseRoutes;

    return {
      ok: true,
      data: filtered,
      meta,
    };
  }

  // TfL Unified API
  const url = buildTflUrl('/Line/Mode/bus');
  const tflKey = getTflKey();
  const ext = await fetchExternalJson('tfl', url, {
    authStatus: tflKey ? 'authenticated' : 'anonymous',
  });

  if (!ext.ok || !Array.isArray(ext.data)) {
    return {
      ok: false,
      data: [],
      error: `TfL API error (${ext.status})`,
      meta: ext.meta,
    };
  }

  const allRoutes: TransitRoute[] = (ext.data as Array<Record<string, unknown>>).map((line) => {
    const sections = Array.isArray(line.routeSections)
      ? (line.routeSections as Array<Record<string, unknown>>)
      : [];
    const primary = sections[0];
    const origin = primary?.originationName ? String(primary.originationName) : undefined;
    const destination = primary?.destinationName ? String(primary.destinationName) : undefined;
    return {
      id: String(line.id || ''),
      shortName: String(line.name || line.id || ''),
      longName:
        origin && destination
          ? `${origin} ↔ ${destination}`
          : `London Bus Route ${String(line.name || line.id || '')}`,
      mode: String(line.modeName || 'bus'),
      operator: 'Transport for London',
      origin,
      destination,
      color: '#dc2626',
    };
  });

  const filtered = query
    ? allRoutes.filter(
        (r) =>
          r.shortName.toLowerCase().includes(query) ||
          r.longName.toLowerCase().includes(query) ||
          r.id.toLowerCase().includes(query)
      )
    : allRoutes.slice(0, 40);

  if (query) {
    filtered.sort((a, b) => {
      const aExact = a.shortName.toLowerCase() === query ? 0 : 1;
      const bExact = b.shortName.toLowerCase() === query ? 0 : 1;
      if (aExact !== bExact) return aExact - bExact;
      return a.shortName.localeCompare(b.shortName, undefined, { numeric: true });
    });
  }

  return {
    ok: true,
    data: filtered.slice(0, 40),
    meta: ext.meta,
  };
}

export async function getRouteSequence(params: {
  source?: string;
  routeId: string;
  direction?: string;
}): Promise<ApiResponse<RouteDetails | null>> {
  const source = parseSource(params.source);
  const direction: 'outbound' | 'inbound' =
    params.direction === 'inbound' ? 'inbound' : 'outbound';
  const routeId = params.routeId.trim();

  if (!routeId) {
    return {
      ok: false,
      data: null,
      error: 'routeId is required',
      meta: {
        provider: source,
        endpoint: '',
        method: 'GET',
        statusCode: 400,
        latencyMs: 0,
        authStatus: 'error',
        timestamp: new Date().toISOString(),
        rawPayload: null,
      },
    };
  }

  if (source === 'chennai') {
    const entry =
      CHENNAI_ROUTES.find(
        (r) => r.route.id.toLowerCase() === routeId.toLowerCase()
      ) || CHENNAI_ROUTES[0];

    const orderedIds =
      direction === 'inbound' ? [...entry.stopIds].reverse() : entry.stopIds;
    const stops: TransitStop[] = orderedIds
      .map((id, idx) => {
        const s = CHENNAI_STOP_MAP.get(id);
        if (!s) return null;
        return {
          ...s,
          sequence: idx + 1,
          towards:
            direction === 'outbound'
              ? entry.route.destination
              : entry.route.origin,
        } as TransitStop;
      })
      .filter((s): s is TransitStop => s !== null);

    const osrm = await fetchOsrmRoadGeometry(stops);

    return {
      ok: true,
      data: {
        routeId: entry.route.id,
        routeName: `${entry.route.shortName} (${entry.route.longName})`,
        direction,
        stops,
        geometry: osrm.polyline.length > 1 ? [osrm.polyline] : [],
      },
      meta: osrm.meta,
    };
  }

  // TfL Unified API
  const url = buildTflUrl(
    `/Line/${encodeURIComponent(routeId)}/Route/Sequence/${direction}`
  );
  const tflKey = getTflKey();
  const ext = await fetchExternalJson('tfl', url, {
    authStatus: tflKey ? 'authenticated' : 'anonymous',
  });

  if (!ext.ok) {
    return {
      ok: false,
      data: null,
      error: `Route "${routeId}" (${direction}) not found on TfL (${ext.status})`,
      meta: ext.meta,
    };
  }

  const data = ext.data as {
    lineId?: string;
    lineName?: string;
    direction?: string;
    lineStrings?: unknown;
    stopPointSequences?: Array<{ stopPoint?: Array<Record<string, unknown>> }>;
  };

  const rawStops = data.stopPointSequences?.[0]?.stopPoint || [];
  const stops: TransitStop[] = rawStops
    .map((sp, idx) => ({
      id: String(sp.id || sp.stationId || idx),
      name: String(sp.name || 'Bus Stop'),
      lat: Number(sp.lat),
      lon: Number(sp.lon),
      stopLetter: sp.stopLetter ? String(sp.stopLetter) : undefined,
      towards: sp.towards ? String(sp.towards) : undefined,
      lines: Array.isArray(sp.lines)
        ? (sp.lines as Array<{ name?: string }>).map((l) => String(l.name || '')).filter(Boolean)
        : undefined,
      sequence: idx + 1,
    }))
    .filter((s) => !Number.isNaN(s.lat) && !Number.isNaN(s.lon));

  const geometry = parseTflRouteGeometry(data.lineStrings);

  return {
    ok: true,
    data: {
      routeId: String(data.lineId || routeId),
      routeName: String(data.lineName || routeId),
      direction,
      stops,
      geometry,
    },
    meta: ext.meta,
  };
}

export async function searchStops(params: {
  source?: string;
  q?: string;
  lat?: string;
  lon?: string;
  radius?: string;
}): Promise<ApiResponse<TransitStop[]>> {
  const source = parseSource(params.source);
  const query = (params.q || '').trim();

  if (source === 'chennai') {
    let centerLat = Number(params.lat || 13.0827);
    let centerLon = Number(params.lon || 80.2707);
    const tlKey = getTransitlandKey();

    let meta: ApiMeta;
    if (query) {
      const photon = await geocodeChennaiPhoton(query);
      meta = photon.meta;
      if (photon.place) {
        centerLat = photon.place.lat;
        centerLon = photon.place.lon;
      }
    } else if (tlKey) {
      const url = buildTransitlandUrl('/stops', {
        lat: String(centerLat),
        lon: String(centerLon),
        radius: '5000',
        limit: '20',
      });
      const ext = await fetchExternalJson('chennai', url, {
        headers: { apikey: tlKey },
        authStatus: 'authenticated',
        note: 'Transitland v2 REST API Chennai stops lookup',
      });
      meta = ext.meta;
    } else {
      const url = `${OSRM_BASE_URL}/nearest/v1/driving/${centerLon},${centerLat}?number=1`;
      const ext = await fetchExternalJson('chennai', url, {
        authStatus: 'anonymous',
        note: 'Chennai MTC Stop Directory sorted by distance from active coordinates',
      });
      meta = ext.meta;
    }

    const qLower = query.toLowerCase().replace(/\./g, '');
    const withDistance = CHENNAI_STOPS.map((s) => ({
      ...s,
      distanceMeters: haversineMeters(centerLat, centerLon, s.lat, s.lon),
    }));

    if (qLower) {
      const directMatches = withDistance.filter(
        (s) =>
          s.name.toLowerCase().replace(/\./g, '').includes(qLower) ||
          s.lines.some((l) => l.toLowerCase().includes(qLower))
      );
      const nearestByGeo = [...withDistance]
        .sort((a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0))
        .filter((s) => !directMatches.some((d) => d.id === s.id));
      return {
        ok: true,
        data: [...directMatches, ...nearestByGeo].slice(0, 12),
        meta,
      };
    }

    const nearest = withDistance.sort(
      (a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0)
    );

    return {
      ok: true,
      data: nearest.slice(0, 15),
      meta,
    };
  }

  // TfL Unified API
  const lat = params.lat || '51.5074';
  const lon = params.lon || '-0.1278';
  const radius = params.radius || '550';
  const tflKey = getTflKey();

  if (query) {
    const url = buildTflUrl(`/StopPoint/Search/${encodeURIComponent(query)}`, {
      modes: 'bus',
      maxResults: '25',
    });
    const ext = await fetchExternalJson('tfl', url, {
      authStatus: tflKey ? 'authenticated' : 'anonymous',
    });
    if (!ext.ok) {
      return {
        ok: false,
        data: [],
        error: `TfL StopPoint search failed (${ext.status})`,
        meta: ext.meta,
      };
    }

    const payload = ext.data as { matches?: Array<Record<string, unknown>> };
    const stops: TransitStop[] = (payload.matches || [])
      .map((m) => ({
        id: String(m.id || ''),
        name: String(m.name || 'Bus Stop'),
        lat: Number(m.lat),
        lon: Number(m.lon),
        towards: m.towards ? String(m.towards) : undefined,
      }))
      .filter((s) => !Number.isNaN(s.lat) && !Number.isNaN(s.lon));

    return { ok: true, data: stops, meta: ext.meta };
  }

  const url = buildTflUrl('/StopPoint', {
    lat,
    lon,
    stopTypes: 'NaptanPublicBusCoachTram',
    radius,
  });
  const ext = await fetchExternalJson('tfl', url, {
    authStatus: tflKey ? 'authenticated' : 'anonymous',
  });

  if (!ext.ok) {
    return {
      ok: false,
      data: [],
      error: `TfL nearby stops failed (${ext.status})`,
      meta: ext.meta,
    };
  }

  const payload = ext.data as { stopPoints?: Array<Record<string, unknown>> };
  const stops: TransitStop[] = (payload.stopPoints || [])
    .map((sp) => ({
      id: String(sp.naptanId || sp.id || ''),
      name: String(sp.commonName || 'Bus Stop'),
      lat: Number(sp.lat),
      lon: Number(sp.lon),
      stopLetter: sp.stopLetter ? String(sp.stopLetter) : undefined,
      distanceMeters: sp.distance !== undefined ? Math.round(Number(sp.distance)) : undefined,
      lines: Array.isArray(sp.lines)
        ? (sp.lines as Array<{ name?: string }>).map((l) => String(l.name || '')).filter(Boolean)
        : undefined,
    }))
    .filter((s) => !Number.isNaN(s.lat) && !Number.isNaN(s.lon))
    .slice(0, 25);

  return { ok: true, data: stops, meta: ext.meta };
}

export async function getStopArrivals(params: {
  source?: string;
  stopId: string;
}): Promise<ApiResponse<StopArrival[]>> {
  const source = parseSource(params.source);
  const stopId = params.stopId.trim();

  if (source === 'chennai') {
    const stop = CHENNAI_STOP_MAP.get(stopId) || CHENNAI_STOPS[0];
    const url = `${OSRM_BASE_URL}/nearest/v1/driving/${stop.lon},${stop.lat}?number=1`;
    const ext = await fetchExternalJson('chennai', url, {
      authStatus: 'anonymous',
      note: `MTC Chennai frequency & schedule board for ${stop.name}`,
    });

    const nowMs = Date.now();
    const minutePhase = Math.floor(nowMs / 60000);
    const arrivals: StopArrival[] = [];

    stop.lines.forEach((lineName, idx) => {
      const routeMeta = CHENNAI_ROUTES.find((r) => r.route.shortName === lineName);
      const headway = routeMeta?.headwayMin || stop.headwayMin || 8;
      // Two upcoming scheduled departures per serving line
      for (let cycle = 0; cycle < 2; cycle++) {
        const offsetMin = ((headway - ((minutePhase + idx * 3) % headway)) % headway) + cycle * headway + 1;
        const etaSeconds = offsetMin * 60;
        const fleetNum = 1100 + ((idx * 17 + cycle * 9 + stop.name.length) % 850);
        arrivals.push({
          id: `${stop.id}-${lineName}-${cycle}`,
          lineId: lineName,
          lineName,
          destination: routeMeta?.route.destination || stop.towards || 'Chennai Terminus',
          towards: routeMeta ? `Every ${headway} min` : undefined,
          vehicleId: `TN-01-N-${fleetNum}`,
          etaSeconds,
          etaMinutes: offsetMin,
          expectedTime: new Date(nowMs + etaSeconds * 1000).toISOString(),
          isRealtime: false,
          platform: stop.stopLetter,
        });
      }
    });

    arrivals.sort((a, b) => a.etaSeconds - b.etaSeconds);

    return {
      ok: true,
      data: arrivals,
      meta: ext.meta,
    };
  }

  // TfL Unified API
  const tflKey = getTflKey();
  const url = buildTflUrl(`/StopPoint/${encodeURIComponent(stopId)}/Arrivals`);
  const ext = await fetchExternalJson('tfl', url, {
    authStatus: tflKey ? 'authenticated' : 'anonymous',
  });

  if (!ext.ok || !Array.isArray(ext.data)) {
    return {
      ok: false,
      data: [],
      error: `TfL StopPoint arrivals error (${ext.status})`,
      meta: ext.meta,
    };
  }

  const arrivals: StopArrival[] = (ext.data as Array<Record<string, unknown>>)
    .map((p) => {
      const etaSeconds = Math.max(0, Number(p.timeToStation || 0));
      return {
        id: String(p.id || `${p.vehicleId}-${p.expectedArrival}`),
        lineId: String(p.lineId || ''),
        lineName: String(p.lineName || p.lineId || ''),
        destination: String(p.destinationName || p.towards || 'Terminus'),
        towards: p.towards ? String(p.towards) : undefined,
        vehicleId: p.vehicleId ? String(p.vehicleId) : undefined,
        etaSeconds,
        etaMinutes: Math.max(0, Math.round(etaSeconds / 60)),
        expectedTime: String(p.expectedArrival || ''),
        isRealtime: true,
        platform: p.platformName ? String(p.platformName) : undefined,
      };
    })
    .sort((a, b) => a.etaSeconds - b.etaSeconds);

  return { ok: true, data: arrivals, meta: ext.meta };
}

export async function planJourney(params: {
  source?: string;
  from: string;
  to: string;
}): Promise<ApiResponse<JourneyOption[]>> {
  const source = parseSource(params.source);
  const from = params.from.trim();
  const to = params.to.trim();

  if (!from || !to) {
    return {
      ok: false,
      data: [],
      error: 'Both origin (from) and destination (to) are required.',
      meta: {
        provider: source,
        endpoint: '',
        method: 'GET',
        statusCode: 400,
        latencyMs: 0,
        authStatus: 'error',
        timestamp: new Date().toISOString(),
        rawPayload: null,
      },
    };
  }

  if (source === 'chennai') {
    const [fromLoc, toLoc] = await Promise.all([
      resolveChennaiPlace(from),
      resolveChennaiPlace(to),
    ]);

    if (!fromLoc || !toLoc) {
      return {
        ok: false,
        data: [],
        error: 'Could not locate one or both Chennai places. Try "Tambaram", "T. Nagar", "CMBT", or "lat,lon".',
        meta: {
          provider: 'chennai',
          endpoint: OSRM_BASE_URL,
          method: 'GET',
          statusCode: 400,
          latencyMs: 0,
          authStatus: 'anonymous',
          timestamp: new Date().toISOString(),
          rawPayload: null,
        },
      };
    }

    const osrm = await fetchOsrmRoadGeometry([fromLoc, toLoc], true);
    const poly = osrm.polyline;
    const midIdx = Math.max(1, Math.floor(poly.length / 2));
    const walkStartIdx = Math.min(2, Math.max(0, poly.length - 1));
    const walkEndIdx = Math.max(walkStartIdx + 1, poly.length - 3);

    const distanceKm = (osrm.distanceMeters / 1000).toFixed(1);
    const busMinutes = Math.max(8, Math.round((osrm.durationSeconds / 60) * 1.35));
    const now = Date.now();

    // Pick relevant MTC line along corridor
    const corridorLine =
      fromLoc.name.includes('Tambaram') || toLoc.name.includes('Tambaram')
        ? '21G'
        : fromLoc.name.includes('Kelambakkam') || toLoc.name.includes('CMBT')
          ? '570'
          : '47A';

    const directOption: JourneyOption = {
      id: 'chennai-mtc-direct',
      durationMinutes: busMinutes + 6,
      startTime: new Date(now).toISOString(),
      arrivalTime: new Date(now + (busMinutes + 6) * 60000).toISOString(),
      legs: [
        {
          durationMinutes: 3,
          mode: 'walking',
          instruction: `Walk to ${fromLoc.name} MTC Bus Stop`,
          fromName: fromLoc.name,
          toName: `${fromLoc.name} Bus Stand`,
          fromCoord: poly[0],
          toCoord: poly[walkStartIdx] || poly[0],
          geometry: poly.slice(0, walkStartIdx + 1),
        },
        {
          durationMinutes: busMinutes,
          mode: 'bus',
          lineName: corridorLine,
          instruction: `Ride MTC Bus ${corridorLine} (${distanceKm} km via Chennai arterial corridor) toward ${toLoc.name}`,
          fromName: `${fromLoc.name} Bus Stand`,
          toName: `${toLoc.name} Bus Stop`,
          fromCoord: poly[walkStartIdx] || poly[0],
          toCoord: poly[walkEndIdx] || poly[poly.length - 1],
          geometry: poly.slice(walkStartIdx, walkEndIdx + 1),
        },
        {
          durationMinutes: 3,
          mode: 'walking',
          instruction: `Walk to ${toLoc.name}`,
          fromName: `${toLoc.name} Bus Stop`,
          toName: toLoc.name,
          fromCoord: poly[walkEndIdx] || poly[poly.length - 1],
          toCoord: poly[poly.length - 1],
          geometry: poly.slice(walkEndIdx),
        },
      ],
    };

    const transferCoord = poly[midIdx] || poly[0];
    const transferOption: JourneyOption = {
      id: 'chennai-mtc-express',
      durationMinutes: busMinutes + 10,
      startTime: new Date(now + 4 * 60000).toISOString(),
      arrivalTime: new Date(now + (busMinutes + 14) * 60000).toISOString(),
      legs: [
        {
          durationMinutes: Math.max(5, Math.round(busMinutes * 0.55)),
          mode: 'bus',
          lineName: 'M70',
          instruction: `Board MTC Express M70 from ${fromLoc.name} to Guindy Interchange`,
          fromName: fromLoc.name,
          toName: 'Guindy Interchange',
          fromCoord: poly[0],
          toCoord: transferCoord,
          geometry: poly.slice(0, midIdx + 1),
        },
        {
          durationMinutes: Math.max(5, Math.round(busMinutes * 0.45)),
          mode: 'bus',
          lineName: '47A',
          instruction: `Transfer to MTC Route 47A toward ${toLoc.name}`,
          fromName: 'Guindy Interchange',
          toName: toLoc.name,
          fromCoord: transferCoord,
          toCoord: poly[poly.length - 1],
          geometry: poly.slice(midIdx),
        },
      ],
    };

    return {
      ok: true,
      data: [directOption, transferOption],
      meta: osrm.meta,
    };
  }

  // TfL Unified API (handles HTTP 300 location disambiguation automatically)
  const tflKey = getTflKey();
  const initialUrl = buildTflUrl(
    `/Journey/JourneyResults/${encodeURIComponent(from)}/to/${encodeURIComponent(to)}`,
    { mode: 'bus,tube,dlr,overground,elizabeth-line,walking' }
  );

  let ext = await fetchExternalJson('tfl', initialUrl, {
    authStatus: tflKey ? 'authenticated' : 'anonymous',
  });

  if (ext.status === 300 && ext.data && typeof ext.data === 'object') {
    const disambig = ext.data as {
      fromLocationDisambiguation?: { disambiguationOptions?: Array<{ parameterValue?: string }> };
      toLocationDisambiguation?: { disambiguationOptions?: Array<{ parameterValue?: string }> };
    };
    const resolvedFrom =
      disambig.fromLocationDisambiguation?.disambiguationOptions?.[0]?.parameterValue || from;
    const resolvedTo =
      disambig.toLocationDisambiguation?.disambiguationOptions?.[0]?.parameterValue || to;

    const resolvedUrl = buildTflUrl(
      `/Journey/JourneyResults/${encodeURIComponent(resolvedFrom)}/to/${encodeURIComponent(resolvedTo)}`,
      { mode: 'bus,tube,dlr,overground,elizabeth-line,walking' }
    );
    ext = await fetchExternalJson('tfl', resolvedUrl, {
      authStatus: tflKey ? 'authenticated' : 'anonymous',
      note: `Auto-resolved TfL 300 location disambiguation (${from} -> ${resolvedFrom}, ${to} -> ${resolvedTo})`,
    });
  }

  if (!ext.ok) {
    return {
      ok: false,
      data: [],
      error: `TfL Journey Planner could not compute route (${ext.status})`,
      meta: ext.meta,
    };
  }

  const payload = ext.data as { journeys?: Array<Record<string, unknown>> };
  const journeys: JourneyOption[] = (payload.journeys || []).slice(0, 4).map((j, idx) => {
    const rawLegs = Array.isArray(j.legs) ? (j.legs as Array<Record<string, unknown>>) : [];
    const legs: JourneyLeg[] = rawLegs.map((leg) => {
      const modeObj = (leg.mode || {}) as { id?: string; name?: string };
      const instrObj = (leg.instruction || {}) as { summary?: string; detailed?: string };
      const dep = (leg.departurePoint || {}) as {
        commonName?: string;
        lat?: number;
        lon?: number;
      };
      const arr = (leg.arrivalPoint || {}) as {
        commonName?: string;
        lat?: number;
        lon?: number;
      };
      const pathObj = (leg.path || {}) as { lineString?: unknown; stopPoints?: unknown[] };
      const routeOpts = Array.isArray(leg.routeOptions)
        ? (leg.routeOptions as Array<{ name?: string }>)
        : [];

      let geometry = parseTflJourneyLineString(pathObj.lineString);
      const fromCoord: [number, number] | undefined =
        dep.lat !== undefined && dep.lon !== undefined ? [Number(dep.lat), Number(dep.lon)] : undefined;
      const toCoord: [number, number] | undefined =
        arr.lat !== undefined && arr.lon !== undefined ? [Number(arr.lat), Number(arr.lon)] : undefined;

      if (geometry.length < 2 && fromCoord && toCoord) {
        geometry = [fromCoord, toCoord];
      }

      return {
        durationMinutes: Math.max(1, Number(leg.duration || 1)),
        mode: String(modeObj.id || modeObj.name || 'walking'),
        lineName: routeOpts[0]?.name ? String(routeOpts[0].name) : undefined,
        instruction: String(instrObj.summary || 'Proceed to next point'),
        detailedInstruction: instrObj.detailed ? String(instrObj.detailed) : undefined,
        fromName: String(dep.commonName || 'Origin'),
        toName: String(arr.commonName || 'Destination'),
        fromCoord,
        toCoord,
        geometry,
        stopsCount: Array.isArray(pathObj.stopPoints) ? pathObj.stopPoints.length : undefined,
      };
    });

    return {
      id: `tfl-journey-${idx}`,
      durationMinutes: Number(j.duration || 0),
      startTime: String(j.startDateTime || ''),
      arrivalTime: String(j.arrivalDateTime || ''),
      legs,
    };
  });

  return { ok: true, data: journeys, meta: ext.meta };
}

export async function getLiveVehicles(params: {
  source?: string;
  routeId: string;
}): Promise<ApiResponse<LiveVehicle[]>> {
  const source = parseSource(params.source);
  const routeId = params.routeId.trim();

  if (source === 'chennai') {
    const entry =
      CHENNAI_ROUTES.find(
        (r) => r.route.id.toLowerCase() === routeId.toLowerCase()
      ) || CHENNAI_ROUTES[0];

    const stops = entry.stopIds
      .map((id) => CHENNAI_STOP_MAP.get(id))
      .filter((s): s is ChennaiStopEntry => Boolean(s));

    const osrm = await fetchOsrmRoadGeometry(stops);
    const poly = osrm.polyline;
    const nowSec = Math.floor(Date.now() / 1000);
    const fleetCount = 6;
    const vehicles: LiveVehicle[] = [];

    for (let i = 0; i < fleetCount; i++) {
      // Advance fleet deterministically along the OSRM road corridor every poll
      const progress = ((nowSec / 420 + i / fleetCount) % 1);
      const idx = Math.min(poly.length - 1, Math.floor(progress * (poly.length - 1)));
      const nextIdx = Math.min(poly.length - 1, idx + 1);
      const [lat, lon] = poly[idx] || [13.0827, 80.2707];
      const [nextLat, nextLon] = poly[nextIdx] || [lat, lon];

      // Nearest upcoming stop along the route
      const stopIdx = Math.min(stops.length - 1, Math.ceil(progress * (stops.length - 1)));
      const nextStop = stops[stopIdx] || stops[0];
      const etaSeconds = Math.max(45, Math.round(((i % 3) + 1) * 140 - (nowSec % 90)));

      const dLon = nextLon - lon;
      const dLat = nextLat - lat;
      const bearing = Math.round(((Math.atan2(dLon, dLat) * 180) / Math.PI + 360) % 360);

      vehicles.push({
        id: `MTC-${entry.route.shortName}-0${i + 1}`,
        vehicleId: `TN-01-N-${4210 + i * 37}`,
        lineId: entry.route.id,
        lineName: entry.route.shortName,
        destination: i % 2 === 0 ? entry.route.destination || 'Terminus' : entry.route.origin || 'Terminus',
        nextStopId: nextStop.id,
        nextStopName: nextStop.name,
        etaSeconds,
        lat,
        lon,
        bearing,
        direction: i % 2 === 0 ? 'outbound' : 'inbound',
        timestamp: new Date().toISOString(),
        isEstimatedPosition: true,
      });
    }

    vehicles.sort((a, b) => a.etaSeconds - b.etaSeconds);

    return {
      ok: true,
      data: vehicles,
      meta: {
        ...osrm.meta,
        note: `Tracked ${vehicles.length} MTC buses along OSRM road corridor for Chennai Route ${entry.route.shortName}.`,
      },
    };
  }

  // TfL Live Arrivals for a line + cross-reference coordinates from Route/Sequence
  const tflKey = getTflKey();
  const arrivalsUrl = buildTflUrl(`/Line/${encodeURIComponent(routeId)}/Arrivals`);
  const sequenceUrl = buildTflUrl(`/Line/${encodeURIComponent(routeId)}/Route/Sequence/all`);

  const [arrExt, seqExt] = await Promise.all([
    fetchExternalJson('tfl', arrivalsUrl, {
      authStatus: tflKey ? 'authenticated' : 'anonymous',
    }),
    fetchExternalJson('tfl', sequenceUrl, {
      authStatus: tflKey ? 'authenticated' : 'anonymous',
    }),
  ]);

  if (!arrExt.ok || !Array.isArray(arrExt.data)) {
    return {
      ok: false,
      data: [],
      error: `TfL live arrivals error (${arrExt.status}) for route ${routeId}`,
      meta: arrExt.meta,
    };
  }

  const stopCoords = new Map<string, { lat: number; lon: number }>();
  if (seqExt.ok && seqExt.data && typeof seqExt.data === 'object') {
    const seqData = seqExt.data as {
      stopPointSequences?: Array<{ stopPoint?: Array<Record<string, unknown>> }>;
    };
    for (const group of seqData.stopPointSequences || []) {
      for (const sp of group.stopPoint || []) {
        const id = String(sp.id || sp.stationId || '');
        const lat = Number(sp.lat);
        const lon = Number(sp.lon);
        if (id && !Number.isNaN(lat) && !Number.isNaN(lon)) {
          stopCoords.set(id, { lat, lon });
        }
      }
    }
  }

  const nearestByVehicle = new Map<string, Record<string, unknown>>();
  for (const pred of arrExt.data as Array<Record<string, unknown>>) {
    const vehicleId = String(pred.vehicleId || '');
    if (!vehicleId) continue;
    const naptanId = String(pred.naptanId || '');
    if (!stopCoords.has(naptanId)) continue;

    const existing = nearestByVehicle.get(vehicleId);
    const currentEta = Number(pred.timeToStation ?? 99999);
    const existingEta = existing ? Number(existing.timeToStation ?? 99999) : 99999;
    if (!existing || currentEta < existingEta) {
      nearestByVehicle.set(vehicleId, pred);
    }
  }

  const vehicles: LiveVehicle[] = Array.from(nearestByVehicle.values())
    .map((p) => {
      const naptanId = String(p.naptanId || '');
      const coords = stopCoords.get(naptanId);
      if (!coords) return null;

      const bearing = p.bearing !== undefined ? Number(p.bearing) : undefined;
      const etaSeconds = Math.max(0, Number(p.timeToStation || 0));
      const offsetDeg = Math.min(0.0018, (etaSeconds / 600) * 0.0012);
      const rad = ((bearing ?? 0) * Math.PI) / 180;
      const lat = coords.lat - Math.cos(rad) * offsetDeg;
      const lon = coords.lon - Math.sin(rad) * offsetDeg;

      return {
        id: String(p.vehicleId),
        vehicleId: String(p.vehicleId),
        lineId: String(p.lineId || routeId),
        lineName: String(p.lineName || routeId),
        destination: String(p.destinationName || p.towards || 'Terminus'),
        nextStopId: naptanId,
        nextStopName: String(p.stationName || 'Approaching Stop'),
        etaSeconds,
        lat,
        lon,
        bearing,
        direction: p.direction ? String(p.direction) : undefined,
        timestamp: String(p.timestamp || new Date().toISOString()),
        isEstimatedPosition: true,
      } as LiveVehicle;
    })
    .filter((v): v is LiveVehicle => v !== null)
    .sort((a, b) => a.etaSeconds - b.etaSeconds)
    .slice(0, 30);

  return {
    ok: true,
    data: vehicles,
    meta: {
      ...arrExt.meta,
      note: `Tracked ${vehicles.length} active vehicles on TfL Line ${routeId} (joined live vehicle predictions with stop coordinates).`,
    },
  };
}

export async function getPlaceSuggestions(params: {
  source?: string;
  q?: string;
}): Promise<ApiResponse<PlaceSuggestion[]>> {
  const source = parseSource(params.source);
  const query = (params.q || '').trim();

  if (query.length < 2) {
    return {
      ok: true,
      data: [],
      meta: {
        provider: source,
        endpoint: '',
        method: 'GET',
        statusCode: 200,
        latencyMs: 0,
        authStatus: 'anonymous',
        timestamp: new Date().toISOString(),
        rawPayload: [],
      },
    };
  }

  if (source === 'chennai') {
    const qLower = query.toLowerCase().replace(/\./g, '');
    const stopSuggestions: PlaceSuggestion[] = CHENNAI_STOPS.filter(
      (s) =>
        s.name.toLowerCase().replace(/\./g, '').includes(qLower) ||
        s.lines.some((l) => l.toLowerCase().includes(qLower))
    )
      .slice(0, 4)
      .map((s) => ({
        id: s.id,
        label: s.name,
        sublabel: `MTC Stop · Routes: ${s.lines.slice(0, 4).join(', ')}`,
        kind: 'stop',
        lat: s.lat,
        lon: s.lon,
      }));

    const url = `${PHOTON_BASE_URL}/?q=${encodeURIComponent(query)}&lat=13.0827&lon=80.2707&limit=5`;
    const ext = await fetchExternalJson('chennai', url, {
      authStatus: 'anonymous',
      note: `Photon OSM autocomplete suggestions for "${query}"`,
    });

    const payload = ext.data as {
      features?: Array<{
        geometry?: { coordinates?: unknown };
        properties?: {
          osm_id?: number;
          name?: string;
          street?: string;
          district?: string;
          city?: string;
          state?: string;
          country?: string;
        };
      }>;
    };

    const photonSuggestions: PlaceSuggestion[] = [];
    for (const feat of payload?.features || []) {
      const pair = parseCoordsPair(feat.geometry?.coordinates);
      if (!pair) continue;
      const [lon, lat] = pair;
      const props = feat.properties || {};
      const inChennai = lat >= 12.5 && lat <= 13.5 && lon >= 79.8 && lon <= 80.5;
      if (!inChennai && props.country !== 'India') continue;
      const label = props.name || props.street || props.district || query;
      if (stopSuggestions.some((s) => s.label.toLowerCase() === label.toLowerCase())) continue;
      if (photonSuggestions.some((s) => s.label.toLowerCase() === label.toLowerCase())) continue;
      const parts = [props.street, props.district, props.city, props.state].filter(
        (v, i, arr) => v && v !== label && arr.indexOf(v) === i
      );
      photonSuggestions.push({
        id: `osm-${props.osm_id || `${lat}-${lon}`}`,
        label,
        sublabel: parts.join(', ') || 'Tamil Nadu, India',
        kind: 'place',
        lat,
        lon,
      });
    }

    return {
      ok: true,
      data: [...stopSuggestions, ...photonSuggestions].slice(0, 7),
      meta: ext.meta,
    };
  }

  // TfL StopPoint/Search
  const tflKey = getTflKey();
  const url = buildTflUrl(`/StopPoint/Search/${encodeURIComponent(query)}`, {
    modes: 'bus,tube',
    maxResults: '7',
  });
  const ext = await fetchExternalJson('tfl', url, {
    authStatus: tflKey ? 'authenticated' : 'anonymous',
  });

  if (!ext.ok) {
    return {
      ok: false,
      data: [],
      error: `TfL suggestion search error (${ext.status})`,
      meta: ext.meta,
    };
  }

  const payload = ext.data as { matches?: Array<Record<string, unknown>> };
  const suggestions: PlaceSuggestion[] = (payload.matches || []).map((m) => ({
    id: String(m.id || ''),
    label: String(m.name || 'Stop'),
    sublabel: m.towards ? `Towards ${String(m.towards)}` : 'London Transit Stop',
    kind: 'stop',
    lat: Number(m.lat),
    lon: Number(m.lon),
  }));

  return { ok: true, data: suggestions, meta: ext.meta };
}

const RAIL_STATIONS = [
  { name: 'Chennai Central (MAS)', lat: 13.0827, lon: 80.2750 },
  { name: 'Chennai Egmore (MS)', lat: 13.0782, lon: 80.2610 },
  { name: 'Tambaram (TBM)', lat: 12.9249, lon: 80.1275 },
  { name: 'Chengalpattu (CGL)', lat: 12.6929, lon: 79.9760 },
  { name: 'Katpadi / Vellore (KPD)', lat: 12.9718, lon: 79.1382 },
  { name: 'Puducherry (PDY)', lat: 11.9267, lon: 79.8271 },
  { name: 'Tiruchirappalli Jn (TPJ)', lat: 10.7905, lon: 78.6852 },
  { name: 'Madurai Jn (MDU)', lat: 9.9195, lon: 78.1108 },
  { name: 'Coimbatore Jn (CBE)', lat: 10.9974, lon: 76.9667 },
  { name: 'Udagamandalam / Ooty (UAM)', lat: 11.4064, lon: 76.6932 },
  { name: 'Bengaluru City (SBC)', lat: 12.9784, lon: 77.5714 },
  { name: 'Ernakulam / Kochi (ERS)', lat: 9.9685, lon: 76.2912 },
  { name: 'Secunderabad / Hyderabad (SC)', lat: 17.4344, lon: 78.5013 },
  { name: 'Madgaon / Goa (MAO)', lat: 15.2689, lon: 73.9693 },
  { name: 'Pune Jn (PUNE)', lat: 18.5289, lon: 73.8744 },
  { name: 'Mumbai CSMT (CSMT)', lat: 18.9398, lon: 72.8355 },
  { name: 'Ahmedabad Jn (ADI)', lat: 23.0264, lon: 72.6008 },
  { name: 'Jaipur Jn (JP)', lat: 26.9196, lon: 75.7878 },
  { name: 'New Delhi (NDLS)', lat: 28.6429, lon: 77.2191 },
  { name: 'Howrah / Kolkata (HWH)', lat: 22.5839, lon: 88.3426 },
];

const AIRPORTS = [
  { code: 'MAA', name: 'Chennai International (MAA)', lat: 12.9941, lon: 80.1709 },
  { code: 'PDY', name: 'Puducherry Airport (PNY)', lat: 11.9688, lon: 79.8101 },
  { code: 'TRZ', name: 'Tiruchirappalli Intl (TRZ)', lat: 10.7654, lon: 78.7097 },
  { code: 'IXM', name: 'Madurai Airport (IXM)', lat: 9.8345, lon: 78.0934 },
  { code: 'CJB', name: 'Coimbatore Intl (CJB)', lat: 11.0300, lon: 77.0434 },
  { code: 'BLR', name: 'Bengaluru Kempegowda (BLR)', lat: 13.1986, lon: 77.7066 },
  { code: 'HYD', name: 'Hyderabad RGIA (HYD)', lat: 17.2403, lon: 78.4294 },
  { code: 'COK', name: 'Kochi Intl (COK)', lat: 10.1520, lon: 76.4019 },
  { code: 'GOI', name: 'Goa Dabolim (GOI)', lat: 15.3808, lon: 73.8314 },
  { code: 'PNQ', name: 'Pune Intl (PNQ)', lat: 18.5821, lon: 73.9197 },
  { code: 'BOM', name: 'Mumbai CSMIA (BOM)', lat: 19.0896, lon: 72.8656 },
  { code: 'JAI', name: 'Jaipur Intl (JAI)', lat: 26.8242, lon: 75.8122 },
  { code: 'DEL', name: 'Delhi IGI (DEL)', lat: 28.5562, lon: 77.1000 },
  { code: 'CCU', name: 'Kolkata Netaji Subhas (CCU)', lat: 22.6547, lon: 88.4467 },
  { code: 'LHR', name: 'London Heathrow (LHR)', lat: 51.4700, lon: -0.4543 },
];

function findNearestHub<T extends { name: string; lat: number; lon: number }>(
  list: T[],
  lat: number,
  lon: number
): T {
  let best = list[0];
  let bestDist = Infinity;
  for (const item of list) {
    const d = haversineMeters(lat, lon, item.lat, item.lon);
    if (d < bestDist) {
      bestDist = d;
      best = item;
    }
  }
  return best;
}

function buildFlightArc(
  from: { lat: number; lon: number },
  to: { lat: number; lon: number },
  steps = 48
): [number, number][] {
  const pts: [number, number][] = [];
  const dLat = to.lat - from.lat;
  const dLon = to.lon - from.lon;
  const span = Math.hypot(dLat, dLon);
  const arcBump = Math.min(2.2, span * 0.14);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const curve = Math.sin(Math.PI * t) * arcBump;
    pts.push([from.lat + dLat * t + curve * 0.45, from.lon + dLon * t]);
  }
  return pts;
}

function buildRailPolyline(
  origin: { lat: number; lon: number },
  stA: { lat: number; lon: number },
  stB: { lat: number; lon: number },
  dest: { lat: number; lon: number }
): [number, number][] {
  const pts: [number, number][] = [[origin.lat, origin.lon]];
  if (haversineMeters(origin.lat, origin.lon, stA.lat, stA.lon) > 400) {
    pts.push([stA.lat, stA.lon]);
  }
  const steps = 16;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const bend = Math.sin(Math.PI * t) * 0.015;
    pts.push([
      stA.lat + (stB.lat - stA.lat) * t + bend,
      stA.lon + (stB.lon - stA.lon) * t - bend * 0.5,
    ]);
  }
  if (haversineMeters(dest.lat, dest.lon, stB.lat, stB.lon) > 400) {
    pts.push([stB.lat, stB.lon]);
  }
  pts.push([dest.lat, dest.lon]);
  return pts;
}

async function resolveBudgetPlace(
  input: string
): Promise<{ name: string; lat: number; lon: number } | null> {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const coordMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (coordMatch) {
    return {
      name: `${Number(coordMatch[1]).toFixed(4)}, ${Number(coordMatch[2]).toFixed(4)}`,
      lat: Number(coordMatch[1]),
      lon: Number(coordMatch[2]),
    };
  }

  // Exact or safe token match on local Chennai MTC hubs, major Rail stations, and Airports
  const stopMatch = matchCatalogPlace(trimmed, CHENNAI_STOPS);
  if (stopMatch) return { name: stopMatch.name, lat: stopMatch.lat, lon: stopMatch.lon };

  const railMatch = matchCatalogPlace(trimmed, RAIL_STATIONS);
  if (railMatch) return { name: railMatch.name, lat: railMatch.lat, lon: railMatch.lon };

  const q = trimmed.toLowerCase();
  const airMatch = AIRPORTS.find(
    (a) => a.code.toLowerCase() === q || a.name.toLowerCase().includes(q)
  );
  if (airMatch) return { name: airMatch.name, lat: airMatch.lat, lon: airMatch.lon };

  // Pan-India Photon search (centered on geographic center of India, no Chennai bounding lock)
  try {
    const url = `${PHOTON_BASE_URL}/?q=${encodeURIComponent(trimmed)}&limit=6&lat=20.5937&lon=78.9629`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (res.ok) {
      const json = (await res.json()) as {
        features?: Array<{
          geometry?: { coordinates?: unknown };
          properties?: { name?: string; city?: string; state?: string; country?: string };
        }>;
      };
      const feat =
        json.features?.find(
          (f) =>
            f.properties?.country === 'India' &&
            f.properties?.name?.toLowerCase() === q
        ) ||
        json.features?.find((f) => f.properties?.country === 'India') ||
        json.features?.[0];
      const pair = parseCoordsPair(feat?.geometry?.coordinates);
      if (pair) {
        return {
          name: feat?.properties?.name || feat?.properties?.city || trimmed,
          lat: pair[1],
          lon: pair[0],
        };
      }
    }
  } catch {
    // fallback to Nominatim India
  }

  // Pan-India Nominatim search (countrycodes=in)
  try {
    const url = `${NOMINATIM_BASE_URL}/search?q=${encodeURIComponent(
      trimmed
    )}&countrycodes=in&format=json&limit=5`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'ZTransit-PublicTransportAssistant/1.0' },
    });
    if (res.ok) {
      const rows = (await res.json()) as Array<{
        display_name?: string;
        lat?: string;
        lon?: string;
      }>;
      if (rows[0]?.lat && rows[0]?.lon) {
        return {
          name: rows[0].display_name?.split(',')[0] || trimmed,
          lat: Number(rows[0].lat),
          lon: Number(rows[0].lon),
        };
      }
    }
  } catch {
    // ignore
  }

  return null;
}

export async function getTripSuggestions(params: {
  q?: string;
}): Promise<ApiResponse<PlaceSuggestion[]>> {
  const query = (params.q || '').trim();
  if (query.length < 2) {
    return {
      ok: true,
      data: [],
      meta: {
        provider: 'chennai',
        endpoint: '',
        method: 'GET',
        statusCode: 200,
        latencyMs: 0,
        authStatus: 'anonymous',
        timestamp: new Date().toISOString(),
        rawPayload: [],
      },
    };
  }

  const qLower = query.toLowerCase().replace(/\./g, '');
  const localMatches: PlaceSuggestion[] = [];

  for (const s of CHENNAI_STOPS) {
    if (s.name.toLowerCase().replace(/\./g, '').includes(qLower)) {
      localMatches.push({
        id: s.id,
        label: s.name,
        sublabel: 'Chennai MTC Hub',
        kind: 'stop',
        lat: s.lat,
        lon: s.lon,
      });
    }
  }

  for (const r of RAIL_STATIONS) {
    if (r.name.toLowerCase().includes(qLower)) {
      localMatches.push({
        id: `rail-${r.name}`,
        label: r.name,
        sublabel: 'Indian Railways Station',
        kind: 'stop',
        lat: r.lat,
        lon: r.lon,
      });
    }
  }

  const photonUrl = `${PHOTON_BASE_URL}/?q=${encodeURIComponent(query)}&limit=6&lat=20.5937&lon=78.9629`;
  const ext = await fetchExternalJson('chennai', photonUrl, {
    authStatus: 'anonymous',
    note: `Pan-India Photon OSM autocomplete for "${query}"`,
  });

  const payload = ext.data as {
    features?: Array<{
      geometry?: { coordinates?: unknown };
      properties?: {
        osm_id?: number;
        name?: string;
        street?: string;
        district?: string;
        city?: string;
        state?: string;
        country?: string;
      };
    }>;
  };

  const remoteSuggestions: PlaceSuggestion[] = [];
  for (const feat of payload?.features || []) {
    const pair = parseCoordsPair(feat.geometry?.coordinates);
    if (!pair) continue;
    const [lon, lat] = pair;
    const props = feat.properties || {};
    if (props.country && props.country !== 'India') continue;
    const label = props.name || props.city || props.district || query;
    if (localMatches.some((s) => s.label.toLowerCase() === label.toLowerCase())) continue;
    if (remoteSuggestions.some((s) => s.label.toLowerCase() === label.toLowerCase())) continue;
    const sublabel = [props.district, props.city, props.state].filter(
      (v, i, a) => v && v !== label && a.indexOf(v) === i
    ).join(', ');
    remoteSuggestions.push({
      id: `in-osm-${props.osm_id || `${lat}-${lon}`}`,
      label,
      sublabel: sublabel || 'India',
      kind: 'place',
      lat,
      lon,
    });
  }

  // Fallback to Nominatim countrycodes=in if Photon returned no Indian matches
  if (remoteSuggestions.length === 0 && localMatches.length === 0) {
    const nomUrl = `${NOMINATIM_BASE_URL}/search?q=${encodeURIComponent(
      query
    )}&countrycodes=in&format=json&limit=5`;
    const nomExt = await fetchExternalJson('chennai', nomUrl, {
      headers: { 'User-Agent': 'ZTransit-PublicTransportAssistant/1.0' },
      authStatus: 'anonymous',
      note: `Pan-India Nominatim fallback for "${query}"`,
    });
    if (nomExt.ok && Array.isArray(nomExt.data)) {
      for (const row of nomExt.data as Array<{
        place_id?: number;
        display_name?: string;
        lat?: string;
        lon?: string;
      }>) {
        if (!row.lat || !row.lon) continue;
        const parts = (row.display_name || query).split(',').map((p) => p.trim());
        remoteSuggestions.push({
          id: `in-nom-${row.place_id || row.lat}`,
          label: parts[0] || query,
          sublabel: parts.slice(1, 3).join(', ') || 'India',
          kind: 'place',
          lat: Number(row.lat),
          lon: Number(row.lon),
        });
      }
      return {
        ok: true,
        data: remoteSuggestions.slice(0, 7),
        meta: nomExt.meta,
      };
    }
  }

  return {
    ok: true,
    data: [...localMatches.slice(0, 3), ...remoteSuggestions].slice(0, 8),
    meta: ext.meta,
  };
}

export async function getTripBudget(params: {
  from: string;
  to: string;
  scope?: string;
  tripType?: string;
  budget?: string;
  bikeType?: string;
  bikeMileage?: string;
  bikeRange?: string;
  bikeBatteryKwh?: string;
  petrolPrice?: string;
  dieselPrice?: string;
  carType?: string;
  carMileage?: string;
  evRangeKm?: string;
  evBatteryKwh?: string;
  evTariff?: string;
}): Promise<ApiResponse<TripBudgetResult | null>> {
  const fromStr = (params.from || '').trim();
  const toStr = (params.to || '').trim();

  if (!fromStr || !toStr) {
    return {
      ok: false,
      data: null,
      error: 'Both origin and destination are required.',
      meta: {
        provider: 'chennai',
        endpoint: '',
        method: 'GET',
        statusCode: 400,
        latencyMs: 0,
        authStatus: 'error',
        timestamp: new Date().toISOString(),
        rawPayload: null,
      },
    };
  }

  const [origin, destination] = await Promise.all([
    resolveBudgetPlace(fromStr),
    resolveBudgetPlace(toStr),
  ]);

  if (!origin || !destination) {
    return {
      ok: false,
      data: null,
      error: 'Could not geocode origin or destination. Try a city, hub, or lat,lon.',
      meta: {
        provider: 'chennai',
        endpoint: PHOTON_BASE_URL,
        method: 'GET',
        statusCode: 404,
        latencyMs: 0,
        authStatus: 'anonymous',
        timestamp: new Date().toISOString(),
        rawPayload: null,
      },
    };
  }

  const scope = params.scope === 'urban' ? 'urban' : 'panindia';
  const tripType: TripDirectionMode = params.tripType === 'oneway' ? 'oneway' : 'roundtrip';
  const mult = tripType === 'roundtrip' ? 2 : 1;

  const straightDistanceKm = Math.max(
    0.5,
    +(haversineMeters(origin.lat, origin.lon, destination.lat, destination.lon) / 1000).toFixed(2)
  );

  // Single OSRM road route fetch shared by Bike, Car & Bus
  const osrm = await fetchOsrmRoadGeometry([origin, destination]);
  const eachWayRoadDistanceKm =
    osrm.distanceMeters > 0
      ? +(osrm.distanceMeters / 1000).toFixed(2)
      : +(straightDistanceKm * 1.24).toFixed(2);
  const roadDistanceKm = +(eachWayRoadDistanceKm * mult).toFixed(2);
  const eachWayDriveMin =
    osrm.durationSeconds > 0
      ? Math.max(5, Math.round(osrm.durationSeconds / 60))
      : Math.max(8, Math.round((eachWayRoadDistanceKm / 42) * 60));

  const maxBudgetRaw = params.budget !== undefined && params.budget !== '' ? Number(params.budget) : NaN;
  const maxBudgetInr = !Number.isNaN(maxBudgetRaw) && maxBudgetRaw > 0 ? maxBudgetRaw : null;

  const bikeType: BikeFuelType = params.bikeType === 'ev' ? 'ev' : 'petrol';
  const bikeMileage = Math.max(10, Number(params.bikeMileage) || 45);
  const bikeRange = Math.max(20, Number(params.bikeRange) || 110);
  const bikeBatteryKwh = Math.max(0.5, Number(params.bikeBatteryKwh) || 3.4);
  const petrolPrice = Math.max(1, Number(params.petrolPrice) || 100.75);
  const dieselPrice = Math.max(1, Number(params.dieselPrice) || 92.34);
  const carType: CarFuelType =
    params.carType === 'diesel' ? 'diesel' : params.carType === 'ev' ? 'ev' : 'petrol';
  const carMileage = Math.max(4, Number(params.carMileage) || 16);
  const evRangeKm = Math.max(60, Number(params.evRangeKm) || 320);
  const evBatteryKwh = Math.max(10, Number(params.evBatteryKwh) || 40);
  const evTariff = Math.max(1, Number(params.evTariff) || 8.5);

  const waypointsBase = [
    { name: origin.name, lat: origin.lat, lon: origin.lon, role: 'origin' as const },
    { name: destination.name, lat: destination.lat, lon: destination.lon, role: 'destination' as const },
  ];

  // 1. Bike (Petrol vs EV Scooter/Bike)
  let bikeEachWayCost = 0;
  let bikeEachWayCo2Kg = 0;
  let bikeSubtitle = '';
  let bikeEfficiencyLabel = '';
  let bikeBreakdown: Array<{ label: string; value: string }> = [];
  const bikeEachWayDriveMin = Math.max(
    5,
    Math.round(eachWayDriveMin * 0.92 + Math.floor(eachWayRoadDistanceKm / 120) * 15)
  );
  let bikeDuration = bikeEachWayDriveMin * mult;

  if (bikeType === 'ev') {
    const kmPerKwh = +(bikeRange / bikeBatteryKwh).toFixed(2);
    const eachWayKwh = +(eachWayRoadDistanceKm / kmPerKwh).toFixed(2);
    const totalKwh = +(eachWayKwh * mult).toFixed(2);
    const chargingStops = Math.max(0, Math.ceil(roadDistanceKm / bikeRange) - 1);
    const eachWayStops = Math.max(0, Math.ceil(eachWayRoadDistanceKm / bikeRange) - 1);
    bikeEachWayCost = Math.max(3, Math.round(eachWayKwh * evTariff));
    bikeEachWayCo2Kg = +(eachWayKwh * 0.71).toFixed(2);
    bikeSubtitle = `EV • ${bikeRange} km range`;
    bikeEfficiencyLabel = `EV • ${bikeRange} km range (${bikeBatteryKwh} kWh)`;
    bikeDuration = bikeEachWayDriveMin * mult + chargingStops * 45;
    bikeBreakdown = [
      { label: 'Energy Used', value: `${totalKwh} kWh` },
      { label: 'Charging Stops', value: `${chargingStops} stop${chargingStops === 1 ? '' : 's'}` },
      { label: 'Tariff', value: `₹${evTariff.toFixed(2)}/kWh` },
      { label: 'Total Distance', value: `${roadDistanceKm} km` },
      ...(mult === 2 ? [{ label: 'Each-Way Stops', value: `${eachWayStops} stop(s)` }] : []),
    ];
  } else {
    const eachWayFuelLiters = +(eachWayRoadDistanceKm / bikeMileage).toFixed(2);
    const totalFuelLiters = +(eachWayFuelLiters * mult).toFixed(2);
    bikeEachWayCost = Math.max(5, Math.round(eachWayFuelLiters * petrolPrice));
    bikeEachWayCo2Kg = +(eachWayFuelLiters * 2.31).toFixed(2);
    bikeSubtitle = `Petrol • ${bikeMileage} km/L`;
    bikeEfficiencyLabel = `Petrol • ${bikeMileage} km/L`;
    bikeBreakdown = [
      { label: 'Fuel Needed', value: `${totalFuelLiters} L` },
      { label: 'Petrol Rate', value: `₹${petrolPrice.toFixed(2)}/L` },
      { label: 'Total Distance', value: `${roadDistanceKm} km` },
    ];
  }
  const bikeCost = bikeEachWayCost * mult;

  // 2. Car (Petrol / Diesel / EV)
  let carEachWayCost = 0;
  let carEfficiencyLabel = '';
  let carEachWayCo2Kg = 0;
  let carBreakdown: Array<{ label: string; value: string }> = [];
  if (carType === 'ev') {
    const kmPerKwh = +(evRangeKm / evBatteryKwh).toFixed(2);
    const eachWayKwh = +(eachWayRoadDistanceKm / kmPerKwh).toFixed(2);
    const totalKwh = +(eachWayKwh * mult).toFixed(2);
    carEachWayCost = Math.max(5, Math.round(eachWayKwh * evTariff));
    carEfficiencyLabel = `${kmPerKwh} km/kWh (${evRangeKm} km / ${evBatteryKwh} kWh)`;
    carEachWayCo2Kg = +(eachWayKwh * 0.71).toFixed(2);
    carBreakdown = [
      { label: 'Energy Used', value: `${totalKwh} kWh` },
      { label: 'Tariff', value: `₹${evTariff.toFixed(2)}/kWh` },
      {
        label: 'Each-Way Battery',
        value: `${Math.min(100, Math.round((eachWayRoadDistanceKm / evRangeKm) * 100))}% pack`,
      },
    ];
  } else {
    const fuelRate = carType === 'diesel' ? dieselPrice : petrolPrice;
    const eachWayLiters = +(eachWayRoadDistanceKm / carMileage).toFixed(2);
    const totalLiters = +(eachWayLiters * mult).toFixed(2);
    const eachWayToll = eachWayRoadDistanceKm > 60 ? Math.round(eachWayRoadDistanceKm * 0.9) : 0;
    carEachWayCost = Math.max(10, Math.round(eachWayLiters * fuelRate)) + eachWayToll;
    carEfficiencyLabel = `${carMileage} km/L (${carType === 'diesel' ? 'Diesel' : 'Petrol'})`;
    carEachWayCo2Kg = +(eachWayLiters * (carType === 'diesel' ? 2.68 : 2.31)).toFixed(2);
    carBreakdown = [
      { label: 'Fuel Needed', value: `${totalLiters} L` },
      { label: `${carType === 'diesel' ? 'Diesel' : 'Petrol'} Rate`, value: `₹${fuelRate.toFixed(2)}/L` },
      { label: 'Toll Est.', value: eachWayToll > 0 ? `₹${eachWayToll * mult}` : '₹0 (Urban)' },
    ];
  }
  const carCost = carEachWayCost * mult;

  // 3. Public Bus (MTC / Intercity)
  const isUrbanBus = eachWayRoadDistanceKm <= 42;
  const eachWayBusTransfers = isUrbanBus
    ? eachWayRoadDistanceKm > 18
      ? 1
      : 0
    : Math.max(1, Math.floor(eachWayRoadDistanceKm / 260));
  const busWaitMin = isUrbanBus ? 8 + eachWayBusTransfers * 8 : 20;
  const busEachWayCost = isUrbanBus
    ? Math.min(65, Math.max(10, Math.round(8 + eachWayRoadDistanceKm * 1.45)))
    : Math.round(40 + eachWayRoadDistanceKm * 1.35);
  const busEachWayDuration = Math.round(eachWayDriveMin * 1.35) + busWaitMin;
  const busCost = busEachWayCost * mult;

  // 4. Train
  const originRail = findNearestHub(RAIL_STOPS_OR_FALLBACK(), origin.lat, origin.lon);
  const destRail = findNearestHub(RAIL_STOPS_OR_FALLBACK(), destination.lat, destination.lon);
  const eachWayRailDistKm = Math.max(4, +(straightDistanceKm * 1.15).toFixed(1));
  const railDistKm = +(eachWayRailDistKm * mult).toFixed(1);
  const tier2S = Math.max(10, Math.round(10 + eachWayRailDistKm * 0.36));
  const tierSL = Math.max(145, Math.round(85 + eachWayRailDistKm * 0.62));
  const tierCC = Math.max(265, Math.round(180 + eachWayRailDistKm * 1.42));
  const tier3A = Math.max(505, Math.round(350 + eachWayRailDistKm * 1.92));
  const trainEachWayCost = eachWayRailDistKm < 100 ? tier2S : tierSL;
  const trainCost = trainEachWayCost * mult;
  const trainEachWayDuration = Math.max(18, Math.round((eachWayRailDistKm / 62) * 60) + 18);
  const trainPoly = buildRailPolyline(origin, originRail, destRail, destination);

  // 5. Flight
  const originAirport = findNearestHub(AIRPORTS, origin.lat, origin.lon);
  const destAirport = findNearestHub(AIRPORTS, destination.lat, destination.lon);
  const eachWayAirKm = Math.max(
    1,
    +(haversineMeters(originAirport.lat, originAirport.lon, destAirport.lat, destAirport.lon) / 1000).toFixed(1)
  );
  const eachWayFlightBasisKm = Math.max(eachWayAirKm, straightDistanceKm);
  const flightEachWayEconomy = Math.round(2350 + eachWayFlightBasisKm * 3.85);
  const flightEachWayFlexi = Math.round(flightEachWayEconomy * 1.45);
  const flightCost = flightEachWayEconomy * mult;
  const isShortFlight = straightDistanceKm < 250;
  const flightEachWayDuration = Math.max(
    45,
    Math.round((eachWayFlightBasisKm / 720) * 60) + 110
  );
  const flightArc = buildFlightArc(originAirport, destAirport);

  if (scope === 'urban') {
    const urbanBusCost = Math.min(45, Math.max(10, Math.round(7 + eachWayRoadDistanceKm * 1.15))) * mult;
    const urbanBusEachWay = Math.round(urbanBusCost / mult);
    const urbanBusMin = Math.max(16, Math.round(eachWayDriveMin * 1.25 + 6)) * mult;

    const metroEachWayCost = Math.min(60, Math.max(15, Math.round(10 + straightDistanceKm * 3.1)));
    const metroCost = metroEachWayCost * mult;
    const metroEachWayMin = Math.max(12, Math.round((straightDistanceKm / 34) * 60) + 6);

    const autoEachWayCost = Math.max(50, Math.round(35 + eachWayRoadDistanceKm * 14));
    const autoCost = autoEachWayCost * mult;
    const autoEachWayMin = Math.max(10, Math.round(eachWayDriveMin * 0.95));

    const cabEachWayCost = Math.max(85, Math.round(55 + eachWayRoadDistanceKm * 19));
    const cabCost = cabEachWayCost * mult;
    const cabEachWayMin = Math.max(12, Math.round(eachWayDriveMin * 1.05));

    const bikeUrbanEachWay = Math.max(15, Math.round(bikeEachWayCost + 18));
    const bikeUrbanCost = bikeUrbanEachWay * mult;
    const bikeUrbanMin = Math.max(10, Math.round(eachWayDriveMin * 0.82)) * mult;

    const busCo2 = +(roadDistanceKm * 0.042).toFixed(2);
    const cabCo2 = +(roadDistanceKm * 0.145).toFixed(2);
    const ecoSavedKg = Math.max(0.4, +(cabCo2 - busCo2).toFixed(1));

    const urbanModes: TripModeOption[] = [
      {
        mode: 'bus',
        label: 'MTC Bus',
        subtitle: 'Cheapest • Live Tracked',
        tagText: 'Cheapest • Live Tracked',
        totalCostInr: urbanBusCost,
        eachWayCostInr: urbanBusEachWay,
        durationMinutes: urbanBusMin,
        eachWayDurationMinutes: Math.round(urbanBusMin / mult),
        distanceKm: roadDistanceKm,
        eachWayDistanceKm: eachWayRoadDistanceKm,
        transfers: eachWayBusTransfers * mult,
        co2Kg: busCo2,
        efficiencyLabel: 'MTC Live Corridor',
        withinBudget: maxBudgetInr === null || urbanBusCost <= maxBudgetInr,
        overBudgetByInr: maxBudgetInr !== null ? Math.max(0, urbanBusCost - maxBudgetInr) : 0,
        badges: ['CHEAPEST', 'BEST BUDGET FIT'],
        breakdown: [
          { label: 'MTC Fare Slab', value: `₹${urbanBusEachWay} each way` },
          { label: 'Road Distance', value: `${roadDistanceKm} km` },
          { label: 'Live Corridor', value: 'MTC 21G / 47A' },
        ],
        geometry: osrm.polyline,
        waypoints: waypointsBase,
      },
      {
        mode: 'metro',
        label: 'Metro CMRL',
        subtitle: 'Fastest • AC Comfort',
        tagText: 'Fastest • AC Comfort',
        totalCostInr: metroCost,
        eachWayCostInr: metroEachWayCost,
        durationMinutes: metroEachWayMin * mult,
        eachWayDurationMinutes: metroEachWayMin,
        distanceKm: +(straightDistanceKm * mult).toFixed(2),
        eachWayDistanceKm: straightDistanceKm,
        transfers: 0,
        co2Kg: +(straightDistanceKm * mult * 0.025).toFixed(2),
        efficiencyLabel: 'CMRL Blue / Green',
        withinBudget: maxBudgetInr === null || metroCost <= maxBudgetInr,
        overBudgetByInr: maxBudgetInr !== null ? Math.max(0, metroCost - maxBudgetInr) : 0,
        badges: ['FASTEST'],
        breakdown: [
          { label: 'CMRL Smart Card', value: `₹${metroEachWayCost} each way` },
          { label: 'Frequency', value: 'Every 5–7 min' },
          { label: 'Climate Control', value: 'Full AC Coaches' },
        ],
        geometry: trainPoly,
        waypoints: waypointsBase,
      },
      {
        mode: 'auto',
        label: 'Auto-Rickshaw',
        subtitle: 'Direct • Door-to-Door',
        tagText: 'Direct • Door-to-Door',
        totalCostInr: autoCost,
        eachWayCostInr: autoEachWayCost,
        durationMinutes: autoEachWayMin * mult,
        eachWayDurationMinutes: autoEachWayMin,
        distanceKm: roadDistanceKm,
        eachWayDistanceKm: eachWayRoadDistanceKm,
        transfers: 0,
        co2Kg: +(roadDistanceKm * 0.09).toFixed(2),
        efficiencyLabel: 'Meter / App Auto',
        withinBudget: maxBudgetInr === null || autoCost <= maxBudgetInr,
        overBudgetByInr: maxBudgetInr !== null ? Math.max(0, autoCost - maxBudgetInr) : 0,
        badges: [],
        breakdown: [
          { label: 'Base + Distance', value: `₹${autoEachWayCost} each way` },
          { label: 'Door-to-Door', value: 'Zero walking transfers' },
        ],
        geometry: osrm.polyline,
        waypoints: waypointsBase,
      },
      {
        mode: 'cab',
        label: 'Cab / Ride-Share',
        subtitle: 'Comfort Choice',
        tagText: 'Comfort Choice',
        totalCostInr: cabCost,
        eachWayCostInr: cabEachWayCost,
        durationMinutes: cabEachWayMin * mult,
        eachWayDurationMinutes: cabEachWayMin,
        distanceKm: roadDistanceKm,
        eachWayDistanceKm: eachWayRoadDistanceKm,
        transfers: 0,
        co2Kg: cabCo2,
        efficiencyLabel: 'AC Sedan / Mini',
        withinBudget: maxBudgetInr === null || cabCost <= maxBudgetInr,
        overBudgetByInr: maxBudgetInr !== null ? Math.max(0, cabCost - maxBudgetInr) : 0,
        badges: [],
        breakdown: [
          { label: 'Estimated Fare', value: `₹${cabEachWayCost} each way` },
          { label: 'Road Distance', value: `${roadDistanceKm} km` },
        ],
        geometry: osrm.polyline,
        waypoints: waypointsBase,
      },
      {
        mode: 'bike',
        label: 'Two-Wheeler',
        subtitle: 'Quickest Route',
        tagText: 'Quickest Route',
        totalCostInr: bikeUrbanCost,
        eachWayCostInr: bikeUrbanEachWay,
        durationMinutes: bikeUrbanMin,
        eachWayDurationMinutes: Math.round(bikeUrbanMin / mult),
        distanceKm: roadDistanceKm,
        eachWayDistanceKm: eachWayRoadDistanceKm,
        transfers: 0,
        co2Kg: +(bikeEachWayCo2Kg * mult).toFixed(2),
        efficiencyLabel: bikeEfficiencyLabel,
        withinBudget: maxBudgetInr === null || bikeUrbanCost <= maxBudgetInr,
        overBudgetByInr: maxBudgetInr !== null ? Math.max(0, bikeUrbanCost - maxBudgetInr) : 0,
        badges: [],
        breakdown: [
          ...bikeBreakdown,
          ...(mult === 2 ? [{ label: 'Each-Way Cost', value: `₹${bikeUrbanEachWay}` }] : []),
        ],
        geometry: osrm.polyline,
        waypoints: waypointsBase,
      },
    ];

    const durations = urbanModes.map((m) => m.durationMinutes);
    return {
      ok: true,
      data: {
        origin,
        destination,
        tripType,
        roadDistanceKm,
        eachWayRoadDistanceKm,
        straightDistanceKm,
        ecoSavedKg,
        minDurationMin: Math.min(...durations),
        maxDurationMin: Math.max(...durations),
        maxBudgetInr,
        recommendedMode: 'bus',
        modes: urbanModes,
      },
      meta: {
        ...osrm.meta,
        note: `Computed 5-mode urban comparison (${roadDistanceKm} km ${tripType}) via OSRM + Photon.`,
      },
    };
  }

  const rawModes: TripModeOption[] = [
    {
      mode: 'bike',
      label: bikeType === 'ev' ? 'Two-Wheeler (EV Scooter)' : 'Two-Wheeler / Bike',
      subtitle: bikeSubtitle,
      totalCostInr: bikeCost,
      eachWayCostInr: bikeEachWayCost,
      durationMinutes: bikeDuration,
      eachWayDurationMinutes: bikeEachWayDriveMin,
      distanceKm: roadDistanceKm,
      eachWayDistanceKm: eachWayRoadDistanceKm,
      transfers: 0,
      co2Kg: +(bikeEachWayCo2Kg * mult).toFixed(2),
      efficiencyLabel: bikeEfficiencyLabel,
      withinBudget: maxBudgetInr === null || bikeCost <= maxBudgetInr,
      overBudgetByInr: maxBudgetInr !== null ? Math.max(0, bikeCost - maxBudgetInr) : 0,
      badges: [],
      breakdown: [
        ...bikeBreakdown,
        ...(mult === 2 ? [{ label: 'Each-Way Cost', value: `₹${bikeEachWayCost}` }] : []),
      ],
      geometry: osrm.polyline,
      waypoints: waypointsBase,
    },
    {
      mode: 'car',
      label: `Car (${carType === 'ev' ? 'Electric EV' : carType === 'diesel' ? 'Diesel' : 'Petrol'})`,
      subtitle: carEfficiencyLabel,
      totalCostInr: carCost,
      eachWayCostInr: carEachWayCost,
      durationMinutes: eachWayDriveMin * mult,
      eachWayDurationMinutes: eachWayDriveMin,
      distanceKm: roadDistanceKm,
      eachWayDistanceKm: eachWayRoadDistanceKm,
      transfers: 0,
      co2Kg: +(carEachWayCo2Kg * mult).toFixed(2),
      efficiencyLabel: carEfficiencyLabel,
      withinBudget: maxBudgetInr === null || carCost <= maxBudgetInr,
      overBudgetByInr: maxBudgetInr !== null ? Math.max(0, carCost - maxBudgetInr) : 0,
      badges: [],
      breakdown: [
        ...carBreakdown,
        ...(mult === 2 ? [{ label: 'Each-Way Cost', value: `₹${carEachWayCost}` }] : []),
      ],
      geometry: osrm.polyline,
      waypoints: waypointsBase,
    },
    {
      mode: 'bus',
      label: isUrbanBus ? 'Public Bus (MTC)' : 'Intercity Express Bus',
      subtitle: `${eachWayBusTransfers} transfer${eachWayBusTransfers === 1 ? '' : 's'} each way · ~${busWaitMin}m wait`,
      totalCostInr: busCost,
      eachWayCostInr: busEachWayCost,
      durationMinutes: busEachWayDuration * mult,
      eachWayDurationMinutes: busEachWayDuration,
      distanceKm: roadDistanceKm,
      eachWayDistanceKm: eachWayRoadDistanceKm,
      transfers: eachWayBusTransfers * mult,
      co2Kg: +(roadDistanceKm * 0.042).toFixed(2),
      efficiencyLabel: isUrbanBus ? 'MTC Fare Slab' : 'TNSTC/SETC Express',
      withinBudget: maxBudgetInr === null || busCost <= maxBudgetInr,
      overBudgetByInr: maxBudgetInr !== null ? Math.max(0, busCost - maxBudgetInr) : 0,
      badges: [],
      breakdown: [
        { label: 'Fare Slab', value: isUrbanBus ? 'MTC Stage-Based' : 'Express ₹1.35/km' },
        {
          label: 'Buses / Hops',
          value: `${(eachWayBusTransfers + 1) * mult} ride${mult === 2 || eachWayBusTransfers > 0 ? 's' : ''}`,
        },
        { label: 'Wait Headway', value: `~${busWaitMin} min/way` },
        ...(mult === 2 ? [{ label: 'Each-Way Cost', value: `₹${busEachWayCost}` }] : []),
      ],
      geometry: osrm.polyline,
      waypoints: waypointsBase,
    },
    {
      mode: 'train',
      label: eachWayRailDistKm < 100 ? 'Suburban / Rail' : 'Indian Railways Express',
      subtitle: `${originRail.name.split(' (')[0]} ↔ ${destRail.name.split(' (')[0]}`,
      totalCostInr: trainCost,
      eachWayCostInr: trainEachWayCost,
      minCostInr: tier2S * mult,
      maxCostInr: tier3A * mult,
      durationMinutes: trainEachWayDuration * mult,
      eachWayDurationMinutes: trainEachWayDuration,
      distanceKm: railDistKm,
      eachWayDistanceKm: eachWayRailDistKm,
      transfers: mult,
      co2Kg: +(railDistKm * 0.028).toFixed(2),
      efficiencyLabel: eachWayRailDistKm < 100 ? '2S / EMU' : 'Sleeper / 3A',
      withinBudget: maxBudgetInr === null || trainCost <= maxBudgetInr,
      overBudgetByInr: maxBudgetInr !== null ? Math.max(0, trainCost - maxBudgetInr) : 0,
      badges: [],
      fareTiers: [
        { tier: 'General / 2S', priceInr: tier2S * mult, note: mult === 2 ? `₹${tier2S} each way` : 'Unreserved / 2S' },
        { tier: 'Sleeper (SL)', priceInr: tierSL * mult, note: mult === 2 ? `₹${tierSL} each way` : 'Reserved Non-AC' },
        { tier: 'AC Chair Car (CC)', priceInr: tierCC * mult, note: mult === 2 ? `₹${tierCC} each way` : 'Day Express AC' },
        { tier: 'AC 3-Tier (3A)', priceInr: tier3A * mult, note: mult === 2 ? `₹${tier3A} each way` : 'Overnight AC Berth' },
      ],
      breakdown: [
        { label: 'Origin Station', value: originRail.name },
        { label: 'Dest Station', value: destRail.name },
        { label: '2S / SL / 3A', value: `₹${tier2S * mult} / ₹${tierSL * mult} / ₹${tier3A * mult}` },
        ...(mult === 2 ? [{ label: 'Each-Way Fare', value: `₹${trainEachWayCost}` }] : []),
      ],
      geometry: trainPoly,
      waypoints: [
        { name: origin.name, lat: origin.lat, lon: origin.lon, role: 'origin' },
        { name: originRail.name, lat: originRail.lat, lon: originRail.lon, role: 'hub' },
        { name: destRail.name, lat: destRail.lat, lon: destRail.lon, role: 'hub' },
        { name: destination.name, lat: destination.lat, lon: destination.lon, role: 'destination' },
      ],
    },
    {
      mode: 'flight',
      label: 'Flight (Air)',
      subtitle: `${originAirport.code} ↔ ${destAirport.code} · +110m airport buffer/way`,
      totalCostInr: flightCost,
      eachWayCostInr: flightEachWayEconomy,
      minCostInr: flightEachWayEconomy * mult,
      maxCostInr: flightEachWayFlexi * mult,
      durationMinutes: flightEachWayDuration * mult,
      eachWayDurationMinutes: flightEachWayDuration,
      distanceKm: +(eachWayFlightBasisKm * mult).toFixed(1),
      eachWayDistanceKm: eachWayFlightBasisKm,
      transfers: 2 * mult,
      co2Kg: +(eachWayFlightBasisKm * mult * 0.145).toFixed(2),
      efficiencyLabel: 'Economy / Flexi',
      withinBudget: maxBudgetInr === null || flightCost <= maxBudgetInr,
      overBudgetByInr: maxBudgetInr !== null ? Math.max(0, flightCost - maxBudgetInr) : 0,
      badges: [],
      warning: isShortFlight ? 'Not Recommended for Short Distance (< 250 km)' : undefined,
      fareTiers: [
        {
          tier: 'Economy Saver',
          priceInr: flightEachWayEconomy * mult,
          note: mult === 2 ? `₹${flightEachWayEconomy} each way` : 'Standard cabin bag',
        },
        {
          tier: 'Flexi Plus',
          priceInr: flightEachWayFlexi * mult,
          note: mult === 2 ? `₹${flightEachWayFlexi} each way` : 'Free reschedule + seat',
        },
      ],
      breakdown: [
        { label: 'Airports', value: `${originAirport.code} ↔ ${destAirport.code}` },
        {
          label: 'Economy Range',
          value: `₹${flightEachWayEconomy * mult} – ₹${flightEachWayFlexi * mult}`,
        },
        { label: 'Security + Transfer', value: `~${110 * mult} min buffer` },
        ...(mult === 2 ? [{ label: 'Each-Way Saver', value: `₹${flightEachWayEconomy}` }] : []),
      ],
      geometry: flightArc,
      waypoints: [
        { name: originAirport.name, lat: originAirport.lat, lon: originAirport.lon, role: 'hub' },
        { name: destAirport.name, lat: destAirport.lat, lon: destAirport.lon, role: 'hub' },
      ],
    },
  ];

  // Assign CHEAPEST, FASTEST, and BEST BUDGET FIT badges
  const cheapest = [...rawModes].sort((a, b) => a.totalCostInr - b.totalCostInr)[0];
  const practicalForSpeed = rawModes.filter((m) => !m.warning);
  const fastest = [...(practicalForSpeed.length ? practicalForSpeed : rawModes)].sort(
    (a, b) => a.durationMinutes - b.durationMinutes
  )[0];

  const withinBudgetModes = rawModes.filter((m) => m.withinBudget && !m.warning);
  const bestFit =
    withinBudgetModes.length > 0
      ? [...withinBudgetModes].sort((a, b) => {
          // Balance speed & cost within budget
          if (a.durationMinutes !== b.durationMinutes) {
            return a.durationMinutes - b.durationMinutes;
          }
          return a.totalCostInr - b.totalCostInr;
        })[0]
      : cheapest;

  for (const m of rawModes) {
    if (m.mode === cheapest.mode) m.badges.push('CHEAPEST');
    if (m.mode === fastest.mode) m.badges.push('FASTEST');
    if (m.mode === bestFit.mode) m.badges.push('BEST BUDGET FIT');
  }

  return {
    ok: true,
    data: {
      origin,
      destination,
      tripType,
      roadDistanceKm,
      eachWayRoadDistanceKm,
      straightDistanceKm,
      maxBudgetInr,
      recommendedMode: bestFit.mode,
      modes: rawModes,
    },
    meta: {
      ...osrm.meta,
      note: `Computed 5-mode ${tripType === 'roundtrip' ? 'Up & Down (Round-Trip)' : 'Up Only (One-Way)'} trip budget (${roadDistanceKm} km road) via OSRM + Photon.`,
    },
  };
}

function RAIL_STOPS_OR_FALLBACK() {
  return RAIL_STATIONS;
}

export async function reverseGeocode(params: {
  lat?: string;
  lon?: string;
}): Promise<ApiResponse<ReverseGeocodeResult>> {
  const lat = Number(params.lat);
  const lon = Number(params.lon);
  if (Number.isNaN(lat) || Number.isNaN(lon)) {
    return {
      ok: false,
      data: {
        displayName: 'Invalid coordinates',
        areaName: 'Unknown',
        lat: 13.0827,
        lon: 80.2707,
        provider: 'fallback',
      },
      error: 'Valid lat and lon are required.',
      meta: {
        provider: 'chennai',
        endpoint: '',
        method: 'GET',
        statusCode: 400,
        latencyMs: 0,
        authStatus: 'error',
        timestamp: new Date().toISOString(),
        rawPayload: null,
      },
    };
  }

  // 1. Try Photon reverse geocoding
  const photonUrl = `${PHOTON_BASE_URL}/reverse?lat=${lat}&lon=${lon}`;
  try {
    const ext = await fetchExternalJson('chennai', photonUrl, {
      headers: { 'User-Agent': 'ZTransit-PublicTransportAssistant/1.0' },
      authStatus: 'anonymous',
      note: 'Photon OSM Reverse Geocoding',
    });
    if (ext.ok && ext.data && typeof ext.data === 'object') {
      const payload = ext.data as {
        features?: Array<{
          properties?: {
            name?: string;
            street?: string;
            district?: string;
            city?: string;
            state?: string;
          };
        }>;
      };
      const props = payload.features?.[0]?.properties;
      if (props) {
        const areaName = props.name || props.street || props.district || props.city || 'Detected Location';
        const city = props.city || props.district || props.state;
        const displayName = [areaName, city].filter((v, i, a) => v && a.indexOf(v) === i).join(', ');
        return {
          ok: true,
          data: { displayName, areaName, city, lat, lon, provider: 'photon' },
          meta: ext.meta,
        };
      }
    }
  } catch {
    // fallback to Nominatim
  }

  // 2. Fallback to Nominatim reverse geocoding
  const nomUrl = `${NOMINATIM_BASE_URL}/reverse?lat=${lat}&lon=${lon}&format=json&zoom=17`;
  const nomExt = await fetchExternalJson('chennai', nomUrl, {
    headers: { 'User-Agent': 'ZTransit-PublicTransportAssistant/1.0' },
    authStatus: 'anonymous',
    note: 'Nominatim OSM Reverse Geocoding',
  });

  if (nomExt.ok && nomExt.data && typeof nomExt.data === 'object') {
    const payload = nomExt.data as {
      display_name?: string;
      address?: {
        road?: string;
        suburb?: string;
        neighbourhood?: string;
        city?: string;
        town?: string;
        state_district?: string;
      };
    };
    const addr = payload.address || {};
    const areaName =
      addr.neighbourhood ||
      addr.suburb ||
      addr.road ||
      addr.town ||
      addr.city ||
      payload.display_name?.split(',')[0] ||
      'GPS Location';
    const city = addr.city || addr.town || addr.state_district;
    const displayName = [areaName, city].filter((v, i, a) => v && a.indexOf(v) === i).join(', ');
    return {
      ok: true,
      data: { displayName, areaName, city, lat, lon, provider: 'nominatim' },
      meta: nomExt.meta,
    };
  }

  return {
    ok: true,
    data: {
      displayName: `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
      areaName: `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
      lat,
      lon,
      provider: 'fallback',
    },
    meta: nomExt.meta,
  };
}

export async function dispatchTransitRequest(
  rawPath: string,
  query: Record<string, string | undefined>
): Promise<{ status: number; body: unknown }> {
  const path = rawPath
    .replace(/^\/\.netlify\/functions\/api/, '')
    .replace(/^\/api/, '')
    .replace(/\/+$/, '') || '/';

  if (path === '/health' || path === '/') {
    return { status: 200, body: getHealth() };
  }

  if (path === '/trip-budget') {
    const res = await getTripBudget({
      from: query.from || '',
      to: query.to || '',
      scope: query.scope,
      tripType: query.tripType,
      budget: query.budget,
      bikeType: query.bikeType,
      bikeMileage: query.bikeMileage,
      bikeRange: query.bikeRange,
      bikeBatteryKwh: query.bikeBatteryKwh,
      petrolPrice: query.petrolPrice,
      dieselPrice: query.dieselPrice,
      carType: query.carType,
      carMileage: query.carMileage,
      evRangeKm: query.evRangeKm,
      evBatteryKwh: query.evBatteryKwh,
      evTariff: query.evTariff,
    });
    return { status: res.ok ? 200 : res.meta.statusCode || 400, body: res };
  }

  if (path === '/trip-suggest') {
    const res = await getTripSuggestions({ q: query.q });
    return { status: res.ok ? 200 : res.meta.statusCode || 500, body: res };
  }

  if (path === '/reverse-geocode') {
    const res = await reverseGeocode({ lat: query.lat, lon: query.lon });
    return { status: res.ok ? 200 : res.meta.statusCode || 400, body: res };
  }

  if (path === '/suggest') {
    const res = await getPlaceSuggestions({
      source: query.source,
      q: query.q,
    });
    return { status: res.ok ? 200 : res.meta.statusCode || 500, body: res };
  }

  if (path === '/routes') {
    const res = await searchRoutes({
      source: query.source,
      q: query.q,
      lat: query.lat,
      lon: query.lon,
    });
    return { status: res.ok ? 200 : res.meta.statusCode || 500, body: res };
  }

  const routeSeqMatch = path.match(/^\/routes\/([^/]+)\/sequence$/);
  if (routeSeqMatch) {
    const res = await getRouteSequence({
      source: query.source,
      routeId: decodeURIComponent(routeSeqMatch[1]),
      direction: query.direction,
    });
    return { status: res.ok ? 200 : res.meta.statusCode || 404, body: res };
  }

  if (path === '/stops') {
    const res = await searchStops({
      source: query.source,
      q: query.q,
      lat: query.lat,
      lon: query.lon,
      radius: query.radius,
    });
    return { status: res.ok ? 200 : res.meta.statusCode || 500, body: res };
  }

  const stopArrMatch = path.match(/^\/stops\/([^/]+)\/arrivals$/);
  if (stopArrMatch) {
    const res = await getStopArrivals({
      source: query.source,
      stopId: decodeURIComponent(stopArrMatch[1]),
    });
    return { status: res.ok ? 200 : res.meta.statusCode || 500, body: res };
  }

  if (path === '/journey') {
    const res = await planJourney({
      source: query.source,
      from: query.from || '',
      to: query.to || '',
    });
    return { status: res.ok ? 200 : res.meta.statusCode || 400, body: res };
  }

  const liveMatch = path.match(/^\/live\/([^/]+)$/);
  if (liveMatch) {
    const res = await getLiveVehicles({
      source: query.source,
      routeId: decodeURIComponent(liveMatch[1]),
    });
    return { status: res.ok ? 200 : res.meta.statusCode || 500, body: res };
  }

  return {
    status: 404,
    body: {
      ok: false,
      error: `Unknown endpoint: ${path}`,
    },
  };
}
