// The products table in Supabase (Postgres): read and replace one crawl job's products.
// Columns map one to one to the Product fields; see supabase/migrations/0001_products.sql.

import { existsSync } from 'node:fs';
import postgres from 'postgres';
import { productFromRow, productToRow, type Product, type ProductRow } from '@jumeokbap/core';
import { ROOT } from './env';

/** Connection string from the environment, or from .env.local for local runs. */
function databaseUrl(): string {
  const envFile = `${ROOT}.env.local`;
  if (!process.env.SUPABASE_DB_URL && existsSync(envFile)) process.loadEnvFile(envFile);
  const url = process.env.SUPABASE_DB_URL;
  if (!url) throw new Error('SUPABASE_DB_URL is not set (environment or .env.local)');
  return url;
}

export type Sql = postgres.Sql;

export function connect(): Sql {
  // prepare: false — the Supabase pooler does not keep prepared statements between clients.
  return postgres(databaseUrl(), { max: 4, prepare: false, onnotice: () => {}, connect_timeout: 30 });
}

export { productFromRow as fromRow, productToRow as toRow, type ProductRow } from '@jumeokbap/core';

/** A job's products as stored, sorted by id (the shape the diff and report expect). */
export async function readProducts(sql: Sql, collector: string): Promise<Product[]> {
  const rows = await sql<ProductRow[]>`select * from public.products where collector = ${collector} order by id`;
  return rows.map(productFromRow);
}

/**
 * Replaces a job's products in one transaction: rows no longer collected are deleted and the
 * rest are inserted or updated. Locked rows (hand-corrected in the dashboard) are left as is.
 */
export async function writeProducts(sql: Sql, collector: string, products: readonly Product[]): Promise<void> {
  const rows = products.map((p) => productToRow(collector, p));
  await sql.begin(async (tx) => {
    const ids = rows.map((r) => r.id);
    await tx`delete from public.products where collector = ${collector} and not locked and not (id = any(${ids}))`;
    // Batches keep each statement well under the parameter limit.
    for (let i = 0; i < rows.length; i += 500) {
      const batch = rows.slice(i, i + 500);
      await tx`
        insert into public.products ${tx(batch)}
        on conflict (id) do update set
          collector = excluded.collector, name = excluded.name, variant = excluded.variant,
          category = excluded.category, stores = excluded.stores, maker = excluded.maker,
          food_type = excluded.food_type, serving_label = excluded.serving_label,
          serving_amount = excluded.serving_amount, serving_unit = excluded.serving_unit,
          kcal = excluded.kcal, protein = excluded.protein, sugar = excluded.sugar,
          sodium = excluded.sodium, sat_fat = excluded.sat_fat, carbs = excluded.carbs,
          fat = excluded.fat, trans_fat = excluded.trans_fat, cholesterol = excluded.cholesterol,
          caffeine = excluded.caffeine, price = excluded.price, image = excluded.image,
          source_type = excluded.source_type, source_ref = excluded.source_ref,
          checked_at = excluded.checked_at, updated_at = now()
        where not public.products.locked`;
    }
  });
}

/** Saves the crawl report, for review in the table editor instead of a pull request. */
export async function saveCrawlRun(sql: Sql, startedAt: Date, report: string, results: unknown): Promise<void> {
  await sql`insert into public.crawl_runs (started_at, finished_at, report, results)
            values (${startedAt}, now(), ${report}, ${sql.json(results as postgres.JSONValue)})`;
}
