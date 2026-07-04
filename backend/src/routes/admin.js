const router = require('express').Router();
const verifyToken = require('../middleware/verifyToken');
const db = require('../db');

// Middleware to check super admin role
const isSuperAdmin = (req, res, next) => {
  const roles = req.auth?.['https://sso-dashboard.com/roles'] || [];
  if (!roles.includes('super_admin')) {
    return res.status(403).json({ error: 'Access denied' });
  }
  next();
};

// Get all clients list
router.get('/clients', verifyToken, isSuperAdmin, async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM clients ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Could not fetch clients' });
  }
});

// Add new client
router.post('/clients', verifyToken, isSuperAdmin, async (req, res) => {
  const { name, auth0_org_id, db_name } = req.body;
  try {
    const result = await db.query(
      'INSERT INTO clients (name, auth0_org_id, db_name) VALUES ($1, $2, $3) RETURNING *',
      [name, auth0_org_id, db_name]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Could not create client' });
  }
});

// Get a specific client's data (by client id, looked up in admin_db)
// Get a specific client's data (by client id, looked up in admin_db)
router.get('/clients/:clientId/data', verifyToken, isSuperAdmin, async (req, res) => {
  const { getTenantPool } = require('../db');

  try {
    const clientResult = await db.query(
      'SELECT * FROM clients WHERE id = $1',
      [req.params.clientId]
    );

    if (clientResult.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    const client = clientResult.rows[0];
    const tenantDb = getTenantPool(client.db_name);
    const { from, to, skus } = req.query;

    const conditions = [];
    const params = [];
    let paramIndex = 1;

    if (from) {
      conditions.push(`date >= $${paramIndex++}`);
      params.push(from);
    }
    if (to) {
      conditions.push(`date <= $${paramIndex++}`);
      params.push(to);
    }
    if (skus) {
      const skuList = skus.split(',').map(s => s.trim()).filter(Boolean);
      if (skuList.length > 0) {
        conditions.push(`product_sku = ANY($${paramIndex++})`);
        params.push(skuList);
      }
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const dailyData = await tenantDb.query(
      `SELECT * FROM daily_data ${whereClause} ORDER BY date DESC LIMIT 200`,
      params
    );

    let productQuery = 'SELECT * FROM products';
    let productParams = [];
    if (skus) {
      const skuList = skus.split(',').map(s => s.trim()).filter(Boolean);
      if (skuList.length > 0) {
        productQuery += ' WHERE sku = ANY($1)';
        productParams.push(skuList);
      }
    }
    productQuery += ' ORDER BY sku';

    const products = await tenantDb.query(productQuery, productParams);
    const allSkus = await tenantDb.query('SELECT sku FROM products ORDER BY sku');

    res.json({
      client: client.name,
      sales: dailyData.rows,
      inventory: products.rows,
      availableSkus: allSkus.rows.map(r => r.sku),
    });

  } catch (err) {
    console.error('Client detail error:', err);
    res.status(500).json({ error: 'Could not fetch client data' });
  }
});

const {
  createOrganization,
  addConnectionToOrg,
  inviteMemberToOrg,
  getRoleIdByName,
  getDbConnectionId,
} = require('../utils/auth0Management');
const { provisionClientDatabase } = require('../utils/provisionDatabase');

// Create a brand new client: Auth0 org + database + tables + admin_db registration + invite
router.post('/clients/create', verifyToken, isSuperAdmin, async (req, res) => {
  const { name, email } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required' });
  }

  try {
    // 1. Create Auth0 Organization
    const orgSlug = name.toLowerCase().replace(/[^a-z0-9]/g, '-');
    const org = await createOrganization(orgSlug, name);

    // 2. Attach the existing DB connection to this org
    const connectionId = await getDbConnectionId();
    await addConnectionToOrg(org.id, connectionId);

    // 3. Create the client's database + tables
    const dbName = `client_${orgSlug.replace(/-/g, '_')}_db`;
    await provisionClientDatabase(dbName);

    // 4. Register the client in admin_db
    const result = await db.query(
      'INSERT INTO clients (name, auth0_org_id, db_name, domain) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, org.id, dbName, 'localhost:3000']
    );

    // 5. Invite the client's user as a "viewer"
    // 5. Invite the client's user as a "viewer" (best-effort — don't fail the whole request if this errors)
let inviteSent = false;
try {
  const viewerRoleId = await getRoleIdByName('viewer');
  await inviteMemberToOrg(org.id, email, viewerRoleId);
  inviteSent = true;
} catch (inviteErr) {
  console.error('Invite step failed (non-fatal):', inviteErr.response?.data || inviteErr.message);
}

res.json({
  success: true,
  client: result.rows[0],
  message: inviteSent
    ? `${name} created successfully. Invitation sent to ${email}.`
    : `${name} created successfully, but the invite email could not be sent (requires HTTPS domain). You'll need to manually add ${email} as a member in Auth0 for now.`,
});

  } catch (err) {
    console.error('Create client error:', err.response?.data || err.message);
    res.status(500).json({ error: 'Failed to create client', details: err.response?.data || err.message });
  }
});

// Add a new daily production/dispatch entry for a client
router.post('/clients/:clientId/daily-data', verifyToken, isSuperAdmin, async (req, res) => {
  const { getTenantPool } = require('../db');
  const { date, product_sku, opening_stock, production_qty, dispatch_qty, closing_stock, balance_after_dispatch, dispatch_percent, remarks } = req.body;

  if (!date || !product_sku) {
    return res.status(400).json({ error: 'Date and product SKU are required' });
  }

  try {
    const clientResult = await db.query('SELECT * FROM clients WHERE id = $1', [req.params.clientId]);
    if (clientResult.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    const client = clientResult.rows[0];
    const tenantDb = getTenantPool(client.db_name);

    const result = await tenantDb.query(
      `INSERT INTO daily_data (date, month, product_sku, opening_stock, production_qty, dispatch_qty, closing_stock, balance_after_dispatch, dispatch_percent, remarks)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [
        date,
        new Date(date).toLocaleString('en-US', { month: 'short', year: 'numeric' }),
        product_sku,
        opening_stock || 0,
        production_qty || 0,
        dispatch_qty || 0,
        closing_stock || 0,
        balance_after_dispatch || 0,
        dispatch_percent || 0,
        remarks || '',
      ]
    );

    // Upsert the products summary table to reflect new totals
    await tenantDb.query(
      `INSERT INTO products (sku, total_production, total_dispatch, balance, dispatch_percent)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (sku) DO UPDATE SET
         total_production = products.total_production + EXCLUDED.total_production,
         total_dispatch = products.total_dispatch + EXCLUDED.total_dispatch,
         balance = products.balance + EXCLUDED.balance,
         dispatch_percent = CASE
           WHEN (products.total_production + EXCLUDED.total_production) > 0
           THEN (products.total_dispatch + EXCLUDED.total_dispatch)::decimal / (products.total_production + EXCLUDED.total_production)
           ELSE 0
         END`,
      [product_sku, production_qty || 0, dispatch_qty || 0, balance_after_dispatch || 0, 0]
    );

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Add daily data error:', err);
    res.status(500).json({ error: 'Could not add entry' });
  }
});

// Update an existing daily entry
router.put('/clients/:clientId/daily-data/:entryId', verifyToken, isSuperAdmin, async (req, res) => {
  const { getTenantPool } = require('../db');
  const { date, product_sku, opening_stock, production_qty, dispatch_qty, closing_stock, balance_after_dispatch, dispatch_percent, remarks } = req.body;

  try {
    const clientResult = await db.query('SELECT * FROM clients WHERE id = $1', [req.params.clientId]);
    if (clientResult.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    const client = clientResult.rows[0];
    const tenantDb = getTenantPool(client.db_name);

    const result = await tenantDb.query(
      `UPDATE daily_data SET
         date = $1, product_sku = $2, opening_stock = $3, production_qty = $4,
         dispatch_qty = $5, closing_stock = $6, balance_after_dispatch = $7,
         dispatch_percent = $8, remarks = $9
       WHERE id = $10 RETURNING *`,
      [date, product_sku, opening_stock, production_qty, dispatch_qty, closing_stock, balance_after_dispatch, dispatch_percent, remarks || '', req.params.entryId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Entry not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update daily data error:', err);
    res.status(500).json({ error: 'Could not update entry' });
  }
});

// Delete a daily entry
router.delete('/clients/:clientId/daily-data/:entryId', verifyToken, isSuperAdmin, async (req, res) => {
  const { getTenantPool } = require('../db');

  try {
    const clientResult = await db.query('SELECT * FROM clients WHERE id = $1', [req.params.clientId]);
    if (clientResult.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    const client = clientResult.rows[0];
    const tenantDb = getTenantPool(client.db_name);

    await tenantDb.query('DELETE FROM daily_data WHERE id = $1', [req.params.entryId]);
    res.json({ success: true });
  } catch (err) {
    console.error('Delete daily data error:', err);
    res.status(500).json({ error: 'Could not delete entry' });
  }
});

// Add a brand new product
router.post('/clients/:clientId/products', verifyToken, isSuperAdmin, async (req, res) => {
  const { getTenantPool } = require('../db');
  const { sku } = req.body;

  if (!sku) {
    return res.status(400).json({ error: 'SKU is required' });
  }

  try {
    const clientResult = await db.query('SELECT * FROM clients WHERE id = $1', [req.params.clientId]);
    if (clientResult.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    const client = clientResult.rows[0];
    const tenantDb = getTenantPool(client.db_name);

    const result = await tenantDb.query(
      `INSERT INTO products (sku, total_production, total_dispatch, balance, dispatch_percent)
       VALUES ($1, 0, 0, 0, 0)
       ON CONFLICT (sku) DO NOTHING RETURNING *`,
      [sku]
    );

    res.json(result.rows[0] || { sku, message: 'Product already exists' });
  } catch (err) {
    console.error('Add product error:', err);
    res.status(500).json({ error: 'Could not add product' });
  }
});

// Update a product's summary directly
router.put('/clients/:clientId/products/:sku', verifyToken, isSuperAdmin, async (req, res) => {
  const { getTenantPool } = require('../db');
  const { total_production, total_dispatch, balance } = req.body;

  try {
    const clientResult = await db.query('SELECT * FROM clients WHERE id = $1', [req.params.clientId]);
    if (clientResult.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    const client = clientResult.rows[0];
    const tenantDb = getTenantPool(client.db_name);
    const dispatchPercent = total_production > 0 ? total_dispatch / total_production : 0;

    const result = await tenantDb.query(
      `UPDATE products SET total_production = $1, total_dispatch = $2, balance = $3, dispatch_percent = $4
       WHERE sku = $5 RETURNING *`,
      [total_production, total_dispatch, balance, dispatchPercent, req.params.sku]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update product error:', err);
    res.status(500).json({ error: 'Could not update product' });
  }
});

// Delete a product entirely
router.delete('/clients/:clientId/products/:sku', verifyToken, isSuperAdmin, async (req, res) => {
  const { getTenantPool } = require('../db');

  try {
    const clientResult = await db.query('SELECT * FROM clients WHERE id = $1', [req.params.clientId]);
    if (clientResult.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    const client = clientResult.rows[0];
    const tenantDb = getTenantPool(client.db_name);

    await tenantDb.query('DELETE FROM products WHERE sku = $1', [req.params.sku]);
    res.json({ success: true });
  } catch (err) {
    console.error('Delete product error:', err);
    res.status(500).json({ error: 'Could not delete product' });
  }
});

const { deleteOrganization } = require('../utils/auth0Management');
const { Client } = require('pg');

// Permanently delete a client: drops their database, deletes their Auth0 org, removes the admin_db row
router.delete('/clients/:clientId', verifyToken, isSuperAdmin, async (req, res) => {
  try {
    const clientResult = await db.query('SELECT * FROM clients WHERE id = $1', [req.params.clientId]);
    if (clientResult.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    const client = clientResult.rows[0];
    const errors = [];

    // 1. Delete the Auth0 Organization
    try {
      await deleteOrganization(client.auth0_org_id);
    } catch (err) {
      errors.push(`Auth0 org: ${err.response?.data?.message || err.message}`);
    }

    // 2. Drop the tenant database (must connect to a different db to drop this one)
    try {
      const { closeTenantPool } = require('../db');
      await closeTenantPool(client.db_name);

      const adminClient = new Client({
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: 'postgres',
      });
      await adminClient.connect();

      await adminClient.query(
        `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()`,
        [client.db_name]
      );
      await adminClient.query(`DROP DATABASE IF EXISTS ${client.db_name}`);
      await adminClient.end();
    } catch (err) {
      errors.push(`Database: ${err.message}`);
    }

    // 3. Remove the admin_db registry row
    await db.query('DELETE FROM clients WHERE id = $1', [req.params.clientId]);

    res.json({
      success: true,
      message: errors.length > 0
        ? `${client.name} removed, but with some issues: ${errors.join('; ')}`
        : `${client.name} permanently deleted — database, organization, and all records removed.`,
    });

  } catch (err) {
    console.error('Delete client error:', err);
    res.status(500).json({ error: 'Could not delete client' });
  }
});

module.exports = router;