/**
 * Migration runner using Supabase service role key via pg library
 * Run: npx ts-node -e "require('./run-migration')"
 * OR: node run-migration.cjs
 */
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

// We'll use supabase.rpc() calls to create tables by first creating a helper function
// Then use it to run our migration

async function createExecFunction() {
  // First, try to use an existing RPC function
  // If it doesn't exist, we need another approach
  const { data, error } = await supabase.rpc('version');
  if (!error) {
    console.log('RPC works, version:', data);
  }
  
  // Check if we can use the raw REST api to POST to /sql
  const resp = await fetch(`${process.env.SUPABASE_URL}/rest/v1/`, {
    headers: {
      'apikey': process.env.SUPABASE_SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`
    }
  });
  console.log('REST API status:', resp.status);
  const body = await resp.text();
  console.log('REST API body (first 200):', body.substring(0, 200));
}

async function createTableViaInsert() {
  // Strategy: Create the tables by using supabase's built-in schema management
  // The service role key should allow DDL via RPC if we create one
  
  // Alternative: Detect if table exists and use upsert pattern
  // Since we can't run DDL directly, let's check what RPCs exist
  
  const { data, error } = await supabase
    .schema('public')
    .rpc('version');
  
  console.log('schema rpc test:', error ? error.message : data);
}

async function main() {
  console.log('Supabase URL:', process.env.SUPABASE_URL);
  console.log('Service key (first 20):', process.env.SUPABASE_SERVICE_ROLE_KEY?.substring(0, 20));
  
  await createExecFunction();
}

main().catch(console.error);
