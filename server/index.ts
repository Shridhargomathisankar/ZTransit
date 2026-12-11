import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { dispatchTransitRequest } from '../shared/transitService.ts';

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(cors());
app.use(express.json());

app.use('/api', async (req, res) => {
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  try {
    const query: Record<string, string | undefined> = {};
    for (const [k, v] of Object.entries(req.query)) {
      query[k] = typeof v === 'string' ? v : Array.isArray(v) ? String(v[0]) : undefined;
    }
    const result = await dispatchTransitRequest(req.path, query);
    res.status(result.status).json(result.body);
  } catch (err) {
    console.error('[ZTransit API Error]', err);
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Internal server error',
    });
  }
});

app.listen(PORT, () => {
  console.log(`ZTransit API proxy listening on http://localhost:${PORT}`);
});
