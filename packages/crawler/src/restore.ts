// Puts the products table back to a backup. Without --yes it only shows what the backup holds.
// Usage: npm run db:restore                                   (lists the backups in Storage)
//        npm run db:restore -- products-2026-12-07.json.gz    (shows that backup)
//        npm run db:restore -- products-2026-12-07.json.gz --yes   (replaces every product with it)
// A name is read from data/backups/ (or as a path) when the file is here, else from Storage.

import { existsSync, readFileSync } from 'node:fs';
import { BUCKET, restoreProducts, unpackBackup } from './backups';
import { connect } from './db';
import { ROOT } from './env';
import { download, listFiles } from './storage';

const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith('--'));

if (!target) {
  console.log(`backups in storage ${BUCKET}:`);
  for (const name of await listFiles(BUCKET)) console.log(`  ${name}`);
} else {
  const path = [target, `${ROOT}data/backups/${target}`].find((p) => existsSync(p));
  const backup = unpackBackup(path ? readFileSync(path) : await download(BUCKET, target));
  console.log(`${target}: ${backup.rows.length} products, made ${backup.createdAt}`);
  if (!args.includes('--yes')) {
    console.log('To replace every product in the database with this backup, run again with --yes.');
  } else {
    const sql = connect();
    try {
      await restoreProducts(sql, backup);
      console.log(`restored ${backup.rows.length} products`);
    } finally {
      await sql.end();
    }
  }
}
