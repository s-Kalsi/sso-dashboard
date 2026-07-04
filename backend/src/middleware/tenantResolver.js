const db = require('../db');

const tenantResolver = async (req, res, next) => {
  try {
    // Get org_id from Auth0 JWT token
    const orgId = req.auth?.org_id;
    
    if (!orgId) {
      return res.status(403).json({ error: 'No organization found' });
    }

    // Look up client database connection from admin_db
    const result = await db.query(
      'SELECT * FROM clients WHERE auth0_org_id = $1',
      [orgId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    // Attach client info to request
    req.tenant = result.rows[0];
    next();
    
  } catch (err) {
    console.error('Tenant resolution error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = tenantResolver;