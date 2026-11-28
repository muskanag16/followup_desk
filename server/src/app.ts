import compression from 'compression';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { mcpRouter } from './mcp/http.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { apiRateLimit } from './middleware/rate-limit.js';
import { apiRouter } from './routes/index.js';

// Same relative location from src/ (tsx) and dist/ (compiled).
const webDist = fileURLToPath(new URL('../../web/dist', import.meta.url));

function serveWebApp(app: Express) {
  if (!existsSync(webDist)) {
    console.warn(`Web build not found at ${webDist}; only the API and MCP endpoint will be served.`);
    return;
  }

  app.use(express.static(webDist, { index: false, maxAge: '1h' }));

  // Client-side routing: any other GET that wants HTML gets the SPA shell.
  // API, MCP and .well-known paths fall through to a proper 404 instead.
  app.get(/^\/(?!api\/|api$|mcp|\.well-known).*/, (req, res, next) => {
    if (!req.accepts('html')) return next();
    res.sendFile(path.join(webDist, 'index.html'));
  });
}

export function createApp(): Express {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(compression());
  app.use(express.json({ limit: '100kb' }));

  if (config.corsOrigin) {
    app.use('/api', cors({ origin: config.corsOrigin.split(',').map((origin) => origin.trim()) }));
  }

  app.use('/api', apiRateLimit, apiRouter);
  app.use('/mcp', mcpRouter);

  serveWebApp(app);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
