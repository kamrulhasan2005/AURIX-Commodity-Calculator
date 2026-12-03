import { defineConfig, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import {
  fetchBajusPrices,
  fetchMarketChart,
  type ChartAsset,
  type ChartRange,
} from './src/utils/bajus.mjs';
import { generateCloudAiReply } from './src/utils/aiServer.mjs';

function bajusApiPlugin(): Plugin {
  const attachMiddleware = (middlewares: Connect.Server) => {
    middlewares.use('/api/bajus-price', async (req, res) => {
      try {
        const rawUrl = (req as { url?: string }).url ?? '';
        const force = rawUrl.includes('force=1');
        const data = await fetchBajusPrices(force);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(data));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to fetch BAJUS prices';
        res.statusCode = 502;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: message }));
      }
    });

    middlewares.use('/api/market-chart', async (req, res) => {
      try {
        const rawUrl = (req as { url?: string }).url ?? '';
        const queryPart = rawUrl.split('?')[1] ?? '';
        const params = new Map(
          queryPart
            .split('&')
            .filter(Boolean)
            .map((pair) => {
              const [k, v = ''] = pair.split('=');
              return [decodeURIComponent(k), decodeURIComponent(v)];
            })
        );
        const rawMetal = params.get('metal');
        const metal: ChartAsset =
          rawMetal === 'silver' ? 'silver' : rawMetal === 'oil' ? 'oil' : 'gold';
        const rawRange = params.get('range') ?? '1d';
        const range: ChartRange =
          rawRange === '5d' || rawRange === '1mo' || rawRange === '6mo' || rawRange === '1y'
            ? rawRange
            : '1d';
        const data = await fetchMarketChart(metal, range);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(data));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to fetch market chart';
        res.statusCode = 502;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: message }));
      }
    });

    middlewares.use('/api/ai-chat', async (req, res) => {
      const nodeReq = req as {
        method?: string;
        on?: (event: string, cb: (arg?: unknown) => void) => void;
      };
      if (nodeReq.method !== 'POST') {
        res.statusCode = 405;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Method not allowed' }));
        return;
      }
      try {
        const rawBody = await new Promise<string>((resolve, reject) => {
          const chunks: string[] = [];
          nodeReq.on?.('data', (chunk) => {
            chunks.push(typeof chunk === 'string' ? chunk : String(chunk ?? ''));
          });
          nodeReq.on?.('end', () => resolve(chunks.join('')));
          nodeReq.on?.('error', (err) => reject(err));
        });
        const body = rawBody ? JSON.parse(rawBody) : {};
        const result = await generateCloudAiReply(body);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(result));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'AI request failed';
        res.statusCode = 502;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ configured: true, error: message }));
      }
    });
  };

  return {
    name: 'bajus-api-middleware',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    bajusApiPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/aurix-logo.jpg', 'icons/aurix-icon-192.png', 'icons/aurix-icon-512.png'],
      manifest: {
        name: 'AURIX Commodity Calculator',
        short_name: 'AURIX Commodity Calculator',
        description:
          'Offline-first Commodity Price, Gold, Silver & Crude Oil Calculator, Bangladesh Weight Converter, and Stock Manager.',
        theme_color: '#0A0A0C',
        background_color: '#0A0A0C',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/icons/aurix-icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/aurix-icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,jpg,svg,woff2}'],
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
    }),
  ],
});
