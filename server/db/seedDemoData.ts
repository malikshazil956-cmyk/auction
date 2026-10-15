import { getDb, queryOne, run } from './index';

export async function seedDemoDataIfNeeded(): Promise<void> {
  await getDb();

  const countRow = await queryOne<{ count: number }>('SELECT COUNT(*) as count FROM auction_lots');
  if (countRow && countRow.count > 0) {
    console.log(`[Seed] Database already contains ${countRow.count} lots.`);
    return;
  }

  console.log('[Seed] Database has 0 lots. Seeding realistic preview vehicles...');

  const today = new Date();
  const closing1 = new Date(today.getTime() + 14 * 60 * 60 * 1000).toISOString();
  const closing2 = new Date(today.getTime() + 26 * 60 * 60 * 1000).toISOString();
  const closing3 = new Date(today.getTime() + 48 * 60 * 60 * 1000).toISOString();
  const dateStr1 = today.toISOString().split('T')[0];
  const dateStr2 = new Date(today.getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const dateStr3 = new Date(today.getTime() + 48 * 60 * 60 * 1000).toISOString().split('T')[0];

  const demoLots = [
    {
      id: 'demo-lot-01',
      source_feed: 'USS_EDI_PREVIEW',
      external_lot_id: 'USS-TYO-88019',
      lot_number: '88019',
      auction_house: 'USS Tokyo',
      auction_date: dateStr1,
      auction_closing_time: closing1,
      status: 'active',
      make: 'TOYOTA',
      model: 'LAND CRUISER 300 ZX',
      year: 2022,
      grade: '5',
      mileage_km: 18500,
      transmission: '10-Speed AT',
      engine_cc: 3500,
      chassis_code: 'VJA300W-0019284',
      starting_price_jpy: 8900000,
      sold_price_jpy: null,
      auction_sheet_url: 'https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&w=1200&q=80',
      photos: [
        'https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        drivetrain: 'Full-Time 4WD',
        sunroof: 'Panoramic Electric',
        interior: 'Semi-Aniline Black Leather',
        audio: 'JBL Premium 14-Speaker Sound',
        aero: 'Modellista Full Aero Kit',
        seating: '7-Passenger (3-Row Electric Fold)'
      }
    },
    {
      id: 'demo-lot-02',
      source_feed: 'TAA_KNT_PREVIEW',
      external_lot_id: 'TAA-KNT-44012',
      lot_number: '44012',
      auction_house: 'TAA Kanto',
      auction_date: dateStr1,
      auction_closing_time: closing1,
      status: 'active',
      make: 'NISSAN',
      model: 'GT-R NISMO (R35)',
      year: 2021,
      grade: '6',
      mileage_km: 9400,
      transmission: '6-Speed Dual-Clutch',
      engine_cc: 3800,
      chassis_code: 'R35-080194',
      starting_price_jpy: 22800000,
      sold_price_jpy: null,
      auction_sheet_url: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1200&q=80',
      photos: [
        'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        brakes: 'Brembo Carbon Ceramic',
        seats: 'Recaro Carbon Shell Bucket',
        roof: 'Dry Carbon Fiber',
        exhaust: 'Titanium Dual Flow'
      }
    },
    {
      id: 'demo-lot-03',
      source_feed: 'HAA_KOB_PREVIEW',
      external_lot_id: 'HAA-KOB-19044',
      lot_number: '19044',
      auction_house: 'HAA Kobe',
      auction_date: dateStr2,
      auction_closing_time: closing2,
      status: 'active',
      make: 'LEXUS',
      model: 'LX600 EXECUTIVE',
      year: 2022,
      grade: '5',
      mileage_km: 14200,
      transmission: '10-Speed AT',
      engine_cc: 3500,
      chassis_code: 'VJA310W-0004921',
      starting_price_jpy: 13500000,
      sold_price_jpy: null,
      auction_sheet_url: 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1200&q=80',
      photos: [
        'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        configuration: '4-Seat VIP Executive Lounge',
        rear_screens: 'Dual 11.6-inch Displays',
        sound: 'Mark Levinson Reference 3D',
        suspension: 'Active Height Control (AHC)'
      }
    },
    {
      id: 'demo-lot-04',
      source_feed: 'USS_YKH_PREVIEW',
      external_lot_id: 'USS-YKH-33190',
      lot_number: '33190',
      auction_house: 'USS Yokohama',
      auction_date: dateStr2,
      auction_closing_time: closing2,
      status: 'active',
      make: 'PORSCHE',
      model: '911 GT3 (992)',
      year: 2022,
      grade: '5',
      mileage_km: 8100,
      transmission: '7-Speed PDK',
      engine_cc: 4000,
      chassis_code: 'WP0ZZZ99ZNS-2910',
      starting_price_jpy: 27900000,
      sold_price_jpy: null,
      auction_sheet_url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80',
      photos: [
        'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        package: 'Clubsport Package',
        exhaust: 'Sports Titanium System',
        front_axle: 'Hydraulic Lift System',
        drive: 'LHD European Specification'
      }
    },
    {
      id: 'demo-lot-05',
      source_feed: 'TAA_KNT_PREVIEW',
      external_lot_id: 'TAA-KNT-55912',
      lot_number: '55912',
      auction_house: 'TAA Kanto',
      auction_date: dateStr1,
      auction_closing_time: closing1,
      status: 'active',
      make: 'TOYOTA',
      model: 'GR YARIS RZ HIGH PERFORMANCE',
      year: 2021,
      grade: '4.5',
      mileage_km: 16800,
      transmission: '6-Speed Manual',
      engine_cc: 1600,
      chassis_code: 'GXPA16-0008412',
      starting_price_jpy: 3950000,
      sold_price_jpy: null,
      auction_sheet_url: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80',
      photos: [
        'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        differential: 'Torsen Front & Rear LSD',
        wheels: 'BBS Forged 18-inch',
        drivetrain: 'GR-FOUR AWD with Track/Sport Mode',
        edition: 'First Edition Special'
      }
    },
    {
      id: 'demo-lot-06',
      source_feed: 'USS_TYO_PREVIEW',
      external_lot_id: 'USS-TYO-66023',
      lot_number: '66023',
      auction_house: 'USS Tokyo',
      auction_date: dateStr3,
      auction_closing_time: closing3,
      status: 'active',
      make: 'TOYOTA',
      model: 'ALPHARD EXECUTIVE LOUNGE S',
      year: 2022,
      grade: '5',
      mileage_km: 22400,
      transmission: 'CVT Hybrid',
      engine_cc: 2500,
      chassis_code: 'AYH30W-0199482',
      starting_price_jpy: 6800000,
      sold_price_jpy: null,
      auction_sheet_url: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80',
      photos: [
        'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        seating: 'Power Ottoman Executive Seats',
        sunroof: 'Twin Moonroof',
        screens: '13.3-inch Rear Entertainment'
      }
    },
    {
      id: 'demo-lot-07',
      source_feed: 'JU_AICHI_PREVIEW',
      external_lot_id: 'JU-AIC-12004',
      lot_number: '12004',
      auction_house: 'JU Aichi',
      auction_date: dateStr2,
      auction_closing_time: closing2,
      status: 'active',
      make: 'HONDA',
      model: 'CIVIC TYPE R (FK8)',
      year: 2020,
      grade: '4.5',
      mileage_km: 28500,
      transmission: '6-Speed Manual',
      engine_cc: 2000,
      chassis_code: 'FK8-1209410',
      starting_price_jpy: 4100000,
      sold_price_jpy: null,
      auction_sheet_url: 'https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?auto=format&fit=crop&w=1200&q=80',
      photos: [
        'https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        color: 'Championship White (NH0)',
        seats: 'Type R Red Alcantara Bucket',
        brakes: 'Brembo Red 4-Piston Calipers'
      }
    },
    {
      id: 'demo-lot-08',
      source_feed: 'USS_TYO_PREVIEW',
      external_lot_id: 'USS-TYO-99120',
      lot_number: '99120',
      auction_house: 'USS Tokyo',
      auction_date: dateStr3,
      auction_closing_time: closing3,
      status: 'active',
      make: 'NISSAN',
      model: 'SKYLINE GT-R V-SPEC (BNR34)',
      year: 1999,
      grade: '4.5',
      mileage_km: 64200,
      transmission: '6-Speed Manual (Getrag)',
      engine_cc: 2600,
      chassis_code: 'BNR34-002819',
      starting_price_jpy: 19800000,
      sold_price_jpy: null,
      auction_sheet_url: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1200&q=80',
      photos: [
        'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        color: 'Bayside Blue (TV2)',
        diffuser: 'Original Carbon Rear Diffuser',
        mfd: 'Multi-Function Display Functional',
        exhaust: 'Nismo Weldina NE-1'
      }
    },
    {
      id: 'demo-lot-09',
      source_feed: 'TAA_KNT_PREVIEW',
      external_lot_id: 'TAA-KNT-77189',
      lot_number: '77189',
      auction_house: 'TAA Kanto',
      auction_date: dateStr1,
      auction_closing_time: closing1,
      status: 'active',
      make: 'SUZUKI',
      model: 'JIMNY SIERRA JC',
      year: 2023,
      grade: '5',
      mileage_km: 7200,
      transmission: '5-Speed Manual',
      engine_cc: 1500,
      chassis_code: 'JB74W-182910',
      starting_price_jpy: 2250000,
      sold_price_jpy: null,
      auction_sheet_url: 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1200&q=80',
      photos: [
        'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        color: 'Chiffon Ivory Metallic Dual Tone',
        lights: 'LED Headlamps with Washers',
        safety: 'Dual Sensor Brake Support'
      }
    },
    // Historical sold lot for comps
    {
      id: 'demo-lot-comp-01',
      source_feed: 'USS_TYO_PREVIEW',
      external_lot_id: 'USS-TYO-HIST-01',
      lot_number: '12091',
      auction_house: 'USS Tokyo',
      auction_date: '2026-09-15',
      auction_closing_time: '2026-09-15T04:00:00.000Z',
      status: 'ended',
      make: 'TOYOTA',
      model: 'LAND CRUISER 300 ZX',
      year: 2022,
      grade: '5',
      mileage_km: 21000,
      transmission: '10-Speed AT',
      engine_cc: 3500,
      chassis_code: 'VJA300W-0012901',
      starting_price_jpy: 8500000,
      sold_price_jpy: 9350000,
      auction_sheet_url: 'https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&w=1200&q=80',
      photos: ['https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&w=1200&q=80'],
      specifications: { sunroof: 'Yes' }
    },
    {
      id: 'demo-lot-comp-02',
      source_feed: 'USS_TYO_PREVIEW',
      external_lot_id: 'USS-TYO-HIST-02',
      lot_number: '14820',
      auction_house: 'USS Yokohama',
      auction_date: '2026-08-28',
      auction_closing_time: '2026-08-28T05:00:00.000Z',
      status: 'ended',
      make: 'TOYOTA',
      model: 'LAND CRUISER 300 ZX',
      year: 2022,
      grade: '4.5',
      mileage_km: 26500,
      transmission: '10-Speed AT',
      engine_cc: 3500,
      chassis_code: 'VJA300W-0008419',
      starting_price_jpy: 8200000,
      sold_price_jpy: 9180000,
      auction_sheet_url: 'https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&w=1200&q=80',
      photos: ['https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&w=1200&q=80'],
      specifications: { sunroof: 'Yes' }
    }
  ];

  for (const lot of demoLots) {
    const nowIso = new Date().toISOString();
    await run(
      `INSERT OR REPLACE INTO auction_lots (
        id, source_feed, external_lot_id, lot_number, auction_house, auction_date,
        auction_closing_time, status, make, model, year, grade, mileage_km, transmission,
        engine_cc, chassis_code, starting_price_jpy, sold_price_jpy, auction_sheet_url,
        translation_status, photos_json, specifications_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'not_configured', ?, ?, ?, ?)`,
      [
        lot.id,
        lot.source_feed,
        lot.external_lot_id,
        lot.lot_number,
        lot.auction_house,
        lot.auction_date,
        lot.auction_closing_time,
        lot.status,
        lot.make,
        lot.model,
        lot.year,
        lot.grade,
        lot.mileage_km,
        lot.transmission,
        lot.engine_cc,
        lot.chassis_code,
        lot.starting_price_jpy,
        lot.sold_price_jpy,
        lot.auction_sheet_url,
        JSON.stringify(lot.photos),
        JSON.stringify(lot.specifications),
        nowIso,
        nowIso
      ]
    );
  }

  // Also seed a sample approved client if only the admin exists
  const approvedClient = await queryOne<{ id: string }>("SELECT id FROM users WHERE role = 'client' AND status = 'approved'");
  let sampleClientId = approvedClient?.id;

  if (!sampleClientId) {
    sampleClientId = 'demo-client-approved-01';
    const nowIso = new Date().toISOString();
    await run(
      `INSERT OR REPLACE INTO users (
        id, email, password_hash, role, status, full_name, company_name, country, phone,
        whatsapp, required_deposit_jpy, custom_commission_jpy, created_at, updated_at, approved_at
      ) VALUES (?, ?, 'dummy_hash', 'client', 'approved', 'Marcus Vance', 'Apex Imports Auckland Ltd.', 'New Zealand', '+64 9 555 1290', '+64 21 555 981', 100000, 85000, ?, ?, ?)`,
      [sampleClientId, 'purchasing@apeximports.co.nz', nowIso, nowIso, nowIso]
    );

    // Give sample client a verified deposit in ledger so available balance is active
    await run(
      `INSERT OR REPLACE INTO deposit_ledger (
        id, client_id, type, status, amount_jpy, reference_number, notes, recorded_by, verified_by, verified_at, created_at
      ) VALUES (?, ?, 'deposit_received', 'verified', 2000000, 'SWIFT-ANZ-99120', 'Telegraphic wire from ANZ Auckland branch', 'admin', 'admin', ?, ?)`,
      ['demo-dep-01', sampleClientId, nowIso, nowIso]
    );
  }

  // Seed sample bid request for previewing Won Vehicles, Invoices and Shipments
  const existingBid = await queryOne<{ id: string }>('SELECT id FROM bid_requests WHERE id = ?', ['demo-bid-won-01']);
  if (!existingBid) {
    const nowIso = new Date().toISOString();
    await run(
      `INSERT OR REPLACE INTO bid_requests (
        id, lot_id, client_id, max_bid_jpy, actual_bid_placed_jpy, hammer_price_jpy,
        status, deposit_hold_amount_jpy, created_at, updated_at, result_recorded_at
      ) VALUES (?, 'demo-lot-01', ?, 9500000, 9200000, 9200000, 'won', 0, ?, ?, ?)`,
      ['demo-bid-won-01', sampleClientId, nowIso, nowIso, nowIso]
    );

    // Seed sample invoice
    const lineItems = [
      { description: 'Vehicle Hammer Price: 2022 TOYOTA LAND CRUISER 300 ZX (Lot #88019, Chassis: VJA300W-0019284)', amount_jpy: 9200000 },
      { description: 'Tokyo Global Export Service & Auction Commission', amount_jpy: 85000 },
      { description: 'Inland Transportation from USS Tokyo to Port of Yokohama', amount_jpy: 25000 },
      { description: 'Export Customs Clearance, Deregistration & JEVIC Odometer Inspection', amount_jpy: 45000 },
      { description: 'Ocean Freight (RORO Carrier to Port of Auckland)', amount_jpy: 145000 }
    ];
    const subtotal = lineItems.reduce((acc, item) => acc + item.amount_jpy, 0);

    const bankSnapshot = JSON.stringify({
      configured: true,
      beneficiary_name: 'TOKYO GLOBAL MOTOR EXPORT CO., LTD.',
      bank_name: 'MUFG Bank, Ltd. (Tokyo Main Branch)',
      branch_code: '001',
      account_number: '7829104',
      swift_bic: 'BOTKJPJT',
      currency: 'JPY',
      notes: 'Please quote Invoice Number INV-2026-88019 and Client ID on swift remittance.'
    });

    await run(
      `INSERT OR REPLACE INTO invoices (
        id, invoice_number, client_id, bid_request_id, lot_id, status, subtotal_jpy,
        deposit_applied_jpy, amount_due_jpy, currency, due_date, line_items_json,
        company_bank_details_snapshot, issued_at, created_at, updated_at
      ) VALUES (?, 'INV-2026-88019', ?, 'demo-bid-won-01', 'demo-lot-01', 'issued', ?, 500000, ?, 'JPY', '2026-10-25', ?, ?, ?, ?, ?)`,
      [
        'demo-inv-01',
        sampleClientId,
        subtotal,
        subtotal - 500000,
        JSON.stringify(lineItems),
        bankSnapshot,
        nowIso,
        nowIso,
        nowIso
      ]
    );

    // Seed sample shipment with vessel manifest
    await run(
      `INSERT OR REPLACE INTO shipments (
        id, client_id, lot_id, invoice_id, shipping_type, destination_port, destination_country,
        status, vessel_name, voyage_number, booking_reference, etd_date, eta_date, notes, created_at, updated_at
      ) VALUES (?, ?, 'demo-lot-01', 'demo-inv-01', 'RORO', 'Port of Auckland', 'New Zealand', 'booked', 'TOYOFUJI MARU', 'V.094A', 'BK-ECL-202610-881', '2026-10-28', '2026-11-14', 'Vessel space confirmed. Vehicle delivered to Daikoku Pier Yokohama for customs inspection.', ?, ?)`,
      ['demo-ship-01', sampleClientId, nowIso, nowIso]
    );
  }

  console.log('[Seed] Sample preview lots, ledger, invoice, and shipment successfully seeded.');
}
