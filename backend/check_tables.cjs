const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://kjcjjgsqarjavsccnzlr.supabase.co';
const SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtqY2pqZ3NxYXJqYXZzY2NuemxyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4NzA3MDg0NSwiZXhwIjoyMTAyNjQ2ODQ1fQ.cYVrSKnMxWupo-uALuE7OnRZKMeJCRKgunuxywrBuMw';

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

async function main() {
  const tests = [
    { table: 'subscriptions', label: 'subscriptions' },
    { table: 'goals', label: 'goals' },
    { table: 'savings_challenges', label: 'savings_challenges' },
  ];

  for (const { table, label } of tests) {
    const { data, error } = await supabase.from(table).select('count').limit(1);
    if (error) {
      console.log(`${label}: MISSING - ${error.message}`);
    } else {
      console.log(`${label}: EXISTS OK`);
    }
  }
}

main().catch(console.error);
