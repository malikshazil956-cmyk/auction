import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

import { getDb, saveDb } from './server/db/index';
import { securityHeadersMiddleware } from './server/middleware/securityHeaders';

import authRoutes from './server/routes/auth';
import adminRoutes from './server/routes/admin';
import lotsRoutes from './server/routes/lots';
import bidsRoutes from './server/routes/bids';
import depositsRoutes from './server/routes/deposits';
import invoicesRoutes from './server/routes/invoices';
import shippingRoutes from './server/routes/shipping';
import calculatorRoutes from './server/routes/calculator';
import watchlistRoutes from './server/routes/watchlist';
import integrationsRoutes from './server/routes/integrations';
import notificationsRoutes from './server/routes/notifications';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  // Initialize SQL Database
  await getDb();
  console.log('[Database] SQL engine initialized and synchronized.');

  // Core middleware
  app.use(securityHeadersMiddleware);
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(cookieParser());

  // Mount API endpoints
  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/lots', lotsRoutes);
  app.use('/api/bids', bidsRoutes);
  app.use('/api/deposits', depositsRoutes);
  app.use('/api/invoices', invoicesRoutes);
  app.use('/api/shipping', shippingRoutes);
  app.use('/api/calculator', calculatorRoutes);
  app.use('/api/watchlist', watchlistRoutes);
  app.use('/api/integrations', integrationsRoutes);
  app.use('/api/notifications', notificationsRoutes);

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'healthy',
      time: new Date().toISOString(),
      service: 'Japan Auto Auction B2B Portal'
    });
  });

  // Frontend integration: Vite middleware in dev or static files in production
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] Japanese Vehicle Auction Portal running at http://0.0.0.0:${PORT}`);
  });

  // Graceful shutdown
  const shutdown = () => {
    console.log('[Server] Gracefully shutting down...');
    saveDb();
    server.close(() => {
      console.log('[Server] Process closed cleanly.');
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});
