import type { Handler } from '@netlify/functions';
import { dispatchTransitRequest } from '../../shared/transitService.ts';

const CORS_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: CORS_HEADERS,
      body: '',
    };
  }

  try {
    const query: Record<string, string | undefined> = {};
    if (event.queryStringParameters) {
      for (const [k, v] of Object.entries(event.queryStringParameters)) {
        query[k] = v;
      }
    }

    const result = await dispatchTransitRequest(event.path || '/health', query);

    return {
      statusCode: result.status,
      headers: CORS_HEADERS,
      body: JSON.stringify(result.body),
    };
  } catch (err) {
    console.error('[ZTransit Netlify Function Error]', err);
    return {
      statusCode: 500,
      headers: CORS_HEADERS,
      body: JSON.stringify({
        ok: false,
        error: err instanceof Error ? err.message : 'Internal server error',
      }),
    };
  }
};
