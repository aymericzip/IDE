import preact from '@preact/preset-vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/** Serves the `/api` routes of `server.ts` in development. */
const apiDevPlugin = (): Plugin => ({
  name: 'api-dev-server',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const isRepo = req.url?.startsWith('/api/repo/');
      if (!req.url || !(isRepo || req.url.startsWith('/api/og'))) {
        return next();
      }

      try {
        const handleRequest = isRepo
          ? (await import('./server/repo/repoHandler')).handleRepoRequest
          : (await import('./server/og/ogHandler')).handleOgRequest;
        const host = req.headers.host ?? 'localhost:5173';
        const protocol = req.headers['x-forwarded-proto'] ?? 'http';
        const requestUrl = new URL(req.url, `${protocol}://${host}`);

        const webReq = new Request(requestUrl.toString(), {
          method: req.method,
          headers: req.headers as Record<string, string>,
        });

        const webRes = await handleRequest(webReq);

        res.statusCode = webRes.status;
        webRes.headers.forEach((val, key) => {
          res.setHeader(key, val);
        });

        if (req.method === 'HEAD' || !webRes.body) {
          res.end();
          return;
        }

        const buf = await webRes.arrayBuffer();
        res.end(Buffer.from(buf));
      } catch (e) {
        console.error('Error handling /api in dev:', e);
        next();
      }
    });
  },
});

const securityHeaders = {
  // Enforce GitHub-only sources and iframe constraints. Kept in step with the
  // production policy in server.ts, with two deliberate relaxations: the inline
  // script hashes are computed from the built index.html and so cannot be known
  // here, and Vite's dev client needs `'unsafe-inline'` and `'unsafe-eval'`
  // that production does not.
  'Content-Security-Policy': [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'none'",
    "connect-src 'self' https://api.github.com https://raw.githubusercontent.com https://data.jsdelivr.com https://cdn.jsdelivr.net",
    "frame-ancestors 'self' https://intlayer.org https://*.intlayer.org https://intlayer.cn https://*.intlayer.cn",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    "img-src 'self' data: https://raw.githubusercontent.com https://avatars.githubusercontent.com",
    "worker-src 'self' blob:",
  ].join('; '),
};

export default defineConfig(({ command }) => ({
  plugins: [
    preact(),
    tailwindcss(),
    apiDevPlugin(),
    ...(command === 'build'
      ? [
          VitePWA({
            registerType: 'autoUpdate',
            injectRegister: 'auto',
            manifest: false, // Uses public/manifest.json
            workbox: {
              // Only what the first screen needs. The editor, the grammars and
              // the icons are cached as they are used: precaching them made
              // every new visitor download the whole build in the background.
              globPatterns: [
                'index.html',
                'fonts/*.woff2',
                'assets/{index,Workspace,vendor-core,vendor-ui}-*.{js,css}',
              ],
              runtimeCaching: [
                {
                  // Cache on-demand file/folder icon SVGs
                  urlPattern: ({ url }) => url.pathname.startsWith('/icons/'),
                  handler: 'CacheFirst',
                  options: {
                    cacheName: 'ide-icons-cache',
                    expiration: {
                      maxEntries: 600,
                      maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
                    },
                  },
                },
                {
                  // Content-hashed chunks: editor, grammars and worker
                  urlPattern: ({ url }) => url.pathname.startsWith('/assets/'),
                  handler: 'CacheFirst',
                  options: {
                    cacheName: 'ide-assets-cache',
                    expiration: {
                      maxEntries: 100,
                      maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
                    },
                  },
                },
                {
                  // Repo trees and file contents, from this server
                  urlPattern: ({ sameOrigin, url }) =>
                    sameOrigin && url.pathname.startsWith('/api/repo/'),
                  handler: 'StaleWhileRevalidate',
                  options: {
                    cacheName: 'repo-content-cache',
                    expiration: {
                      maxEntries: 500,
                      maxAgeSeconds: 7 * 24 * 60 * 60, // 7 days
                    },
                    cacheableResponse: { statuses: [200] },
                  },
                },
                {
                  // The same from jsdelivr, when this server cannot answer
                  urlPattern:
                    /^https:\/\/(cdn\.jsdelivr\.net|data\.jsdelivr\.com)\/.*/i,
                  handler: 'StaleWhileRevalidate',
                  options: {
                    cacheName: 'jsdelivr-cdn-cache',
                    expiration: {
                      maxEntries: 500,
                      maxAgeSeconds: 7 * 24 * 60 * 60, // 7 days
                    },
                    cacheableResponse: {
                      statuses: [0, 200],
                    },
                  },
                },
                {
                  // Raw GitHub contents and user avatars
                  urlPattern:
                    /^https:\/\/(raw|avatars)\.githubusercontent\.com\/.*/i,
                  handler: 'CacheFirst',
                  options: {
                    cacheName: 'github-content-cache',
                    expiration: {
                      maxEntries: 250,
                      maxAgeSeconds: 7 * 24 * 60 * 60, // 7 days
                    },
                    cacheableResponse: {
                      statuses: [0, 200],
                    },
                  },
                },
              ],
            },
          }),
        ]
      : []),
  ],
  build: {
    target: 'es2022',
    modulePreload: { polyfill: false },
    assetsInlineLimit: 4096,
    rollupOptions: {
      // react-resizable-panels feature-detects React 19.2's `Activity`, which
      // preact/compat lacks; it falls back to "keep-mounted" at runtime.
      onLog(level, log, handler) {
        if (
          log.code === 'IMPORT_IS_UNDEFINED' &&
          log.message.includes('Activity') &&
          log.id?.includes('react-resizable-panels')
        ) {
          return;
        }
        handler(level, log);
      },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            // Grammars, themes and the engine keep their own on-demand chunks.
            if (id.includes('shiki')) return;
            if (id.includes('monaco-editor')) return 'vendor-monaco';
            if (
              id.includes('dockview') ||
              id.includes('@base-ui') ||
              id.includes('cmdk') ||
              id.includes('lucide-react') ||
              id.includes('react-resizable-panels') ||
              id.includes('sonner')
            ) {
              return 'vendor-ui';
            }
            if (
              id.includes('preact') ||
              id.includes('jotai') ||
              id.includes('@tanstack/react-hotkeys')
            ) {
              return 'vendor-core';
            }
          }
        },
      },
    },
  },
  server: {
    headers: {
      ...securityHeaders,
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Clear-Site-Data': '"cache"',
    },
  },
  preview: {
    allowedHosts: true,
    headers: securityHeaders,
  },
}));
