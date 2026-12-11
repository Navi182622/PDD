const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function main() {
  // Check if exec_sql RPC exists
  const { data: rpcTest, error: rpcErr } = await supabase.rpc('exec_sql', { sql_query: 'SELECT 1' });
  console.log('exec_sql RPC:', rpcErr ? 'NOT FOUND - ' + rpcErr.message : 'EXISTS: ' + JSON.stringify(rpcTest));

  // Try pg_catalog.pg_proc to see available functions
  const { data: funcs, error: funcErr } = await supabase
    .from('pg_catalog.pg_proc')
    .select('proname')
    .like('proname', 'exec%')
    .limit(10);
  console.log('pg functions:', funcErr ? funcErr.message : JSON.stringify(funcs));

  // Try using pgmeta endpoint
  const resp = await fetch(`${process.env.SUPABASE_URL}/pg/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': process.env.SUPABASE_SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`
    },
    body: JSON.stringify({ query: 'SELECT 1' })
  });
  console.log('pgmeta status:', resp.status, await resp.text());
}

main().catch(console.error);
