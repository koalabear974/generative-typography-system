import { Redis } from '@upstash/redis';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const redis = new Redis({
  url: process.env.KV_REST_API_URL!,
  token: process.env.KV_REST_API_TOKEN!,
});

function key(sketchId: string) {
  return `presets:${sketchId}`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method === 'GET') {
      const sketchId = req.query.sketchId as string;
      if (!sketchId) return res.status(400).json({ error: 'sketchId required' });

      const presets = (await redis.get<Record<string, unknown>>(key(sketchId))) || {};
      return res.json({ presets });
    }

    if (req.method === 'POST') {
      const { sketchId, name, settings } = req.body;
      if (!sketchId || !name || !settings) {
        return res.status(400).json({ error: 'sketchId, name, and settings required' });
      }

      const presets = (await redis.get<Record<string, unknown>>(key(sketchId))) || {};
      presets[name] = settings;
      await redis.set(key(sketchId), presets);
      return res.json({ ok: true });
    }

    if (req.method === 'DELETE') {
      const sketchId = req.query.sketchId as string;
      const name = req.query.name as string;
      if (!sketchId || !name) return res.status(400).json({ error: 'sketchId and name required' });

      const presets = (await redis.get<Record<string, unknown>>(key(sketchId))) || {};
      delete presets[name];
      await redis.set(key(sketchId), presets);
      return res.json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Presets API error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
