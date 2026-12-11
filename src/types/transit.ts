export type DataSource = 'chennai' | 'tfl';

export type AuthStatus = 'authenticated' | 'anonymous' | 'missing_key' | 'error';

export type ActiveTab = 'routes' | 'stops' | 'journey' | 'live';

export interface ApiMeta {
  provider: DataSource;
  endpoint: string;
  method: 'GET';
  statusCode: number;
  latencyMs: number;
  authStatus: AuthStatus;
  timestamp: string;
  rawPayload: unknown;
  note?: string;
}

export interface ApiResponse<T> {
  ok: boolean;
  data: T;
  meta: ApiMeta;
  error?: string;
  requiresApiKey?: boolean;
}

export interface TransitRoute {
  id: string;
  shortName: string;
  longName: string;
  mode: string;
  operator?: string;
  origin?: string;
  destination?: string;
  color?: string;
}

export interface TransitStop {
  id: string;
  name: string;
  lat: number;
  lon: number;
  stopLetter?: string;
  towards?: string;
  distanceMeters?: number;
  lines?: string[];
  sequence?: number;
}

export interface RouteDetails {
  routeId: string;
  routeName: string;
  direction: 'outbound' | 'inbound';
  stops: TransitStop[];
  /** Array of polylines, each point in [lat, lon] order for Leaflet */
  geometry: [number, number][][];
}

export interface StopArrival {
  id: string;
  lineId: string;
  lineName: string;
  destination: string;
  towards?: string;
  vehicleId?: string;
  etaSeconds: number;
  etaMinutes: number;
  expectedTime: string;
  isRealtime: boolean;
  platform?: string;
}

export interface JourneyLeg {
  durationMinutes: number;
  mode: string;
  lineName?: string;
  instruction: string;
  detailedInstruction?: string;
  fromName: string;
  toName: string;
  fromCoord?: [number, number];
  toCoord?: [number, number];
  /** Polyline coordinates in [lat, lon] order */
  geometry: [number, number][];
  stopsCount?: number;
}

export interface JourneyOption {
  id: string;
  durationMinutes: number;
  startTime: string;
  arrivalTime: string;
  legs: JourneyLeg[];
}

export interface LiveVehicle {
  id: string;
  vehicleId: string;
  lineId: string;
  lineName: string;
  destination: string;
  nextStopId: string;
  nextStopName: string;
  etaSeconds: number;
  lat: number;
  lon: number;
  bearing?: number;
  direction?: string;
  timestamp: string;
  isEstimatedPosition?: boolean;
}

export interface HealthStatus {
  status: 'ok';
  timestamp: string;
  providers: {
    chennai: {
      configured: boolean;
      mode: 'authenticated' | 'anonymous';
    };
    tfl: {
      configured: boolean;
      mode: 'authenticated' | 'anonymous';
    };
  };
}

export interface PlaceSuggestion {
  id: string;
  label: string;
  sublabel?: string;
  kind: 'stop' | 'place';
  lat?: number;
  lon?: number;
}
