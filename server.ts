import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  handleContent,
  handleGrowth,
  handleHealth,
  handleIslamic,
  handleSeo,
} from './server/handlers.ts';
import { handleShortsStory } from './server/shortsHandler.ts';
import { handleVideoSeo } from './server/videoSeoHandler.ts';
import { handleVoiceover } from './server/voiceoverHandler.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

// Ensure static media assets (images & HD videos) always carry CORS headers for Canvas/MP4 export
app.use((req, res, next) => {
  if (
    req.path.startsWith('/assets/') ||
    req.path.startsWith('/videos/') ||
    req.path.startsWith('/media/') ||
    req.path.startsWith('/src/assets/')
  ) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  }
  next();
});

// Always return valid JSON for malformed JSON bodies on /api/*
app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (req.path.startsWith('/api/')) {
    res.status(400).json({ error: 'Invalid JSON request body.' });
    return;
  }
  next(err);
});

app.get('/api/health', (_req, res) => {
  const result = handleHealth();
  res.status(result.status).json(result.body);
});

app.post('/api/seo', async (req, res) => {
  const result = await handleSeo(req.body);
  res.status(result.status).json(result.body);
});

app.post('/api/content', async (req, res) => {
  const result = await handleContent(req.body);
  res.status(result.status).json(result.body);
});

app.post('/api/growth', async (req, res) => {
  const result = await handleGrowth(req.body);
  res.status(result.status).json(result.body);
});

app.post('/api/islamic', async (req, res) => {
  const result = await handleIslamic(req.body);
  res.status(result.status).json(result.body);
});

app.post('/api/shorts-story', async (req, res) => {
  const result = await handleShortsStory(req.body);
  res.status(result.status).json(result.body);
});

app.post('/api/video-seo', async (req, res) => {
  const result = await handleVideoSeo(req.body);
  res.status(result.status).json(result.body);
});

app.post('/api/voiceover', async (req, res) => {
  const result = await handleVoiceover(req.body);
  res.status(result.status).json(result.body);
});

// Strict JSON 404 fallback for any unknown /api/* path (never return HTML for /api/*)
app.all('/api/*', (req, res) => {
  res.status(404).json({
    error: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
});

// Strict JSON 500 fallback for any uncaught Express error on /api/*
app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (req.path.startsWith('/api/')) {
    console.error('Unhandled /api error:', err);
    res.status(500).json({
      error: 'Internal server error while processing API request.',
    });
    return;
  }
  next(err);
});

const NO_WS_VITE_CLIENT_SHIM = `
const sheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
export function updateStyle(id, content) {
  if (!("document" in globalThis)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
  }
  sheetsMap.delete(id);
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    decline: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return \`\${pathname}?\${queryToInject}\${search ? "&" + search.slice(1) : ""}\${hash || ""}\`;
}
export class ErrorOverlay {}
`;

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // Prevent Vite 8's default /@vite/client from opening a WebSocket when HMR is disabled
    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(NO_WS_VITE_CLIENT_SHIM);
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SUPER YOUTUBE STUDIO server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
