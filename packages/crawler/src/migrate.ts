// Applies supabase/migrations/*.sql to the database in name order, each file once.
// Applied files are recorded in public._migrations (RLS on, no policies: not readable by the site).
// Usage: npm run db:migrate

import { readFileSync, readdirSync } from 'node:fs';
import { ROOT } from './env';
import { connect } from './db';

const DIR = `${ROOT}supabase/migrations/`;

const sql = connect();
try {
  await sql`create table if not exists public._migrations (name text primary key, applied_at timestamptz not null default now())`;
  await sql`alter table public._migrations enable row level security`;
  const applied = new Set((await sql<{ name: string }[]>`select name from public._migrations`).map((r) => r.name));
  for (const file of readdirSync(DIR).filter((f) => f.endsWith('.sql')).sort()) {
    if (applied.has(file)) continue;
    await sql.begin(async (tx) => {
      await tx.unsafe(readFileSync(DIR + file, 'utf8'));
      await tx`insert into public._migrations (name) values (${file})`;
    });
    console.log(`applied ${file}`);
  }
  console.log('migrations up to date');
} finally {
  await sql.end();
}
