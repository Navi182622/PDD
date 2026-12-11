const https = require('https');

// Supabase project ref extracted from URL: kjcjjgsqarjavsccnzlr
const PROJECT_REF = 'kjcjjgsqarjavsccnzlr';
const SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtqY2pqZ3NxYXJqYXZzY2NuemxyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4NzA3MDg0NSwiZXhwIjoyMTAyNjQ2ODQ1fQ.cYVrSKnMxWupo-uALuE7OnRZKMeJCRKgunuxywrBuMw';

// The Supabase REST API for querying — we'll use the pg REST endpoint
// Actually, let's use the /rest/v1/ with RPC to create a helper function first
// OR use the direct database connection via the pg library

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  `https://${PROJECT_REF}.supabase.co`,
  SERVICE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

// Strategy: Create an RPC function that can execute SQL, then use it
// Actually, the admin endpoint for Supabase is the management API at api.supabase.com
// But that requires a personal access token, not service key

// Best approach: use pg (postgres) library directly
const { Pool } = require('pg');

// Supabase PostgreSQL connection string
// For direct DB access: postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres
// We need the DB password - let's try via the REST /sql endpoint

function httpsPost(hostname, path, headers, body) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(body);
    const options = {
      hostname,
      port: 443,
      path,
      method: 'POST',
      headers: {
        ...headers,
        'Content-Length': Buffer.byteLength(postData)
      }
    };
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

async function main() {
  // Try Supabase's /sql endpoint (available in newer Supabase versions)
  const sql = `SELECT current_database(), version();`;
  
  const result = await httpsPost(
    `${PROJECT_REF}.supabase.co`,
    '/rest/v1/sql',
    {
      'Content-Type': 'application/json',
      'apikey': SERVICE_KEY,
      'Authorization': `Bearer ${SERVICE_KEY}`,
    },
    { query: sql }
  );
  
  console.log('Status:', result.status);
  console.log('Body:', result.body.substring(0, 500));
}

main().catch(console.error);
