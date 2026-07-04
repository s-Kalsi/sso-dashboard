const router = require('express').Router();
const verifyToken = require('../middleware/verifyToken');
const tenantResolver = require('../middleware/tenantResolver');
const { getTenantPool } = require('../db');

// Get dashboard data for logged in customer, with optional filters
router.get('/data', verifyToken, tenantResolver, async (req, res) => {
  try {
    const tenantDb = getTenantPool(req.tenant.db_name);
    const { from, to, skus } = req.query;

    // Build dynamic WHERE clause for daily_data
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

    // Product summary respects the same SKU filter, but not date (it's a lifetime total)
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

    // Always return the full SKU list (unfiltered) so the filter dropdown has all options
    const allSkus = await tenantDb.query('SELECT sku FROM products ORDER BY sku');

    res.json({
      client: req.tenant.name,
      sales: dailyData.rows,
      inventory: products.rows,
      availableSkus: allSkus.rows.map(r => r.sku),
    });

  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: 'Could not fetch dashboard data' });
  }
});

module.exports = router;