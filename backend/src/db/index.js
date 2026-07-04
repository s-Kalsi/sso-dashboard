const { Pool } = require('pg');
require('dotenv').config();

// Admin database pool (stores client list)
const adminPool = new Pool({
  connectionString: process.env.DB_ADMIN_URL
});
adminPool.on('error', (err) => {
  console.error('Unexpected error on admin pool:', err.message);
});

// Cache tenant pools so we don't create a new one on every request
const tenantPools = new Map();

// Get a pool for a specific tenant database (reused if already open)
const getTenantPool = (dbName) => {
  if (tenantPools.has(dbName)) {
    return tenantPools.get(dbName);
  }

  const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: dbName,
  });

  // Prevent a killed/dropped connection from crashing the whole server
  pool.on('error', (err) => {
    console.error(`Pool error for "${dbName}" (non-fatal):`, err.message);
  });

  tenantPools.set(dbName, pool);
  return pool;
};

// Remove and close a tenant's pool (call this before/after dropping their database)
const closeTenantPool = async (dbName) => {
  const pool = tenantPools.get(dbName);
  if (pool) {
    tenantPools.delete(dbName);
    try {
      await pool.end();
    } catch (err) {
      console.error(`Error closing pool for "${dbName}":`, err.message);
    }
  }
};

module.exports = {
  query: (text, params) => adminPool.query(text, params),
  getTenantPool,
  closeTenantPool,
};