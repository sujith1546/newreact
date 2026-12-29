import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import ts from 'typescript';
import path from 'node:path';

const SKIP_DEV_TAGS = new Set([
  'html', 'head', 'body', 'meta', 'link', 'script', 'style', 'title', 'noscript',
]);

const APP_VERSION = String(
  process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 8) || Date.now().toString(36)
);

/** Emits dist/version.json on every production build so clients detect deploys immediately */
function appVersionPlugin() {
  return {
    name: 'app-version-json',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({
          version: APP_VERSION,
          builtAt: new Date().toISOString(),
        }),
      });
    },
  };
}

/** Dev-only AST plugin injecting data-dev-src="src/...:line" for exact AI Inspector mapping */
function devSourceTagPlugin() {
  let rootDir = process.cwd();
  return {
    name: 'dev-source-tag',
    apply: 'serve',
    enforce: 'pre',
    configResolved(config) {
      rootDir = config.root || process.cwd();
    },
    transform(code, id) {
      const cleanId = id.split('?')[0];
      if (!/\.(jsx|tsx)$/.test(cleanId)) return null;
      if (cleanId.includes('node_modules')) return null;

      const relPath = path.relative(rootDir, cleanId).replace(/\\/g, '/');
      if (!relPath.startsWith('src/')) return null;

      const kind = cleanId.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.JSX;
      const sf = ts.createSourceFile(cleanId, code, ts.ScriptTarget.Latest, true, kind);
      const insertions = [];

      const visit = (node) => {
        if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
          const tagName = node.tagName.getText(sf);
          if (/^[a-z][a-z0-9-]*$/.test(tagName) && !SKIP_DEV_TAGS.has(tagName)) {
            const hasAttr = node.attributes.properties.some(
              (prop) => ts.isJsxAttribute(prop) && prop.name.getText(sf) === 'data-dev-src'
            );
            if (!hasAttr) {
              const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
              insertions.push({
                pos: node.tagName.getEnd(),
                text: ` data-dev-src="${relPath}:${line + 1}"`,
              });
            }
          }
        }
        ts.forEachChild(node, visit);
      };

      visit(sf);
      if (!insertions.length) return null;

      let out = code;
      for (let i = insertions.length - 1; i >= 0; i -= 1) {
        const { pos, text } = insertions[i];
        out = out.slice(0, pos) + text + out.slice(pos);
      }
      return { code: out, map: null };
    },
  };
}

/** Security headers injected on every dev server response */
function securityHeadersPlugin() {
  return {
    name: 'security-headers',
    configureServer(server) {
      server.middlewares.use((_req, res, next) => {
        // Explicitly remove X-Frame-Options in dev mode to allow iframe/IDE previews
        res.removeHeader('X-Frame-Options');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        res.setHeader('Permissions-Policy', 'camera=(), microphone=(), payment=(), usb=(), geolocation=(self)');
        res.setHeader('X-XSS-Protection', '1; mode=block');
        next();
      });
    },
  };
}

function localApiDevPlugin() {
  return {
    name: 'local-api-dev-handler',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url || '';
        if (!url.startsWith('/api/')) return next();

        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-portfolio-session');

        if (!res.status) {
          res.status = function(code) {
            this.statusCode = code;
            return this;
          };
        }
        if (!res.json) {
          res.json = function(data) {
            this.setHeader('Content-Type', 'application/json');
            return this.end(JSON.stringify(data));
          };
        }

        if (req.method === 'OPTIONS') {
          res.statusCode = 200;
          return res.end();
        }

        if (url.startsWith('/api/geo')) {
          res.setHeader('Content-Type', 'application/json');
          try {
            const geoModule = await import('./api/geo.js');
            return await geoModule.default(req, res);
          } catch {
            res.statusCode = 200;
            return res.end(JSON.stringify({
              success: true,
              country: 'India',
              region: 'Asia-South',
              lat: 20.5937,
              lng: 78.9629,
              referrerBucket: 'direct',
              deviceType: 'desktop',
              isBot: false
            }));
          }
        }

        if (url.startsWith('/api/chat')) {
          const buffers = [];
          for await (const chunk of req) {
            buffers.push(chunk);
          }
          const rawBody = Buffer.concat(buffers).toString('utf-8');
          try {
            req.body = rawBody ? JSON.parse(rawBody) : {};
          } catch {
            req.body = {};
          }

          try {
            const chatModule = await import('./api/chat.js');
            return await chatModule.default(req, res);
          } catch (err) {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/event-stream');
            res.setHeader('Cache-Control', 'no-cache');
            res.setHeader('Connection', 'keep-alive');
            
            const fallbackText = "👋 Hi! I'm **Sujith's AI Assistant**. I see you are testing locally! Ask me about my **Skills**, **Projects**, or **Education**.";
            res.write(`data: ${JSON.stringify({ type: 'token', token: fallbackText })}\n\n`);
            res.write(`data: [DONE]\n\n`);
            return res.end();
          }
        }

        if (url.startsWith('/api/admin-ai')) {
          const buffers = [];
          for await (const chunk of req) {
            buffers.push(chunk);
          }
          const rawBody = Buffer.concat(buffers).toString('utf-8');
          try {
            req.body = rawBody ? JSON.parse(rawBody) : {};
          } catch {
            req.body = {};
          }
          res.setHeader('Content-Type', 'application/json');
          try {
            const mod = await import('./api/admin-ai.js');
            return await mod.default(req, res);
          } catch (err) {
            res.statusCode = 500;
            return res.end(JSON.stringify({ error: err?.message || 'Admin AI proxy failed' }));
          }
        }

        if (url.startsWith('/api/contact')) {
          const buffers = [];
          for await (const chunk of req) {
            buffers.push(chunk);
          }
          const rawBody = Buffer.concat(buffers).toString('utf-8');
          try {
            req.body = rawBody ? JSON.parse(rawBody) : {};
          } catch {
            req.body = {};
          }

          res.setHeader('Content-Type', 'application/json');
          try {
            const contactModule = await import('./api/contact.js');
            return await contactModule.default(req, res);
          } catch {
            res.statusCode = 200;
            return res.end(JSON.stringify({ success: true, message: 'Local dev test submission succeeded' }));
          }
        }

        if (url.startsWith('/api/send-otp')) {
          const buffers = [];
          for await (const chunk of req) {
            buffers.push(chunk);
          }
          const rawBody = Buffer.concat(buffers).toString('utf-8');
          try {
            req.body = rawBody ? JSON.parse(rawBody) : {};
          } catch {
            req.body = {};
          }

          res.setHeader('Content-Type', 'application/json');
          try {
            const sendOtpModule = await import('./api/send-otp.js');
            return await sendOtpModule.default(req, res);
          } catch (err) {
            res.statusCode = 500;
            return res.end(JSON.stringify({ error: 'Local OTP dispatch failed: ' + err.message }));
          }
        }

        if (url.startsWith('/api/verify-otp')) {
          const buffers = [];
          for await (const chunk of req) {
            buffers.push(chunk);
          }
          const rawBody = Buffer.concat(buffers).toString('utf-8');
          try {
            req.body = rawBody ? JSON.parse(rawBody) : {};
          } catch {
            req.body = {};
          }

          res.setHeader('Content-Type', 'application/json');
          try {
            const verifyOtpModule = await import('./api/verify-otp.js');
            return await verifyOtpModule.default(req, res);
          } catch (err) {
            res.statusCode = 500;
            return res.end(JSON.stringify({ error: 'Local OTP verification failed: ' + err.message }));
          }
        }

        if (url.startsWith('/api/login-alert')) {
          const buffers = [];
          for await (const chunk of req) {
            buffers.push(chunk);
          }
          const rawBody = Buffer.concat(buffers).toString('utf-8');
          try {
            req.body = rawBody ? JSON.parse(rawBody) : {};
          } catch {
            req.body = {};
          }

          res.setHeader('Content-Type', 'application/json');
          try {
            const alertModule = await import('./api/login-alert.js');
            return await alertModule.default(req, res);
          } catch (err) {
            res.statusCode = 200;
            return res.end(JSON.stringify({ ok: true, devFallback: true }));
          }
        }

        next();
      });
    }
  };
}

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
  },
  plugins: [
    devSourceTagPlugin(),
    securityHeadersPlugin(),
    localApiDevPlugin(),
    appVersionPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeManifestIcons: false,
      devOptions: {
        enabled: false
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        navigateFallback: '/index.html',
        maximumFileSizeToCacheInBytes: 2 * 1024 * 1024, // Keep mobile precache crisp & lean
        globPatterns: ['**/*.{js,css,html,ico,svg,avif,webp}'],
        globIgnores: ['**/Admin*', '**/pdf-*', '**/charts-*', '**/IMG_0322.*', '**/version.json'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/.*(supabase|api).*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24 // 1 day
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|avif)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'image-cache',
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 30 // 30 days
              }
            }
          }
        ]
      },
      manifest: {
        name: 'Sujith Thota Portfolio',
        short_name: 'Sujith',
        description: 'Portfolio of Sujith Thota - Full Stack Dev & Data Science',
        theme_color: '#0b0d10',
        background_color: '#0b0d10',
        display: 'standalone',
        start_url: '/',
        orientation: 'portrait',
        icons: [
          {
            src: '/icons/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/icons/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: '/icons/maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      }
    })
  ],

  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor',
              priority: 40,
              test: /[\\/]node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|@remix-run)[\\/]/,
            },
            {
              name: 'motion',
              priority: 30,
              test: /[\\/]node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/,
            },
            {
              name: 'icons',
              priority: 25,
              test: /[\\/]node_modules[\\/](lucide-react|react-icons|@tabler[\\/]icons)[\\/]/,
            },
            {
              name: 'supabase',
              priority: 20,
              test: /[\\/]node_modules[\\/]@supabase[\\/]/,
            },
            {
              name: 'charts',
              priority: 10,
              test: /[\\/]node_modules[\\/](recharts|d3-|victory-vendor)[\\/]/,
            },
            {
              name: 'pdf',
              priority: 10,
              test: /[\\/]node_modules[\\/](react-pdf|pdfjs-dist)[\\/]/,
            },
            {
              name: 'globe',
              priority: 10,
              test: /[\\/]node_modules[\\/]cobe[\\/]/,
            },
          ],
        },
      },
    },
  }
});
