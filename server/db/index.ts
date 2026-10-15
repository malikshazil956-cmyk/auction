import fs from 'fs';
import path from 'path';
import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import { SCHEMA_SQL } from './schema';

const DB_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.resolve(DB_DIR, 'auction_portal.sqlite');

let SQL: SqlJsStatic | null = null;
let db: Database | null = null;
let isInitializing = false;
let initPromise: Promise<Database> | null = null;

export async function getDb(): Promise<Database> {
  if (db) return db;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }

    SQL = await initSqlJs();

    if (fs.existsSync(DB_PATH)) {
      const fileBuffer = fs.readFileSync(DB_PATH);
      db = new SQL.Database(fileBuffer);
    } else {
      db = new SQL.Database();
      db.run(SCHEMA_SQL);
      saveDbImmediate(db);
    }

    // Always run schema migrations if any new tables were added
    db.run(SCHEMA_SQL);
    seedDefaultSettings(db);
    saveDbImmediate(db);

    // Seed realistic demo auction lots with clear preview labeling
    try {
      const { seedDemoLots } = await import('./seedDemoLots');
      await seedDemoLots();
    } catch (err) {
      console.error('[Database] Failed to seed demo lots:', err);
    }

    return db;
  })();

  return initPromise;
}

function saveDbImmediate(database: Database) {
  try {
    const data = database.export();
    const buffer = Buffer.from(data);
    const tempPath = `${DB_PATH}.tmp`;
    fs.writeFileSync(tempPath, buffer);
    fs.renameSync(tempPath, DB_PATH);
  } catch (err) {
    console.error('Failed to persist database to disk:', err);
  }
}

export function saveDb(): void {
  if (db) {
    saveDbImmediate(db);
  }
}

function seedDefaultSettings(database: Database) {
  const checkStmt = database.prepare("SELECT key FROM system_settings WHERE key = 'fees_config'");
  if (!checkStmt.step()) {
    checkStmt.free();
    const now = new Date().toISOString();
    
    // Fee configuration
    const fees = {
      default_commission_jpy: 85000,
      inland_transport_base_jpy: 25000,
      export_deregistration_jpy: 35000,
      inspection_jpy: 15000,
      ports: [
        { port: 'Yokohama', base_freight_roro_jpy: 120000, base_freight_container_jpy: 220000, active: true },
        { port: 'Kobe', base_freight_roro_jpy: 125000, base_freight_container_jpy: 230000, active: true },
        { port: 'Nagoya', base_freight_roro_jpy: 122000, base_freight_container_jpy: 225000, active: true },
        { port: 'Moji', base_freight_roro_jpy: 130000, base_freight_container_jpy: 240000, active: true }
      ]
    };
    database.run(
      "INSERT OR REPLACE INTO system_settings (key, value_json, updated_at) VALUES (?, ?, ?)",
      ['fees_config', JSON.stringify(fees), now]
    );

    // Integrations configuration (Honest status: Not configured)
    const integrations = {
      auction_feed: {
        configured: false,
        provider_name: 'USS / Japanese Auction EDI Feed',
        status: 'Not configured',
        details: 'API endpoint, authentication credentials, and feed schema have not been supplied.',
        last_sync: null,
        sync_errors_count: 0
      },
      email_service: {
        configured: false,
        provider_name: 'SMTP / SES',
        status: 'Not configured',
        details: 'Email dispatch credentials are not set in environment.',
        last_sent: null
      },
      whatsapp_service: {
        configured: false,
        provider_name: 'WhatsApp Business API',
        status: 'Not configured',
        details: 'WhatsApp provider credentials not configured.',
        last_sent: null
      },
      payment_gateway: {
        configured: false,
        provider_name: 'Online Payment Gateway (Stripe / Bank Wire)',
        status: 'Not configured',
        details: 'Online gateway secrets not provided. Manual verified bank transfers only.',
        last_webhook: null
      },
      exchange_rate_provider: {
        configured: false,
        provider_name: 'Bank of Japan / Open Exchange Rates',
        status: 'Data unavailable',
        details: 'External FX feed not configured. Base currency JPY is active; USD/EUR conversions unavailable.',
        last_fetch: null
      }
    };
    database.run(
      "INSERT OR REPLACE INTO system_settings (key, value_json, updated_at) VALUES (?, ?, ?)",
      ['integrations_status', JSON.stringify(integrations), now]
    );

    // Bank details (Not configured initially)
    const bankDetails = {
      configured: false,
      beneficiary_name: 'TOKYO GLOBAL MOTOR EXPORT CO., LTD.',
      bank_name: 'MUFG Bank, Ltd. (Tokyo Main Branch)',
      branch_code: '001',
      account_number: 'PENDING_ADMIN_CONFIG',
      swift_bic: 'BOTKJPJT',
      currency: 'JPY',
      notes: 'Please quote your Invoice Number and Client ID on all remittance slips.'
    };
    database.run(
      "INSERT OR REPLACE INTO system_settings (key, value_json, updated_at) VALUES (?, ?, ?)",
      ['company_bank_details', JSON.stringify(bankDetails), now]
    );
  } else {
    checkStmt.free();
  }
}

// Type-safe query helper
export async function query<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  const database = await getDb();
  const stmt = database.prepare(sql);
  if (params && params.length > 0) {
    stmt.bind(params);
  }
  const results: T[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject() as T);
  }
  stmt.free();
  return results;
}

// Single-row query helper
export async function queryOne<T = any>(sql: string, params: any[] = []): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

let transactionDepth = 0;

// Execute write statement
export async function run(sql: string, params: any[] = []): Promise<{ changes: number }> {
  const database = await getDb();
  database.run(sql, params);
  const changes = database.getRowsModified();
  if (transactionDepth === 0) {
    saveDbImmediate(database);
  }
  return { changes };
}

// Transaction wrapper with ACID execution and rollback on error
export async function transaction<T>(callback: (database: Database) => Promise<T> | T): Promise<T> {
  const database = await getDb();
  transactionDepth++;
  if (transactionDepth === 1) {
    database.run('BEGIN TRANSACTION');
  }
  try {
    const result = await callback(database);
    if (transactionDepth === 1) {
      database.run('COMMIT');
      saveDbImmediate(database);
    }
    return result;
  } catch (error) {
    if (transactionDepth === 1) {
      try {
        database.run('ROLLBACK');
      } catch (rbError) {
        console.error('Error during rollback:', rbError);
      }
    }
    throw error;
  } finally {
    transactionDepth--;
  }
}
