const router = require('express').Router();
const verifyToken = require('../middleware/verifyToken');

// Check if token is valid
router.get('/me', verifyToken, (req, res) => {
  res.json({
    user: req.auth,
    org_id: req.auth.org_id,
    role: req.auth['https://yourdomain.com/role']
  });
});

module.exports = router;