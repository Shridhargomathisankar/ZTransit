import fs from 'node:fs';
import { dispatchTransitRequest } from '../shared/transitService.ts';
import { handler } from '../netlify/functions/api.ts';

async function main() {
  // 1. Validate Postman JSON
  const postman = JSON.parse(
    fs.readFileSync(new URL('../postman/ZTransit.postman_collection.json', import.meta.url), 'utf8')
  );
  console.log('Postman folders:', postman.item.length, '| schema:', postman.info.schema);

  // 2. Test all endpoints
  const endpoints: Array<[string, Record<string, string>]> = [
    ['/api/health', {}],
    ['/api/suggest', { source: 'chennai', q: 'Anna' }],
    ['/api/trip-suggest', { q: 'Jaipur' }],
    ['/api/reverse-geocode', { lat: '12.9249', lon: '80.1275' }],
    ['/api/trip-budget', { from: 'Guindy', to: 'T. Nagar', scope: 'urban', tripType: 'oneway' }],
    ['/api/trip-budget', { from: 'Tambaram', to: 'T. Nagar', tripType: 'oneway', budget: '150', bikeType: 'ev' }],
    ['/api/trip-budget', { from: 'Chennai Central', to: 'Bengaluru', tripType: 'roundtrip', budget: '1500' }],
    ['/api/trip-budget', { from: 'Mumbai', to: 'Goa', tripType: 'roundtrip', budget: '3500', bikeType: 'ev', carType: 'ev' }],
    ['/api/routes', { source: 'chennai' }],
    ['/api/routes/21G/sequence', { source: 'chennai', direction: 'outbound' }],
    ['/api/stops', { source: 'chennai', q: 'Anna Nagar' }],
    ['/api/stops/mtc-tambaram/arrivals', { source: 'chennai' }],
    ['/api/journey', { source: 'chennai', from: 'Tambaram', to: 'T. Nagar' }],
    ['/api/live/21G', { source: 'chennai' }],
    ['/api/routes', { source: 'tfl', q: '24' }],
    ['/api/routes/24/sequence', { source: 'tfl', direction: 'outbound' }],
    ['/api/stops/490013766E/arrivals', { source: 'tfl' }],
    ['/api/journey', { source: 'tfl', from: 'Trafalgar Square', to: 'Waterloo Station' }],
    ['/api/live/24', { source: 'tfl' }],
  ];

  let failures = 0;
  for (const [path, query] of endpoints) {
    const res = await dispatchTransitRequest(path, query);
    const b = res.body as Record<string, unknown>;
    const data = b.data as unknown;
    const meta = b.meta as { statusCode?: number; latencyMs?: number } | undefined;

    if (path === '/api/trip-budget' && data && typeof data === 'object') {
      const tb = data as {
        origin?: { name: string };
        destination?: { name: string };
        roadDistanceKm?: number;
        modes?: Array<{ mode: string; subtitle: string; totalCostInr: number }>;
      };
      const bike = tb.modes?.find((m) => m.mode === 'bike');
      console.log(
        `${path} (${tb.origin?.name} -> ${tb.destination?.name}) -> HTTP ${res.status} | road: ${tb.roadDistanceKm}km | bike: ${bike?.subtitle} ₹${bike?.totalCostInr}`
      );
      if ((tb.roadDistanceKm ?? 0) < 5) {
        console.error('ERROR: Unexpectedly short distance!', tb.origin, tb.destination);
        failures++;
      }
    } else {
      const count = Array.isArray(data)
        ? data.length
        : data && typeof data === 'object' && 'stops' in data
          ? (data as { stops: unknown[] }).stops.length
          : (b.status ?? 'ok');

      console.log(
        `${path} (${query.source || query.q || 'core'}) -> HTTP ${res.status} | ok: ${b.ok ?? true} | count/status: ${count} | meta: ${meta?.statusCode ?? '-'} ${meta?.latencyMs ?? '-'}ms`
      );
    }

    if (res.status !== 200) {
      failures++;
    }
  }

  // 3. Test Netlify Function handler signature
  const nfRes = await handler(
    {
      httpMethod: 'GET',
      path: '/.netlify/functions/api/routes/21G/sequence',
      queryStringParameters: { source: 'chennai', direction: 'inbound' },
    } as Parameters<typeof handler>[0],
    {} as Parameters<typeof handler>[1]
  );

  const nfBody = JSON.parse(nfRes?.body || '{}') as {
    data?: { stops?: unknown[]; geometry?: Array<unknown[]> };
  };
  console.log(
    `Netlify handler -> HTTP ${nfRes?.statusCode} | stops: ${nfBody.data?.stops?.length ?? 0} | polyline pts: ${nfBody.data?.geometry?.[0]?.length ?? 0}`
  );

  if (!nfRes || nfRes.statusCode !== 200 || failures > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
