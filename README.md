# ZTransit – Public Transport Assistant

A full-stack public transport web application defaulting to **Chennai (MTC)** (powered by **OSRM Public Routing API** + optional **Transitland v2 REST API**) with a one-click switcher to **TfL Live Telemetry** (**Transport for London Unified API**), an interactive **Leaflet.js** map (OpenStreetMap / Esri Clean Light / OpenTopoMap), **Live API Inspector**, **Postman v2.1 Collection**, and **1-click Netlify deployment**.

---

## Features

- **Chennai MTC Default + TfL Live Switcher (`Chennai MTC` | `TfL Live Telemetry`)**: Both modes work immediately out-of-the-box with zero required API keys (`200 OK`).
- **Watermark-Free Leaflet Map**: Switch between **Street Map** (OpenStreetMap), **Clean Light** (Esri World Light Gray), and **OpenTopoMap**.
- **Route Explorer**: Browse Chennai MTC routes (`21G`, `27B`, `29C`, `M70`, `570`) or London bus lines (`24`, `11`, `38`, `73`), flip Outbound/Inbound directions, inspect ordered stops, and render road-snapped polylines.
- **Stop Schedules**: Search stops (e.g. `Tambaram`, `T. Nagar`, `Guindy`, or London stops) or use browser Geolocation to view upcoming arrivals.
- **Journey Planner**: Compute multi-leg itineraries (e.g. `Tambaram → T. Nagar` or `Trafalgar Square → Waterloo Station`) with walking + bus/rail segments and road-snapped geometry.
- **Live Bus Tracker**: Auto-polls every 15 seconds to track active buses along the route corridor, with a one-click banner to inspect real-time TfL GPS telemetry.
- **Live API Inspector**: Collapsible drawer showing exact third-party endpoints called, auth status, HTTP status code, latency (`ms`), and raw JSON payloads.

---

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Optional environment variables** (copy `.env.example` to `.env`):
   ```bash
   cp .env.example .env
   ```
   - `TFL_APP_KEY`: Optional (TfL Unified API works anonymously out-of-the-box).
   - `TRANSITLAND_API_KEY`: Optional (enables Transitland v2 queries in Chennai mode; OSRM works anonymously).
   - `PORT`: Local Express API proxy port (default `5000`).

3. **Run local full-stack development**:
   ```bash
   npm run dev
   ```

4. **Verify build and live API endpoints**:
   ```bash
   npm run build
   npm run test:api
   ```

---

## 1-Click Netlify Deployment

ZTransit ships with `netlify.toml` so the frontend (`dist/`) and backend proxy (`netlify/functions/api.ts`) deploy together on one Netlify URL:
- Build command: `npm run build`
- Publish directory: `dist`
- Functions directory: `netlify/functions`
- Redirects `/api/*` → `/.netlify/functions/api/:splat`

---

## Postman Collection & Documentation

- Postman Collection: [postman/ZTransit.postman_collection.json](postman/ZTransit.postman_collection.json)
- API Integration Guide: [docs/API_INTEGRATION.md](docs/API_INTEGRATION.md)
