/**
 * Creates missing tables via Supabase's /sql REST endpoint (available in Supabase >= 2024)
 */
const https = require('https');
require('dotenv').config();

const PROJECT_REF = process.env.SUPABASE_URL.replace('https://', '').replace('.supabase.co', '');
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

function httpsRequest(options, body) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function runSQL(sql, description) {
  console.log(`\n--- Running: ${description} ---`);
  
  // Try /sql endpoint  
  const body = JSON.stringify({ sql });
  const result = await httpsRequest({
    hostname: `${PROJECT_REF}.supabase.co`,
    port: 443,
    path: `/rest/v1/sql`,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SERVICE_KEY,
      'Authorization': `Bearer ${SERVICE_KEY}`,
      'Content-Length': Buffer.byteLength(body)
    }
  }, body);
  
  console.log(`Status: ${result.status}`);
  if (result.status >= 400) {
    console.log(`Error: ${result.body.substring(0, 300)}`);
    return false;
  }
  console.log(`Success: ${result.body.substring(0, 100)}`);
  return true;
}

async function tryManagementAPI(sql, description) {
  console.log(`\n--- Management API: ${description} ---`);
  const body = JSON.stringify({ query: sql });
  const result = await httpsRequest({
    hostname: 'api.supabase.com',
    port: 443,
    path: `/v1/projects/${PROJECT_REF}/database/query`,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${SERVICE_KEY}`,
      'Content-Length': Buffer.byteLength(body)
    }
  }, body);
  console.log(`Status: ${result.status}`);
  console.log(`Body: ${result.body.substring(0, 300)}`);
  return result.status < 400;
}

async function main() {
  console.log(`Project: ${PROJECT_REF}`);
  
  // Test both endpoints
  await runSQL('SELECT 1 as test', 'connectivity test');
  await tryManagementAPI('SELECT 1 as test', 'management API test');
}

main().catch(console.error);
