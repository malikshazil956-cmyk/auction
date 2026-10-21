import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'path';
import fs from 'fs';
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
import seoRoutes from './server/routes/seo';

import {
  getLotSeoData,
  getInventorySeoData,
  getCalculatorSeoData,
  getDefaultSeoData,
  injectSeoIntoHtml
} from './server/services/seo';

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

  // Frontend HTML request SEO interceptor helper
  const handlePageHtmlRequest = async (req: express.Request, res: express.Response, rawIndexHtml: string, transformFn?: (url: string, html: string) => Promise<string>) => {
    try {
      const protocol = req.protocol || 'http';
      const host = req.get('host') || `localhost:${PORT}`;
      const baseUrl = `${protocol}://${host}`;
      const pathName = req.path;

      let seoData;
      if (pathName.startsWith('/lot/') || pathName.startsWith('/lots/')) {
        const parts = pathName.split('/');
        const lotId = parts[2];
        if (lotId) {
          seoData = await getLotSeoData(lotId, baseUrl);
        }
      } else if (pathName === '/inventory') {
        seoData = getInventorySeoData(baseUrl);
      } else if (pathName === '/calculator') {
        seoData = getCalculatorSeoData(baseUrl);
      }

      if (!seoData) {
        seoData = getDefaultSeoData(baseUrl);
      }

      let template = rawIndexHtml;
      if (transformFn) {
        template = await transformFn(req.originalUrl, rawIndexHtml);
      }

      const finalHtml = injectSeoIntoHtml(template, seoData);
      res.status(200).set({ 'Content-Type': 'text/html' }).send(finalHtml);
    } catch (err: any) {
      console.error('[SEO Interceptor] Error injecting meta tags:', err);
      res.status(200).set({ 'Content-Type': 'text/html' }).send(rawIndexHtml);
    }
  };

  // Frontend integration: Vite middleware in dev or static files in production
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    // Dynamic XML Sitemap, RSS, Google Merchant & Robots.txt routes
    app.use('/', seoRoutes);

    // Intercept HTML page navigation in development for dynamic SEO meta injection
    app.use(async (req, res, next) => {
      if (req.method !== 'GET') return next();
      if (req.path.startsWith('/api')) return next();

      const acceptsHtml = req.headers.accept && req.headers.accept.includes('text/html');
      if ((acceptsHtml || req.path === '/' || req.path.startsWith('/lot') || req.path === '/inventory' || req.path === '/calculator') && !req.path.includes('.')) {
        const indexPath = path.resolve(__dirname, 'index.html');
        if (fs.existsSync(indexPath)) {
          const rawHtml = fs.readFileSync(indexPath, 'utf-8');
          return handlePageHtmlRequest(req, res, rawHtml, (url, html) => vite.transformIndexHtml(url, html));
        }
      }
      next();
    });

    app.use(vite.middlewares);
  } else {
    // Dynamic XML Sitemap, RSS, Google Merchant & Robots.txt routes
    app.use('/', seoRoutes);

    const distPath = path.resolve(__dirname, 'dist');
    const indexPath = path.resolve(distPath, 'index.html');

    app.use(express.static(distPath, { index: false }));
    app.get('*', async (req, res) => {
      if (fs.existsSync(indexPath)) {
        const rawHtml = fs.readFileSync(indexPath, 'utf-8');
        return handlePageHtmlRequest(req, res, rawHtml);
      }
      res.sendFile(indexPath);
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
