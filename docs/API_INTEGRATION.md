# ZTransit – API Integration & Architecture Guide

## 1. Architecture Overview

ZTransit uses a **shared TypeScript backend service** ([shared/transitService.ts](../shared/transitService.ts)) consumed identically by two runtime adapters:

1. **Local Development (`server/index.ts`)**: Express server on port `5000` proxying `/api/*` requests during `npm run dev` (Vite dev server proxies `/api` to `http://localhost:5000`).
2. **Netlify Production (`netlify/functions/api.ts`)**: Serverless Netlify Function mapped transparently via `netlify.toml`:
   ```toml
   [[redirects]]
     from = "/api/*"
     to = "/.netlify/functions/api/:splat"
     status = 200
     force = true
   ```

Both modes (**Chennai MTC** default + **TfL Live Telemetry**) work out-of-the-box with zero required API keys and return HTTP `200 OK` responses wrapped with an `ApiMeta` envelope (`endpoint`, `statusCode`, `latencyMs`, `authStatus`, `rawPayload`) displayed in the **Live API Inspector**.

---

## 2. Third-Party Transit API Comparison (Free vs. Paid)

| Feature | Chennai MTC (OSRM + Optional Transitland v2) | Transport for London (TfL) Unified API |
| :--- | :--- | :--- |
| **Coverage** | Chennai Metropolitan Transport Corporation corridors (`21G`, `27B`, `29C`, `M70`, `570`) + road-snapped OpenStreetMap network | Greater London (Bus, Tube, DLR, Overground, Elizabeth Line, River) |
| **Base URL** | `https://router.project-osrm.org` (+ `https://transit.land/api/v2/rest` when `TRANSITLAND_API_KEY` is provided) | `https://api.tfl.gov.uk` |
| **Free Tier** | **OSRM:** Free & Anonymous (no API key required) · **Transitland:** Free hobbyist `apikey` tier | **Free & Anonymous** (no API key required, ~50 req/min); free `app_key` increases limits (~500 req/min) |
| **Paid / Commercial Tiers** | Self-hosted OSRM or Transitland Professional/Enterprise plans | Open Data licence (enterprise SLA via registration) |
| **Route Geometry** | Real road-snapped GeoJSON polylines via OSRM `/route/v1/driving/{coords}?overview=full&geometries=geojson` | GeoJSON `[lon, lat]` rings in `lineStrings` (`GET /Line/{id}/Route/Sequence/{dir}`) |
| **Journey Planning** | Real road-snapped multi-leg Chennai MTC itineraries via OSRM + Nominatim | Native multi-modal routing (`GET /Journey/JourneyResults/{from}/to/{to}`) with automatic HTTP 300 disambiguation |
| **Live Vehicle Telemetry** | Corridor-interpolated MTC fleet simulation along OSRM road geometry | Native real-time GPS arrival predictions (`GET /Line/{id}/Arrivals`, `GET /StopPoint/{id}/Arrivals`) |

---

## 3. Unified ZTransit Proxy Endpoints

| Proxy Route | Query Params | Chennai MTC (`source=chennai`) | TfL Live Telemetry (`source=tfl`) |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | — | Reports `chennai` & `tfl` provider readiness | Reports `chennai` & `tfl` provider readiness |
| `GET /api/routes` | `source`, `q`, `lat`, `lon` | Chennai MTC route catalog + OSRM/Transitland ping | `GET /Line/Mode/bus` |
| `GET /api/routes/:routeId/sequence` | `source`, `direction` | Ordered Chennai stops + OSRM `/route/v1/driving` road geometry | `GET /Line/{id}/Route/Sequence/{dir}` |
| `GET /api/stops` | `source`, `q`, `lat`, `lon`, `radius` | Chennai bus stop search + Haversine distance + OSRM/Transitland ping | `GET /StopPoint/Search/{q}` or `GET /StopPoint?lat=&lon=` |
| `GET /api/stops/:stopId/arrivals` | `source` | Chennai MTC headway schedule + OSRM node verification | `GET /StopPoint/{id}/Arrivals` |
| `GET /api/journey` | `source`, `from`, `to` | Chennai place/Nominatim lookup + OSRM multi-leg road geometry | `GET /Journey/JourneyResults/{from}/to/{to}` |
| `GET /api/live/:routeId` | `source` | MTC vehicles advancing along OSRM corridor | `GET /Line/{id}/Arrivals` joined with `Route/Sequence/all` coordinates |

---

## 4. Map Tile Providers (Watermark-Free)

`src/components/TransitMap.tsx` provides three watermark-free Leaflet tile layers:
1. **Street Map (Default)**: `https://tile.openstreetmap.org/{z}/{x}/{y}.png`
2. **Clean Light**: `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`
3. **OpenTopoMap**: `https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png`
