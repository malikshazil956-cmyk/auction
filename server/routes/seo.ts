import { Router, Request, Response } from 'express';
import { query } from '../db/index';

const router = Router();

router.get('/sitemap.xml', async (req: Request, res: Response) => {
  try {
    const protocol = req.protocol || 'http';
    const host = req.get('host') || 'localhost:3000';
    const baseUrl = `${protocol}://${host}`;

    const activeLots = await query<{ id: string; updated_at: string }>(
      `SELECT id, updated_at FROM auction_lots WHERE status = 'active' ORDER BY auction_closing_time ASC`
    );

    const staticPages = [
      { url: `${baseUrl}/`, priority: '1.0', changefreq: 'daily' },
      { url: `${baseUrl}/inventory`, priority: '0.9', changefreq: 'hourly' },
      { url: `${baseUrl}/calculator`, priority: '0.8', changefreq: 'monthly' },
      { url: `${baseUrl}/login`, priority: '0.5', changefreq: 'monthly' },
      { url: `${baseUrl}/register`, priority: '0.5', changefreq: 'monthly' }
    ];

    const todayIso = new Date().toISOString().split('T')[0];

    const staticXml = staticPages
      .map(
        (page) => `  <url>
    <loc>${page.url}</loc>
    <lastmod>${todayIso}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`
      )
      .join('\n');

    const lotsXml = activeLots
      .map((lot) => {
        const lastmod = lot.updated_at ? lot.updated_at.split('T')[0] : todayIso;
        return `  <url>
    <loc>${baseUrl}/lot/${lot.id}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>`;
      })
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticXml}
${lotsXml}
</urlset>`;

    res.header('Content-Type', 'application/xml');
    res.send(xml);
  } catch (err: any) {
    res.status(500).send(`<!-- Error generating sitemap: ${err.message} -->`);
  }
});

router.get('/robots.txt', (req: Request, res: Response) => {
  const protocol = req.protocol || 'http';
  const host = req.get('host') || 'localhost:3000';
  const baseUrl = `${protocol}://${host}`;

  const robots = `User-agent: *
Allow: /
Allow: /inventory
Allow: /lot/
Allow: /calculator
Allow: /login
Allow: /register
Disallow: /admin
Disallow: /admin/
Disallow: /invoices
Disallow: /deposits
Disallow: /bids
Disallow: /shipments
Disallow: /watchlist
Disallow: /notifications
Disallow: /api/

Sitemap: ${baseUrl}/sitemap.xml
`;

  res.header('Content-Type', 'text/plain');
  res.send(robots);
});

export default router;
