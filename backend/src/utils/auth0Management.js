const axios = require('axios');

let cachedToken = null;
let tokenExpiry = 0;

// Get an access token for the Management API (cached until it expires)
async function getManagementToken() {
  if (cachedToken && Date.now() < tokenExpiry) {
    return cachedToken;
  }

  const response = await axios.post(`https://${process.env.AUTH0_DOMAIN}/oauth/token`, {
    client_id: process.env.AUTH0_M2M_CLIENT_ID,
    client_secret: process.env.AUTH0_M2M_CLIENT_SECRET,
    audience: `https://${process.env.AUTH0_DOMAIN}/api/v2/`,
    grant_type: 'client_credentials',
  });

  cachedToken = response.data.access_token;
  tokenExpiry = Date.now() + (response.data.expires_in - 60) * 1000; // refresh 1 min early

  return cachedToken;
}

// Create a new Organization
async function createOrganization(name, displayName) {
  const token = await getManagementToken();

  const response = await axios.post(
    `https://${process.env.AUTH0_DOMAIN}/api/v2/organizations`,
    {
      name: name, // must be lowercase, no spaces, unique
      display_name: displayName,
    },
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  return response.data; // contains the new org's id
}

// Add the Username-Password-Authentication connection to the org
async function addConnectionToOrg(orgId, connectionId) {
  const token = await getManagementToken();

  await axios.post(
    `https://${process.env.AUTH0_DOMAIN}/api/v2/organizations/${orgId}/enabled_connections`,
    {
      connection_id: connectionId,
      assign_membership_on_login: true,
    },
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
}

// Add a member (by email -> must already exist as an Auth0 user, OR we invite them)
async function inviteMemberToOrg(orgId, email, roleId) {
  const token = await getManagementToken();

  // Create an organization invitation - Auth0 sends the email automatically
  const response = await axios.post(
    `https://${process.env.AUTH0_DOMAIN}/api/v2/organizations/${orgId}/invitations`,
    {
      inviter: { name: 'SSO Dashboard Admin' },
      invitee: { email: email },
      client_id: process.env.AUTH0_LOGIN_CLIENT_ID,
      roles: [roleId],
      send_invitation_email: true,
    },
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  return response.data;
}

// Get the role ID for a given role name (e.g. "viewer")
async function getRoleIdByName(roleName) {
  const token = await getManagementToken();

  const response = await axios.get(`https://${process.env.AUTH0_DOMAIN}/api/v2/roles`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  const role = response.data.find((r) => r.name === roleName);
  if (!role) throw new Error(`Role "${roleName}" not found in Auth0`);

  return role.id;
}

// Get the connection ID for Username-Password-Authentication
async function getDbConnectionId() {
  const token = await getManagementToken();

  const response = await axios.get(`https://${process.env.AUTH0_DOMAIN}/api/v2/connections`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  const conn = response.data.find((c) => c.name === 'Username-Password-Authentication');
  if (!conn) throw new Error('Username-Password-Authentication connection not found');

  return conn.id;
}

// Permanently delete an Organization
async function deleteOrganization(orgId) {
  const token = await getManagementToken();

  await axios.delete(
    `https://${process.env.AUTH0_DOMAIN}/api/v2/organizations/${orgId}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
}

module.exports = {
  createOrganization,
  addConnectionToOrg,
  inviteMemberToOrg,
  getRoleIdByName,
  getDbConnectionId,
  deleteOrganization,
};