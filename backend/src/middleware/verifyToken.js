// verifyToken.js[cite: 2]
const { expressjwt: jwt } = require('express-jwt');
const jwksRsa = require('jwks-rsa');

const verifyToken = jwt({
  secret: jwksRsa.expressJwtSecret({
    cache: true,
    rateLimit: true,
    jwksRequestsPerMinute: 5,
    jwksUri: `https://${process.env.AUTH0_DOMAIN}/.well-known/jwks.json`
  }),
  // This must match the audience sent by page.tsx[cite: 2, 4]
  audience: process.env.AUTH0_AUDIENCE, 
  issuer: `https://${process.env.AUTH0_DOMAIN}/`,
  algorithms: ['RS256'],
  requestProperty: 'auth'
});

module.exports = verifyToken;