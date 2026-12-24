import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { apiRouter } from './server/apiRouter.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

async function startServer(): Promise<void> {
  const app = express();

  // Support JSON and URL-encoded bodies for API requests
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Mount native TypeScript API Router
  app.use('/api', apiRouter);

  // Serve favicon.ico explicitly so Vite dev middleware never intercepts it with a 404
  app.get('/favicon.ico', (_req, res) => {
    res.type('image/x-icon').sendFile(path.join(__dirname, 'public', 'favicon.ico'));
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (isProd) {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[AffectSignal] Server listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    server.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('[AffectSignal] Failed to start server:', err);
  process.exit(1);
});
