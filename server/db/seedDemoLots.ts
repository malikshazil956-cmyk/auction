import crypto from 'crypto';
import { run, queryOne, saveDb } from './index';

export async function seedDemoLots() {
  const existingCount = await queryOne<{ count: number }>('SELECT COUNT(*) as count FROM auction_lots');
  if (existingCount && existingCount.count > 0) {
    console.log(`[Seed] Database already has ${existingCount.count} auction lots. Skipping full reseeding.`);
    return;
  }

  console.log('[Seed] Seeding realistic demo Japanese auction vehicles with clear preview labeling...');

  const now = Date.now();
  const hour = 3600 * 1000;
  const day = 24 * hour;

  const demoLots = [
    {
      source_feed: 'USS_LIVE_FEED_DEMO',
      external_lot_id: 'USS-TKO-30142',
      lot_number: '30142',
      auction_house: 'USS Tokyo',
      auction_date: new Date(now + 4 * hour).toISOString().split('T')[0],
      auction_closing_time: new Date(now + 4 * hour).toISOString(),
      status: 'active',
      make: 'NISSAN',
      model: 'SKYLINE GT-R',
      year: 1999,
      grade: '4.5',
      mileage_km: 42800,
      transmission: '6MT',
      engine_cc: 2568,
      chassis_code: 'BNR34-002811',
      starting_price_jpy: 18500000,
      sold_price_jpy: null,
      auction_sheet_url: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80',
      sheet_translation_en: '[DEMO PREVIEW TRANSLATION] Inspector Grade: 4.5. Interior: A. Exterior: A. Minor scratch on front spoiler lip (A1). Very clean undercarriage with minimal surface oxidation. Factory 18-inch forged wheels, genuine Brembo calipers, active LSD functioning normally. Non-smoker vehicle.',
      translation_status: 'completed',
      photos: [
        'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        color: 'Bayside Blue (TV2)',
        drivetrain: 'ATTESA E-TS Pro AWD',
        doors: 2,
        seating: 4,
        fuel: 'Gasoline (High Octane 100 RON)',
        options: ['Multi-Function Display (MFD)', 'Brembo Gold Brakes', 'Factory Xenon Headlamps', 'Carbon Rear Diffuser', 'NISMO Floor Mats'],
        is_demo: true,
        demo_label: 'DEMO / PREVIEW VEHICLE - Tokyo Global Auto Export Showcase'
      },
      shaken_expiry: '2027-05-18'
    },
    {
      source_feed: 'TAA_LIVE_FEED_DEMO',
      external_lot_id: 'TAA-YOK-51208',
      lot_number: '51208',
      auction_house: 'TAA Yokohama',
      auction_date: new Date(now + 8 * hour).toISOString().split('T')[0],
      auction_closing_time: new Date(now + 8 * hour).toISOString(),
      status: 'active',
      make: 'TOYOTA',
      model: 'SUPRA',
      year: 1997,
      grade: '4.0',
      mileage_km: 78500,
      transmission: '6MT',
      engine_cc: 2997,
      chassis_code: 'JZA80-1004921',
      starting_price_jpy: 9200000,
      sold_price_jpy: null,
      auction_sheet_url: 'https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=1200&q=80',
      sheet_translation_en: '[DEMO PREVIEW TRANSLATION] Grade 4.0. Interior: B. Exterior: B. 2JZ-GTE VVT-i Twin Turbo with Getrag 6-speed. Small pin dent on right rear quarter panel (U1). Driver seat bolster slight wear. Engine runs quiet, boost pressure factory spec.',
      translation_status: 'completed',
      photos: [
        'https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        color: 'Super White (040)',
        drivetrain: 'FR Rear-Wheel Drive with Torsen LSD',
        doors: 2,
        seating: 4,
        fuel: 'Gasoline (High Octane)',
        options: ['Factory Rear Hoop Spoiler', 'Bilstein OEM Struts', 'Original 17-inch Turbofan Alloys', 'Power Driver Seat'],
        is_demo: true,
        demo_label: 'DEMO / PREVIEW VEHICLE - Tokyo Global Auto Export Showcase'
      },
      shaken_expiry: '2026-11-20'
    },
    {
      source_feed: 'HAA_LIVE_FEED_DEMO',
      external_lot_id: 'HAA-KBE-11409',
      lot_number: '11409',
      auction_house: 'HAA Kobe',
      auction_date: new Date(now + 12 * hour).toISOString().split('T')[0],
      auction_closing_time: new Date(now + 12 * hour).toISOString(),
      status: 'active',
      make: 'MAZDA',
      model: 'RX-7',
      year: 2002,
      grade: '4.5',
      mileage_km: 31400,
      transmission: '5MT',
      engine_cc: 1308,
      chassis_code: 'FD3S-604123',
      starting_price_jpy: 14800000,
      sold_price_jpy: null,
      auction_sheet_url: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1200&q=80',
      sheet_translation_en: '[DEMO PREVIEW TRANSLATION] Limited Spirit R Type-A (1 of 1044). Grade 4.5. Red Recaro full carbon-kevlar bucket seats in excellent condition. Dual oil coolers, BBS 17-inch gunmetal wheels, drilled brake rotors. Compression test cold/hot within high factory tolerance.',
      translation_status: 'completed',
      photos: [
        'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        color: 'Titanium Gray Metallic (25G)',
        drivetrain: 'FR Rear-Wheel Drive',
        doors: 2,
        seating: 2,
        fuel: 'Gasoline',
        options: ['Spirit R Type-A Carbon Recaros', 'BBS 17-inch Gunmetal Rims', 'Adjustable Rear Wing', 'Nardi Leather Steering Wheel'],
        is_demo: true,
        demo_label: 'DEMO / PREVIEW VEHICLE - Tokyo Global Auto Export Showcase'
      },
      shaken_expiry: null
    },
    {
      source_feed: 'USS_LIVE_FEED_DEMO',
      external_lot_id: 'USS-NGY-88204',
      lot_number: '88204',
      auction_house: 'USS Nagoya',
      auction_date: new Date(now + 18 * hour).toISOString().split('T')[0],
      auction_closing_time: new Date(now + 18 * hour).toISOString(),
      status: 'active',
      make: 'HONDA',
      model: 'NSX',
      year: 2001,
      grade: '4.5',
      mileage_km: 56100,
      transmission: '6MT',
      engine_cc: 3179,
      chassis_code: 'NA2-1001048',
      starting_price_jpy: 22000000,
      sold_price_jpy: null,
      auction_sheet_url: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1200&q=80',
      sheet_translation_en: '[DEMO PREVIEW TRANSLATION] NA2 Late-Phase with fixed headlights & 3.2L C32B VTEC engine. Grade 4.5. All aluminum chassis inspected, zero distortion. Clean black leather cabin. Original titanium key present. Full service log from Suzuka Honda authorized dealer.',
      translation_status: 'completed',
      photos: [
        'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        color: 'Formula Red (R-77)',
        drivetrain: 'MR Mid-Engine Rear-Wheel Drive',
        doors: 2,
        seating: 2,
        fuel: 'Gasoline',
        options: ['Bose Premium Sound System', 'Factory Power Black Leather Seats', 'HID Headlights', 'Forged BBS NSX-R Style Wheels'],
        is_demo: true,
        demo_label: 'DEMO / PREVIEW VEHICLE - Tokyo Global Auto Export Showcase'
      },
      shaken_expiry: '2027-02-14'
    },
    {
      source_feed: 'JU_LIVE_FEED_DEMO',
      external_lot_id: 'JU-AIC-20491',
      lot_number: '20491',
      auction_house: 'JU Aichi',
      auction_date: new Date(now + 26 * hour).toISOString().split('T')[0],
      auction_closing_time: new Date(now + 26 * hour).toISOString(),
      status: 'active',
      make: 'TOYOTA',
      model: 'LAND CRUISER',
      year: 2023,
      grade: '6.0',
      mileage_km: 4800,
      transmission: '10AT',
      engine_cc: 3345,
      chassis_code: 'FJA300W-001429',
      starting_price_jpy: 11400000,
      sold_price_jpy: null,
      auction_sheet_url: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80',
      sheet_translation_en: '[DEMO PREVIEW TRANSLATION] Grade 6.0 (As-New). GR Sport Edition with front/rear electronic differential locks and E-KDSS suspension. Dual rear entertainment screens, JBL 14-speaker synthesis audio, sunroof, cool box, 360 multi-terrain monitor.',
      translation_status: 'completed',
      photos: [
        'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        color: 'Precious White Pearl (090)',
        drivetrain: 'Full-time 4WD with Triple Diff Locks',
        doors: 5,
        seating: 7,
        fuel: 'Diesel (Euro 6 compliant)',
        options: ['GR Sport Honeycomb Grille & Badging', 'Cool Box Center Console', 'Rear Seat Entertainment Monitors', 'Head-Up Display (HUD)'],
        is_demo: true,
        demo_label: 'DEMO / PREVIEW VEHICLE - Tokyo Global Auto Export Showcase'
      },
      shaken_expiry: '2028-09-30'
    },
    {
      source_feed: 'MIRIVE_LIVE_FEED_DEMO',
      external_lot_id: 'MRV-SAI-60233',
      lot_number: '60233',
      auction_house: 'MIRIVE Saitama',
      auction_date: new Date(now + 30 * hour).toISOString().split('T')[0],
      auction_closing_time: new Date(now + 30 * hour).toISOString(),
      status: 'active',
      make: 'NISSAN',
      model: 'SILVIA',
      year: 2000,
      grade: '4.0',
      mileage_km: 89200,
      transmission: '6MT',
      engine_cc: 1998,
      chassis_code: 'S15-024891',
      starting_price_jpy: 4850000,
      sold_price_jpy: null,
      auction_sheet_url: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80',
      sheet_translation_en: '[DEMO PREVIEW TRANSLATION] Spec-R Aero. Grade 4.0. Interior: B. Genuine Aero front bumper, side skirts, and high-mount rear spoiler. SR20DET Blacktop engine. Light underbody corrosion consistent with age. A-pillar and strut towers straight.',
      translation_status: 'completed',
      photos: [
        'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        color: 'Pearl White (WK1)',
        drivetrain: 'FR Rear-Wheel Drive with Helical LSD',
        doors: 2,
        seating: 4,
        fuel: 'Gasoline',
        options: ['Factory Aero Package', 'A-Pillar Boost Gauge', '6-Speed Manual', 'Keyless Entry'],
        is_demo: true,
        demo_label: 'DEMO / PREVIEW VEHICLE - Tokyo Global Auto Export Showcase'
      },
      shaken_expiry: '2026-12-10'
    },
    {
      source_feed: 'CAA_LIVE_FEED_DEMO',
      external_lot_id: 'CAA-CHU-43109',
      lot_number: '43109',
      auction_house: 'CAA Chubu',
      auction_date: new Date(now + 40 * hour).toISOString().split('T')[0],
      auction_closing_time: new Date(now + 40 * hour).toISOString(),
      status: 'active',
      make: 'MITSUBISHI',
      model: 'LANCER EVOLUTION',
      year: 2006,
      grade: '4.5',
      mileage_km: 64500,
      transmission: '6MT',
      engine_cc: 1997,
      chassis_code: 'CT9A-0501823',
      starting_price_jpy: 6200000,
      sold_price_jpy: null,
      auction_sheet_url: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1200&q=80',
      sheet_translation_en: '[DEMO PREVIEW TRANSLATION] Evo IX MR (Mitsubishi Racing) edition. Aluminum roof panel, Bilstein inverted shocks, BBS lightweight rims. Super AYC & ACD differentials active. Grade 4.5 clean condition.',
      translation_status: 'completed',
      photos: [
        'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        color: 'Graphite Gray Metallic',
        drivetrain: 'Full-time AWD with Super AYC & ACD',
        doors: 4,
        seating: 5,
        fuel: 'Gasoline',
        options: ['MR Recaro Bucket Seats', 'BBS 17-inch Lightweight Forged Wheels', 'Brembo Red Brake Calipers', 'Vortex Generator'],
        is_demo: true,
        demo_label: 'DEMO / PREVIEW VEHICLE - Tokyo Global Auto Export Showcase'
      },
      shaken_expiry: '2027-04-20'
    },
    {
      source_feed: 'TAA_LIVE_FEED_DEMO',
      external_lot_id: 'TAA-KAN-70912',
      lot_number: '70912',
      auction_house: 'TAA Kanto',
      auction_date: new Date(now + 48 * hour).toISOString().split('T')[0],
      auction_closing_time: new Date(now + 48 * hour).toISOString(),
      status: 'active',
      make: 'TOYOTA',
      model: 'CENTURY',
      year: 2004,
      grade: '4.5',
      mileage_km: 61000,
      transmission: '6AT',
      engine_cc: 4996,
      chassis_code: 'GZG50-003491',
      starting_price_jpy: 2650000,
      sold_price_jpy: null,
      auction_sheet_url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80',
      sheet_translation_en: '[DEMO PREVIEW TRANSLATION] Flagship Japanese VIP Sedan. 1GZ-FE 5.0L V12 engine. High-grade 100% pure wool jacquard upholstery in mint condition (superior to leather in Japanese imperial spec). Soft-close doors, air suspension rides like a cloud.',
      translation_status: 'completed',
      photos: [
        'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        color: 'Kamui Eternal Black (202)',
        drivetrain: 'FR Rear-Wheel Drive',
        doors: 4,
        seating: 5,
        fuel: 'Gasoline',
        options: ['Imperial Wool Upholstery', 'Rear Reclining Massaging Seats', 'Pneumatic Air Suspension', 'Double-Glazed Acoustic Glass'],
        is_demo: true,
        demo_label: 'DEMO / PREVIEW VEHICLE - Tokyo Global Auto Export Showcase'
      },
      shaken_expiry: '2026-08-15'
    },
    // Historical sold comps for statistical charts & pricing calculators
    {
      source_feed: 'HISTORICAL_DEMO',
      external_lot_id: 'USS-TKO-PAST-01',
      lot_number: '18491',
      auction_house: 'USS Tokyo',
      auction_date: new Date(now - 14 * day).toISOString().split('T')[0],
      auction_closing_time: new Date(now - 14 * day).toISOString(),
      status: 'ended',
      make: 'NISSAN',
      model: 'SKYLINE GT-R',
      year: 1999,
      grade: '4.5',
      mileage_km: 51200,
      transmission: '6MT',
      engine_cc: 2568,
      chassis_code: 'BNR34-001948',
      starting_price_jpy: 16000000,
      sold_price_jpy: 19400000,
      auction_sheet_url: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1200&q=80',
      sheet_translation_en: '[DEMO PAST COMP] Sold hammer price ¥19,400,000. Grade 4.5. Exported to Australia.',
      translation_status: 'completed',
      photos: ['https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1200&q=80'],
      specifications: { color: 'Bayside Blue', is_demo: true },
      shaken_expiry: null
    },
    {
      source_feed: 'HISTORICAL_DEMO',
      external_lot_id: 'USS-TKO-PAST-02',
      lot_number: '29810',
      auction_house: 'USS Yokohama',
      auction_date: new Date(now - 28 * day).toISOString().split('T')[0],
      auction_closing_time: new Date(now - 28 * day).toISOString(),
      status: 'ended',
      make: 'NISSAN',
      model: 'SKYLINE GT-R',
      year: 2000,
      grade: '4.0',
      mileage_km: 67000,
      transmission: '6MT',
      engine_cc: 2568,
      chassis_code: 'BNR34-003892',
      starting_price_jpy: 15500000,
      sold_price_jpy: 18100000,
      auction_sheet_url: 'https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?auto=format&fit=crop&w=1200&q=80',
      sheet_translation_en: '[DEMO PAST COMP] Sold hammer price ¥18,100,000. Grade 4.0. Exported to United Kingdom.',
      translation_status: 'completed',
      photos: ['https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?auto=format&fit=crop&w=1200&q=80'],
      specifications: { color: 'Pearl White', is_demo: true },
      shaken_expiry: null
    },
    {
      source_feed: 'HISTORICAL_DEMO',
      external_lot_id: 'TAA-YOK-PAST-01',
      lot_number: '40192',
      auction_house: 'TAA Yokohama',
      auction_date: new Date(now - 21 * day).toISOString().split('T')[0],
      auction_closing_time: new Date(now - 21 * day).toISOString(),
      status: 'ended',
      make: 'TOYOTA',
      model: 'SUPRA',
      year: 1997,
      grade: '4.5',
      mileage_km: 62000,
      transmission: '6MT',
      engine_cc: 2997,
      chassis_code: 'JZA80-1003410',
      starting_price_jpy: 8500000,
      sold_price_jpy: 9800000,
      auction_sheet_url: 'https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=1200&q=80',
      sheet_translation_en: '[DEMO PAST COMP] Sold hammer price ¥9,800,000. Grade 4.5. Exported to Canada.',
      translation_status: 'completed',
      photos: ['https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=1200&q=80'],
      specifications: { color: 'Super White', is_demo: true },
      shaken_expiry: null
    }
  ];

  for (const lot of demoLots) {
    const id = crypto.randomUUID();
    const created = new Date().toISOString();
    await run(
      `INSERT INTO auction_lots (
        id, source_feed, external_lot_id, lot_number, auction_house, auction_date,
        auction_closing_time, status, make, model, year, grade, mileage_km,
        transmission, engine_cc, chassis_code, starting_price_jpy, sold_price_jpy,
        auction_sheet_url, sheet_translation_en, translation_status, photos_json,
        specifications_json, shaken_expiry, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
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
        lot.sheet_translation_en,
        lot.translation_status,
        JSON.stringify(lot.photos),
        JSON.stringify(lot.specifications),
        lot.shaken_expiry,
        created,
        created
      ]
    );
  }

  saveDb();
  console.log(`[Seed] Successfully seeded ${demoLots.length} demo auction lots with clear preview labeling.`);
}
