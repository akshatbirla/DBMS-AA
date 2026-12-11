const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL || '';

if (!connectionString) {
  console.warn(
    '[DB] Warning: DATABASE_URL is not set. Configure server/.env before executing database queries.'
  );
}

const isSupabase = connectionString.toLowerCase().includes('supabase');

const pool = new Pool({
  connectionString: connectionString || undefined,
  ssl: isSupabase ? { rejectUnauthorized: false } : false,
});

pool.on('error', (err) => {
  console.error('[DB] Unexpected PostgreSQL pool error:', err.message);
});

const query = (text, params) => pool.query(text, params);

module.exports = {
  pool,
  query,
};
