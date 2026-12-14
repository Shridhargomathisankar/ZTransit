import type {
  ApiResponse,
  DataSource,
  HealthStatus,
  JourneyOption,
  LiveVehicle,
  PlaceSuggestion,
  ReverseGeocodeResult,
  RouteDetails,
  StopArrival,
  TransitRoute,
  TransitStop,
  TripBudgetResult,
} from '../types/transit.ts';

async function requestApi<T>(path: string): Promise<ApiResponse<T>> {
  const response = await fetch(path, {
    headers: { Accept: 'application/json' },
  });
  const payload = (await response.json()) as ApiResponse<T>;
  return payload;
}

export async function fetchHealth(): Promise<HealthStatus> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    throw new Error(`Health check failed (${res.status})`);
  }
  return (await res.json()) as HealthStatus;
}

export async function fetchRoutes(params: {
  source: DataSource;
  q?: string;
  lat?: number;
  lon?: number;
}): Promise<ApiResponse<TransitRoute[]>> {
  const qs = new URLSearchParams({ source: params.source });
  if (params.q) qs.set('q', params.q);
  if (params.lat !== undefined) qs.set('lat', String(params.lat));
  if (params.lon !== undefined) qs.set('lon', String(params.lon));
  return requestApi<TransitRoute[]>(`/api/routes?${qs.toString()}`);
}

export async function fetchRouteSequence(params: {
  source: DataSource;
  routeId: string;
  direction: 'outbound' | 'inbound';
}): Promise<ApiResponse<RouteDetails | null>> {
  const qs = new URLSearchParams({
    source: params.source,
    direction: params.direction,
  });
  return requestApi<RouteDetails | null>(
    `/api/routes/${encodeURIComponent(params.routeId)}/sequence?${qs.toString()}`
  );
}

export async function fetchStops(params: {
  source: DataSource;
  q?: string;
  lat?: number;
  lon?: number;
  radius?: number;
}): Promise<ApiResponse<TransitStop[]>> {
  const qs = new URLSearchParams({ source: params.source });
  if (params.q) qs.set('q', params.q);
  if (params.lat !== undefined) qs.set('lat', String(params.lat));
  if (params.lon !== undefined) qs.set('lon', String(params.lon));
  if (params.radius !== undefined) qs.set('radius', String(params.radius));
  return requestApi<TransitStop[]>(`/api/stops?${qs.toString()}`);
}

export async function fetchStopArrivals(params: {
  source: DataSource;
  stopId: string;
}): Promise<ApiResponse<StopArrival[]>> {
  const qs = new URLSearchParams({ source: params.source });
  return requestApi<StopArrival[]>(
    `/api/stops/${encodeURIComponent(params.stopId)}/arrivals?${qs.toString()}`
  );
}

export async function fetchJourneyPlan(params: {
  source: DataSource;
  from: string;
  to: string;
}): Promise<ApiResponse<JourneyOption[]>> {
  const qs = new URLSearchParams({
    source: params.source,
    from: params.from,
    to: params.to,
  });
  return requestApi<JourneyOption[]>(`/api/journey?${qs.toString()}`);
}

export async function fetchLiveVehicles(params: {
  source: DataSource;
  routeId: string;
}): Promise<ApiResponse<LiveVehicle[]>> {
  const qs = new URLSearchParams({ source: params.source });
  return requestApi<LiveVehicle[]>(
    `/api/live/${encodeURIComponent(params.routeId)}?${qs.toString()}`
  );
}

export async function fetchPlaceSuggestions(params: {
  source: DataSource;
  q: string;
  mode?: 'transit' | 'trip';
  signal?: AbortSignal;
}): Promise<ApiResponse<PlaceSuggestion[]>> {
  const endpoint = params.mode === 'trip' ? '/api/trip-suggest' : '/api/suggest';
  const qs = new URLSearchParams({ source: params.source, q: params.q });
  const response = await fetch(`${endpoint}?${qs.toString()}`, {
    headers: { Accept: 'application/json' },
    signal: params.signal,
  });
  return (await response.json()) as ApiResponse<PlaceSuggestion[]>;
}

export async function fetchTripBudget(params: {
  from: string;
  to: string;
  scope?: 'urban' | 'panindia';
  tripType: 'oneway' | 'roundtrip';
  budget?: number | null;
  bikeType: 'petrol' | 'ev';
  bikeMileage: number;
  bikeRange: number;
  bikeBatteryKwh: number;
  petrolPrice: number;
  dieselPrice: number;
  carType: 'petrol' | 'diesel' | 'ev';
  carMileage: number;
  evRangeKm: number;
  evBatteryKwh: number;
  evTariff: number;
}): Promise<ApiResponse<TripBudgetResult | null>> {
  const qs = new URLSearchParams({
    from: params.from,
    to: params.to,
    scope: params.scope || 'panindia',
    tripType: params.tripType,
    bikeType: params.bikeType,
    bikeMileage: String(params.bikeMileage),
    bikeRange: String(params.bikeRange),
    bikeBatteryKwh: String(params.bikeBatteryKwh),
    petrolPrice: String(params.petrolPrice),
    dieselPrice: String(params.dieselPrice),
    carType: params.carType,
    carMileage: String(params.carMileage),
    evRangeKm: String(params.evRangeKm),
    evBatteryKwh: String(params.evBatteryKwh),
    evTariff: String(params.evTariff),
  });
  if (params.budget !== undefined && params.budget !== null && params.budget > 0) {
    qs.set('budget', String(params.budget));
  }
  return requestApi<TripBudgetResult | null>(`/api/trip-budget?${qs.toString()}`);
}

export async function fetchReverseGeocode(params: {
  lat: number;
  lon: number;
}): Promise<ApiResponse<ReverseGeocodeResult>> {
  const qs = new URLSearchParams({
    lat: String(params.lat),
    lon: String(params.lon),
  });
  return requestApi<ReverseGeocodeResult>(`/api/reverse-geocode?${qs.toString()}`);
}
