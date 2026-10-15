import { Router, Response } from 'express';
import { query, queryOne, run } from '../db/index';
import { AuthenticatedRequest, authenticateToken, requireApprovedClientOrAdmin, requireAdmin } from '../middleware/auth';
import { createAuditLog } from '../services/audit';

import jwt from 'jsonwebtoken';
import { AuthenticatedUser } from '../middleware/auth';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'japan-auto-auction-portal-secure-key-2026';

// Middleware to extract token optionally if provided
async function optionalAuth(req: AuthenticatedRequest, res: Response, next: () => void) {
  let token = req.cookies?.auth_token;
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  }
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string };
    const user = await queryOne<AuthenticatedUser>(
      'SELECT id, email, role, status, full_name, company_name, country FROM users WHERE id = ?',
      [decoded.id]
    );
    if (user) {
      req.user = user;
      req.token = token;
    }
  } catch {
    // Ignore invalid optional token
  }
  next();
}

router.use(optionalAuth);

// List inventory with filters, search, sorting and pagination
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      make,
      model,
      auctionHouse,
      grade,
      minYear,
      maxYear,
      minMileage,
      maxMileage,
      minPrice,
      maxPrice,
      auctionDate,
      status = 'active',
      sortBy = 'closing_time',
      sortOrder = 'asc',
      page = 1,
      limit = 20,
      search
    } = req.query;

    const allowedPageSizes = [20, 50, 100];
    const pageSize = allowedPageSizes.includes(Number(limit)) ? Number(limit) : 20;
    const pageNum = Math.max(1, Number(page) || 1);
    const offset = (pageNum - 1) * pageSize;

    let whereClause = 'WHERE 1=1';
    const params: any[] = [];

    if (status && status !== 'all') {
      whereClause += ' AND status = ?';
      params.push(status);
    }

    if (make && typeof make === 'string') {
      whereClause += ' AND make = ?';
      params.push(make.toUpperCase());
    }

    if (model && typeof model === 'string') {
      whereClause += ' AND model = ?';
      params.push(model.toUpperCase());
    }

    if (auctionHouse && typeof auctionHouse === 'string') {
      whereClause += ' AND auction_house = ?';
      params.push(auctionHouse);
    }

    if (grade && typeof grade === 'string') {
      whereClause += ' AND grade = ?';
      params.push(grade);
    }

    if (minYear) {
      whereClause += ' AND year >= ?';
      params.push(Number(minYear));
    }
    if (maxYear) {
      whereClause += ' AND year <= ?';
      params.push(Number(maxYear));
    }

    if (minMileage) {
      whereClause += ' AND mileage_km >= ?';
      params.push(Number(minMileage));
    }
    if (maxMileage) {
      whereClause += ' AND mileage_km <= ?';
      params.push(Number(maxMileage));
    }

    if (minPrice) {
      whereClause += ' AND starting_price_jpy >= ?';
      params.push(Number(minPrice));
    }
    if (maxPrice) {
      whereClause += ' AND starting_price_jpy <= ?';
      params.push(Number(maxPrice));
    }

    if (auctionDate && typeof auctionDate === 'string') {
      whereClause += ' AND auction_date = ?';
      params.push(auctionDate);
    }

    if (search && typeof search === 'string') {
      whereClause += ' AND (make LIKE ? OR model LIKE ? OR lot_number LIKE ? OR chassis_code LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }

    // Sort order
    let orderClause = 'ORDER BY auction_closing_time ASC';
    const dir = String(sortOrder).toLowerCase() === 'desc' ? 'DESC' : 'ASC';
    if (sortBy === 'price') {
      orderClause = `ORDER BY starting_price_jpy ${dir}`;
    } else if (sortBy === 'date') {
      orderClause = `ORDER BY auction_date ${dir}, auction_closing_time ${dir}`;
    } else if (sortBy === 'mileage') {
      orderClause = `ORDER BY mileage_km ${dir}`;
    } else if (sortBy === 'year') {
      orderClause = `ORDER BY year ${dir}`;
    }

    // Count query
    const countRow = await queryOne<{ count: number }>(
      `SELECT COUNT(*) as count FROM auction_lots ${whereClause}`,
      params
    );
    const totalCount = countRow?.count || 0;

    // Data query
    const lotsSql = `
      SELECT id, source_feed, external_lot_id, lot_number, auction_house, auction_date,
             auction_closing_time, status, make, model, year, grade, mileage_km,
             transmission, engine_cc, chassis_code, starting_price_jpy, sold_price_jpy,
             auction_sheet_url, translation_status, photos_json, shaken_expiry
      FROM auction_lots
      ${whereClause}
      ${orderClause}
      LIMIT ? OFFSET ?
    `;
    const lots = await query<any>(lotsSql, [...params, pageSize, offset]);

    // Parse photos JSON and attach market average stats for each lot
    const parsedLots = await Promise.all(
      lots.map(async (lot) => {
        let photos: string[] = [];
        try {
          photos = JSON.parse(lot.photos_json || '[]');
        } catch {
          photos = [];
        }

        // Calculate market average from verified historical sold prices for this model/year range
        const historicalStat = await queryOne<{ avg_price: number | null; count: number }>(
          `SELECT AVG(sold_price_jpy) as avg_price, COUNT(*) as count 
           FROM auction_lots 
           WHERE make = ? AND model = ? AND year BETWEEN ? AND ? 
             AND sold_price_jpy IS NOT NULL AND sold_price_jpy > 0 AND id != ?`,
          [lot.make, lot.model, lot.year - 1, lot.year + 1, lot.id]
        );

        return {
          ...lot,
          photos,
          marketAverage: historicalStat && historicalStat.count >= 2
            ? {
                averageSoldPriceJpy: Math.round(historicalStat.avg_price || 0),
                sampleSize: historicalStat.count
              }
            : null
        };
      })
    );

    // Get filter facets (distinct makes and auction houses for active lots)
    const distinctMakes = await query<{ make: string }>('SELECT DISTINCT make FROM auction_lots ORDER BY make ASC');
    const distinctHouses = await query<{ auction_house: string }>('SELECT DISTINCT auction_house FROM auction_lots ORDER BY auction_house ASC');

    res.json({
      lots: parsedLots,
      pagination: {
        total: totalCount,
        page: pageNum,
        limit: pageSize,
        totalPages: Math.ceil(totalCount / pageSize)
      },
      facets: {
        makes: distinctMakes.map(m => m.make),
        auctionHouses: distinctHouses.map(h => h.auction_house)
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get single lot detail with gallery, auction sheet, specs and verified historical comps
router.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const lot = await queryOne<any>(
      'SELECT * FROM auction_lots WHERE id = ?',
      [req.params.id]
    );

    if (!lot) {
      return res.status(404).json({ error: 'Auction lot not found' });
    }

    let photos: string[] = [];
    let specifications: Record<string, any> = {};
    try {
      photos = JSON.parse(lot.photos_json || '[]');
    } catch {
      photos = [];
    }
    try {
      specifications = JSON.parse(lot.specifications_json || '{}');
    } catch {
      specifications = {};
    }

    // Historical sold price comparisons from real database records
    const historicalComps = await query<any>(
      `SELECT id, lot_number, auction_house, auction_date, make, model, year, grade, mileage_km, sold_price_jpy 
       FROM auction_lots 
       WHERE make = ? AND model = ? AND sold_price_jpy IS NOT NULL AND sold_price_jpy > 0 AND id != ?
       ORDER BY auction_date DESC LIMIT 5`,
      [lot.make, lot.model, lot.id]
    );

    const stats = await queryOne<{ avg_price: number | null; min_price: number | null; max_price: number | null; count: number }>(
      `SELECT AVG(sold_price_jpy) as avg_price, MIN(sold_price_jpy) as min_price, MAX(sold_price_jpy) as max_price, COUNT(*) as count
       FROM auction_lots 
       WHERE make = ? AND model = ? AND sold_price_jpy IS NOT NULL AND sold_price_jpy > 0`,
      [lot.make, lot.model]
    );

    // Check if current user has an active bid request or watchlist for this lot
    let userBidRequest = null;
    let isWatchlisted = false;
    if (req.user) {
      userBidRequest = await queryOne<any>(
        'SELECT * FROM bid_requests WHERE lot_id = ? AND client_id = ? ORDER BY created_at DESC LIMIT 1',
        [lot.id, req.user.id]
      );
      const watch = await queryOne<any>(
        'SELECT id FROM watchlists WHERE lot_id = ? AND client_id = ?',
        [lot.id, req.user.id]
      );
      isWatchlisted = Boolean(watch);
    }

    res.json({
      lot: {
        ...lot,
        photos,
        specifications
      },
      historicalStats: stats && stats.count > 0 ? {
        averageSoldPriceJpy: Math.round(stats.avg_price || 0),
        minSoldPriceJpy: stats.min_price,
        maxSoldPriceJpy: stats.max_price,
        sampleSize: stats.count,
        comparisons: historicalComps
      } : {
        status: 'Insufficient historical data',
        sampleSize: 0,
        comparisons: []
      },
      userBidRequest,
      isWatchlisted
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: Archive or change status of lot
router.post('/:id/status', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status, soldPriceJpy } = req.body;
    const valid = ['active', 'ended', 'archived'];
    if (!valid.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const now = new Date().toISOString();
    await run(
      `UPDATE auction_lots 
       SET status = ?, 
           sold_price_jpy = COALESCE(?, sold_price_jpy),
           updated_at = ?
       WHERE id = ?`,
      [status, typeof soldPriceJpy === 'number' ? soldPriceJpy : null, now, req.params.id]
    );

    await createAuditLog({
      actor_id: req.user!.id,
      actor_email: req.user!.email,
      actor_role: 'admin',
      action: 'lot.status_updated',
      target_type: 'auction_lots',
      target_id: req.params.id,
      details: { status, soldPriceJpy },
      ip_address: req.ip
    });

    res.json({ success: true, message: `Lot status updated to ${status}` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
