const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const { PGlite } = require('@electric-sql/pglite');

const connectionString = process.env.DATABASE_URL || '';
const useExternalPg =
  Boolean(connectionString) &&
  !connectionString.includes('YOUR_SUPABASE_PASSWORD') &&
  !connectionString.includes('YOUR_PROJECT_REF');

let pgPool = null;
let pgliteInstance = null;
let initPromise = null;

async function getPGlite() {
  if (pgliteInstance) return pgliteInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const dataDir = path.resolve(__dirname, '../../.pglite-data');
    const db = new PGlite(dataDir);
    await db.waitReady;

    const check = await db.query(
      "SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'users') AS ready"
    );

    if (!check.rows[0]?.ready) {
      console.log('[DB] Initializing embedded PostgreSQL (PGlite) with EventSphere schema & seeds...');
      const sqlDir = path.resolve(__dirname, '../../../database');
      const files = ['schema.sql', 'views.sql', 'functions.sql', 'triggers.sql', 'seeds.sql'];
      for (const file of files) {
        const sql = fs.readFileSync(path.join(sqlDir, file), 'utf8');
        await db.exec(sql);
        console.log(`[DB] Executed ${file}`);
      }
      console.log('[DB] Embedded PostgreSQL ready with 22 tables, 7 views, 5 functions, 6 triggers, and seed data.');
    }

    pgliteInstance = db;
    return db;
  })();

  return initPromise;
}

if (useExternalPg) {
  const isSupabase = connectionString.toLowerCase().includes('supabase');
  pgPool = new Pool({
    connectionString,
    ssl: isSupabase ? { rejectUnauthorized: false } : false,
  });
  pgPool.on('error', (err) => {
    console.error('[DB] Unexpected PostgreSQL pool error:', err.message);
  });
  console.log('[DB] Using external PostgreSQL via DATABASE_URL');
} else {
  console.log('[DB] No external DATABASE_URL configured — using embedded PostgreSQL (PGlite)');
}

async function query(text, params) {
  if (useExternalPg) {
    return pgPool.query(text, params);
  }
  const db = await getPGlite();
  return db.query(text, params);
}

let txLock = Promise.resolve();

const pool = {
  async connect() {
    if (useExternalPg) {
      return pgPool.connect();
    }
    const db = await getPGlite();
    let releaseLock;
    const prev = txLock;
    txLock = new Promise((resolve) => {
      releaseLock = resolve;
    });
    await prev;

    let released = false;
    return {
      query: (text, params) => db.query(text, params),
      release: () => {
        if (!released) {
          released = true;
          releaseLock();
        }
      },
    };
  },
};

module.exports = { pool, query };
