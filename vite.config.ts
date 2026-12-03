import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

function syncGodotPublicAssets() {
  try {
    const root = __dirname;
    const godotSprites = path.resolve(root, 'godot/assets/sprites');
    const pubSprites = path.resolve(root, 'public/sprites');
    if (fs.existsSync(godotSprites)) {
      fs.mkdirSync(pubSprites, { recursive: true });
      for (const file of fs.readdirSync(godotSprites)) {
        if (file.endsWith('-sheet.png')) {
          const src = path.resolve(godotSprites, file);
          const dst = path.resolve(pubSprites, file);
          if (!fs.existsSync(dst)) fs.copyFileSync(src, dst);
        }
      }
      const sanderSrc = path.resolve(pubSprites, 'sander-sheet.png');
      const swimDst = path.resolve(pubSprites, 'sander-swim.png');
      if (fs.existsSync(sanderSrc) && !fs.existsSync(swimDst)) {
        fs.copyFileSync(sanderSrc, swimDst);
      }
    }
    const godotUi = path.resolve(root, 'godot/assets/ui');
    const pubPortraits = path.resolve(root, 'public/portraits');
    if (fs.existsSync(godotUi)) {
      fs.mkdirSync(pubPortraits, { recursive: true });
      for (const file of fs.readdirSync(godotUi)) {
        if (file.startsWith('portrait_') && file.endsWith('.png')) {
          const id = file.replace(/^portrait_/, '');
          const src = path.resolve(godotUi, file);
          const dst = path.resolve(pubPortraits, id);
          if (!fs.existsSync(dst)) fs.copyFileSync(src, dst);
        }
      }
    }
  } catch (err) {
    console.warn('[vite] syncGodotPublicAssets:', err);
  }
}

export default defineConfig(() => {
  syncGodotPublicAssets();
  const selfDestroyingSwCode = `
self.addEventListener('install', () => {
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .then(() => self.registration.unregister())
      .then(() => self.clients.matchAll({ type: 'window' }))
      .then((clients) => {
        for (const client of clients) {
          if ('navigate' in client) client.navigate(client.url);
        }
      })
  );
});
`;

  return {
    base: './',
    plugins: [
      {
        name: 'kill-stale-dev-sw',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const url = req.url || '';
            if (url.startsWith('/dev-sw.js') || url.startsWith('/sw.js') || url.startsWith('/@vite-plugin-pwa/')) {
              res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
              res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
              if (url.startsWith('/@vite-plugin-pwa/')) {
                res.end('export default function registerDevSW() {}\n');
              } else {
                res.end(selfDestroyingSwCode);
              }
              return;
            }
            next();
          });
        },
      },
      VitePWA({
        registerType: 'autoUpdate',
        selfDestroying: true,
        includeAssets: ['logo.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png'],
        manifest: {
          id: '/',
          name: 'Sanderverse: Aventuras Monte Roraima',
          short_name: 'Sanderverse',
          description: 'Aventura narrativa 3D pelos tepuis da Venezuela — Canaima, Salto Ángel e Monte Roraima.',
          theme_color: '#120a07',
          background_color: '#0d0806',
          display: 'standalone',
          orientation: 'any',
          scope: './',
          start_url: './',
          lang: 'es',
          categories: ['games', 'adventure'],
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
            },
            {
              src: 'pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      target: 'es2022',
      chunkSizeWarningLimit: 1500,
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
