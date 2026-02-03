import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { readFileSync } from 'fs'
import { resolve } from 'path'

/** Parse .env.local manually to get KV credentials */
function loadDotEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  try {
    const content = readFileSync(resolve(__dirname, '.env.local'), 'utf-8');
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq);
      let val = trimmed.slice(eq + 1);
      // Strip surrounding quotes
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      env[key] = val;
    }
  } catch {
    // .env.local doesn't exist — env vars should come from process.env in production
  }
  return env;
}

/**
 * Vite plugin that handles /api/presets requests during development
 * so we don't need `vercel dev`. In production, the Vercel serverless
 * function in api/presets.ts handles these requests instead.
 */
function presetsApiPlugin(env: Record<string, string>): Plugin {
  let redisModule: typeof import('@upstash/redis') | null = null;
  let redis: import('@upstash/redis').Redis | null = null;

  return {
    name: 'presets-api',
    configureServer(server) {
      server.middlewares.use('/api/presets', async (req, res) => {
        try {
          // Lazy-init Redis client
          if (!redis) {
            redisModule = await import('@upstash/redis');
            redis = new redisModule.Redis({
              url: env.KV_REST_API_URL,
              token: env.KV_REST_API_TOKEN,
            });
          }

          const url = new URL(req.url || '/', `http://${req.headers.host}`);
          const sketchId = url.searchParams.get('sketchId');

          const key = (id: string) => `presets:${id}`;

          if (req.method === 'GET') {
            if (!sketchId) { res.statusCode = 400; res.end(JSON.stringify({ error: 'sketchId required' })); return; }
            const presets = (await redis.get<Record<string, unknown>>(key(sketchId))) || {};
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ presets }));
            return;
          }

          if (req.method === 'POST') {
            const body = await new Promise<string>((resolve) => {
              let data = '';
              req.on('data', (chunk: Buffer) => { data += chunk; });
              req.on('end', () => resolve(data));
            });
            const { sketchId: sid, name, settings } = JSON.parse(body);
            if (!sid || !name || !settings) { res.statusCode = 400; res.end(JSON.stringify({ error: 'sketchId, name, and settings required' })); return; }
            const presets = (await redis.get<Record<string, unknown>>(key(sid))) || {};
            presets[name] = settings;
            await redis.set(key(sid), presets);
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true }));
            return;
          }

          if (req.method === 'DELETE') {
            const name = url.searchParams.get('name');
            if (!sketchId || !name) { res.statusCode = 400; res.end(JSON.stringify({ error: 'sketchId and name required' })); return; }
            const presets = (await redis.get<Record<string, unknown>>(key(sketchId))) || {};
            delete presets[name];
            await redis.set(key(sketchId), presets);
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true }));
            return;
          }

          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Method not allowed' }));
        } catch (err) {
          console.error('Presets API dev error:', err);
          res.statusCode = 500;
          res.end(JSON.stringify({ error: 'Internal server error' }));
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), presetsApiPlugin(loadDotEnv())],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          mui: ['@mui/material', '@mui/icons-material', '@emotion/react', '@emotion/styled'],
          p5: ['p5', 'quicksettings'],
        },
      },
    },
  },
})
