import { Router, Request, Response } from 'express';
import { query } from '../db/index';

const router = Router();

router.get('/sitemap.xml', async (req: Request, res: Response) => {
  try {
    const protocol = req.protocol || 'http';
    const host = req.get('host') || 'localhost:3000';
    const baseUrl = `${protocol}://${host}`;

    const activeLots = await query<any>(
      `SELECT id, make, model, year, lot_number, grade, photos_json, updated_at FROM auction_lots WHERE status = 'active' ORDER BY auction_closing_time ASC`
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
        let photos: string[] = [];
        try {
          photos = JSON.parse(lot.photos_json || '[]');
        } catch {
          photos = [];
        }

        const imagesXml = photos
          .slice(0, 5)
          .map(
            (photoUrl) => `    <image:image>
      <image:loc>${escapeXml(photoUrl)}</image:loc>
      <image:title>${escapeXml(`${lot.year} ${lot.make} ${lot.model} - Lot #${lot.lot_number}`)}</image:title>
    </image:image>`
          )
          .join('\n');

        return `  <url>
    <loc>${baseUrl}/lot/${lot.id}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
${imagesXml}
  </url>`;
      })
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${staticXml}
${lotsXml}
</urlset>`;

    res.header('Content-Type', 'application/xml');
    res.send(xml);
  } catch (err: any) {
    res.status(500).send(`<!-- Error generating sitemap: ${err.message} -->`);
  }
});

router.get(['/feed.xml', '/rss.xml'], async (req: Request, res: Response) => {
  try {
    const protocol = req.protocol || 'http';
    const host = req.get('host') || 'localhost:3000';
    const baseUrl = `${protocol}://${host}`;

    const activeLots = await query<any>(
      `SELECT id, lot_number, auction_house, auction_date, make, model, year, grade, mileage_km, engine_cc, transmission, chassis_code, starting_price_jpy, photos_json, updated_at
       FROM auction_lots
       WHERE status = 'active'
       ORDER BY auction_closing_time ASC
       LIMIT 50`
    );

    const nowRss = new Date().toUTCString();

    const itemsXml = activeLots.map((lot) => {
      let photos: string[] = [];
      try {
        photos = JSON.parse(lot.photos_json || '[]');
      } catch {
        photos = [];
      }
      const mainPhoto = photos[0] || `${baseUrl}/api/og/lot/${lot.id}`;
      const pubDate = lot.updated_at ? new Date(lot.updated_at).toUTCString() : nowRss;

      return `    <item>
      <title>${escapeXml(`${lot.year} ${lot.make} ${lot.model} - Grade ${lot.grade} (Lot #${lot.lot_number})`)}</title>
      <link>${baseUrl}/lot/${lot.id}</link>
      <guid isPermaLink="true">${baseUrl}/lot/${lot.id}</guid>
      <pubDate>${pubDate}</pubDate>
      <description><![CDATA[
        <p><strong>${lot.year} ${lot.make} ${lot.model}</strong></p>
        <p>Lot #${lot.lot_number} @ ${lot.auction_house} | Inspector Grade ${lot.grade}</p>
        <p>Chassis: ${lot.chassis_code} | Mileage: ${lot.mileage_km.toLocaleString()} km | Engine: ${lot.engine_cc} cc | Transmission: ${lot.transmission}</p>
        <p>Starting Bid: ¥${lot.starting_price_jpy.toLocaleString()} JPY</p>
        ${mainPhoto ? `<p><img src="${mainPhoto}" alt="${lot.year} ${lot.make} ${lot.model}" /></p>` : ''}
      ]]></description>
      ${mainPhoto ? `<media:content url="${escapeXml(mainPhoto)}" medium="image" />` : ''}
    </item>`;
    }).join('\n');

    const rssXml = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Japan Auto Auction Live Vehicle Export Feed</title>
    <link>${baseUrl}/inventory</link>
    <description>Live Japanese vehicle auction feed with official inspector grades, photos, specifications, and starting bids JPY.</description>
    <language>en-us</language>
    <pubDate>${nowRss}</pubDate>
${itemsXml}
  </channel>
</rss>`;

    res.header('Content-Type', 'application/xml');
    res.send(rssXml);
  } catch (err: any) {
    res.status(500).send(`<!-- Error generating RSS feed: ${err.message} -->`);
  }
});

router.get('/google-shopping.xml', async (req: Request, res: Response) => {
  try {
    const protocol = req.protocol || 'http';
    const host = req.get('host') || 'localhost:3000';
    const baseUrl = `${protocol}://${host}`;

    const activeLots = await query<any>(
      `SELECT id, lot_number, auction_house, auction_date, make, model, year, grade, mileage_km, engine_cc, transmission, chassis_code, starting_price_jpy, photos_json
       FROM auction_lots
       WHERE status = 'active'
       ORDER BY auction_closing_time ASC`
    );

    const itemsXml = activeLots.map((lot) => {
      let photos: string[] = [];
      try {
        photos = JSON.parse(lot.photos_json || '[]');
      } catch {
        photos = [];
      }
      const mainPhoto = photos[0] || `${baseUrl}/api/og/lot/${lot.id}`;

      return `    <item>
      <g:id>${lot.id}</g:id>
      <g:title>${escapeXml(`${lot.year} ${lot.make} ${lot.model} (Lot #${lot.lot_number}, Grade ${lot.grade})`)}</g:title>
      <g:description>${escapeXml(`Grade ${lot.grade} ${lot.year} ${lot.make} ${lot.model} at ${lot.auction_house}. Chassis ${lot.chassis_code}, ${lot.mileage_km.toLocaleString()} km. Direct Japanese auction export.`)}</g:description>
      <g:link>${baseUrl}/lot/${lot.id}</g:link>
      <g:image_link>${escapeXml(mainPhoto)}</g:image_link>
      <g:price>${lot.starting_price_jpy} JPY</g:price>
      <g:availability>in_stock</g:availability>
      <g:condition>used</g:condition>
      <g:brand>${escapeXml(lot.make)}</g:brand>
      <g:mpn>${escapeXml(lot.chassis_code)}</g:mpn>
      <g:google_product_category>Vehicles &amp; Parts &gt; Vehicles &gt; Motor Vehicles &gt; Cars</g:google_product_category>
    </item>`;
    }).join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Japan Auto Auction B2B Google Shopping Product Feed</title>
    <link>${baseUrl}/inventory</link>
    <description>Google Merchant Center vehicle inventory feed for Japanese auto export.</description>
${itemsXml}
  </channel>
</rss>`;

    res.header('Content-Type', 'application/xml');
    res.send(xml);
  } catch (err: any) {
    res.status(500).send(`<!-- Error generating Google Shopping feed: ${err.message} -->`);
  }
});

router.get('/api/og/lot/:id', async (req: Request, res: Response) => {
  try {
    const lot = await query<any>('SELECT * FROM auction_lots WHERE id = ?', [req.params.id]);
    const l = lot && lot.length > 0 ? lot[0] : null;

    const make = l ? l.make : 'TOKYO GLOBAL';
    const model = l ? `${l.year} ${l.model}` : 'AUTO EXPORT';
    const lotNum = l ? `LOT #${l.lot_number}` : 'JAPAN AUCTION';
    const grade = l ? `GRADE ${l.grade}` : 'JDM EXPORT';
    const price = l ? `¥${l.starting_price_jpy.toLocaleString()} JPY` : 'DIRECT BIDDING';

    const svg = `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#020617"/>
  <rect x="30" y="30" width="1140" height="570" rx="24" fill="#0f172a" stroke="#1e293b" stroke-width="4"/>
  <circle cx="1000" cy="120" r="180" fill="#f59e0b" opacity="0.08"/>

  <rect x="80" y="80" width="180" height="40" rx="8" fill="#f59e0b"/>
  <text x="170" y="106" font-family="sans-serif" font-weight="900" font-size="16" fill="#020617" text-anchor="middle" letter-spacing="2">TOKYO GLOBAL</text>

  <rect x="280" y="80" width="140" height="40" rx="8" fill="#020617" stroke="#f59e0b" stroke-width="2"/>
  <text x="350" y="106" font-family="sans-serif" font-weight="800" font-size="15" fill="#f59e0b" text-anchor="middle" letter-spacing="1">${lotNum}</text>

  <rect x="435" y="80" width="140" height="40" rx="8" fill="#065f46" stroke="#10b981" stroke-width="2"/>
  <text x="505" y="106" font-family="sans-serif" font-weight="800" font-size="15" fill="#34d399" text-anchor="middle" letter-spacing="1">${grade}</text>

  <text x="80" y="220" font-family="sans-serif" font-weight="900" font-size="52" fill="#f8fafc" letter-spacing="-1">${make}</text>
  <text x="80" y="295" font-family="sans-serif" font-weight="900" font-size="64" fill="#f59e0b" letter-spacing="-2">${model}</text>

  <rect x="80" y="380" width="1040" height="150" rx="16" fill="#020617" stroke="#334155" stroke-width="2"/>
  <text x="120" y="430" font-family="monospace" font-size="18" fill="#94a3b8">STARTING AUCTION BID:</text>
  <text x="120" y="490" font-family="monospace" font-weight="900" font-size="48" fill="#34d399">${price}</text>

  <text x="1080" y="490" font-family="sans-serif" font-weight="700" font-size="20" fill="#94a3b8" text-anchor="end">Official Inspection Dossier &amp; Landed Cost Calculator</text>
</svg>`;

    res.header('Content-Type', 'image/svg+xml');
    res.send(svg);
  } catch {
    res.status(500).send('<svg></svg>');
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
Allow: /feed.xml
Allow: /rss.xml
Allow: /google-shopping.xml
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

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export default router;
