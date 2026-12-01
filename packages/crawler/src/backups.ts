// Copies of the products table: every row as stored, including hidden, locked, and note
// (timestamps to the millisecond; the table keeps microseconds).
// Kept in the private Storage bucket "backups" for eight weeks, and in data/backups/ when
// made on this computer. See backup.ts and restore.ts.

import { gunzipSync, gzipSync } from 'node:zlib';
import type { ProductRow } from '@jumeokbap/core';
import type { Sql } from './db';

export const BUCKET = 'backups';
/** Backups older than this are removed from the bucket. */
export const KEEP_DAYS = 56;

export interface Backup {
  createdAt: string;
  table: 'products';
  rows: Record<string, unknown>[];
}

/** "products-2026-12-07.json.gz" for the day it was made (Korean date). */
export const backupName = (date: string) => `products-${date}.json.gz`;

const NAME = /^products-(\d{4}-\d{2}-\d{2})\.json\.gz$/;

/** Backup files made more than keepDays before today, oldest first. Other files are left alone. */
export function expiredBackups(names: readonly string[], today: string, keepDays = KEEP_DAYS): string[] {
  const cutoff = Date.parse(today) - keepDays * 86_400_000;
  return names
    .filter((name) => {
      const date = name.match(NAME)?.[1];
      return date !== undefined && Date.parse(date) < cutoff;
    })
    .sort();
}

export async function dumpProducts(sql: Sql): Promise<Backup> {
  const rows = await sql`select * from public.products order by id`;
  return { createdAt: new Date().toISOString(), table: 'products', rows: rows.map((row) => ({ ...row })) };
}

export const packBackup = (backup: Backup): Uint8Array => gzipSync(JSON.stringify(backup));

export function unpackBackup(data: Uint8Array): Backup {
  const backup = JSON.parse(gunzipSync(data).toString('utf8')) as Partial<Backup>;
  if (backup.table !== 'products' || !Array.isArray(backup.rows)) throw new Error('주먹밥 상품 백업 파일이 아닙니다');
  return backup as Backup;
}

/** Replaces every product with the backup's rows, in one transaction (all or nothing). */
export async function restoreProducts(sql: Sql, backup: Backup): Promise<void> {
  await sql.begin(async (tx) => {
    await tx`delete from public.products`;
    for (let i = 0; i < backup.rows.length; i += 500) {
      // Rows as the table gave them, so they go back column for column.
      const batch = backup.rows.slice(i, i + 500) as unknown as ProductRow[];
      await tx`insert into public.products ${tx(batch)}`;
    }
  });
}
