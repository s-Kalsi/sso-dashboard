const { Client } = require('pg');

// Creates a new database with a given name, then creates the standard tables inside it
async function provisionClientDatabase(dbName) {
  // Step 1: connect to the default 'postgres' database to run CREATE DATABASE
  const adminClient = new Client({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: 'postgres', // must connect to an existing db to create a new one
  });

  await adminClient.connect();

  // Sanitize dbName to prevent SQL injection (only allow lowercase letters, numbers, underscore)
  const safeDbName = dbName.toLowerCase().replace(/[^a-z0-9_]/g, '_');

  await adminClient.query(`CREATE DATABASE ${safeDbName}`);
  await adminClient.end();

  // Step 2: connect to the NEW database and create the standard tables
  const newDbClient = new Client({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: safeDbName,
  });

  await newDbClient.connect();

  await newDbClient.query(`
    CREATE TABLE daily_data (
      id SERIAL PRIMARY KEY,
      date DATE,
      month VARCHAR(20),
      product_sku VARCHAR(100),
      opening_stock INTEGER DEFAULT 0,
      production_qty INTEGER DEFAULT 0,
      dispatch_qty INTEGER DEFAULT 0,
      closing_stock INTEGER DEFAULT 0,
      balance_after_dispatch INTEGER DEFAULT 0,
      dispatch_percent DECIMAL(10,4) DEFAULT 0,
      remarks TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE products (
      id SERIAL PRIMARY KEY,
      sku VARCHAR(100) UNIQUE NOT NULL,
      total_production INTEGER DEFAULT 0,
      total_dispatch INTEGER DEFAULT 0,
      balance INTEGER DEFAULT 0,
      dispatch_percent DECIMAL(10,4) DEFAULT 0,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await newDbClient.end();

  return safeDbName;
}

module.exports = { provisionClientDatabase };