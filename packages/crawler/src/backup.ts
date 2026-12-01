// Saves a copy of the products table to data/backups/ and to the private Storage bucket
// "backups", then removes bucket copies older than eight weeks. Runs weekly on GitHub Actions
// (.github/workflows/backup.yml); run it here too to keep a copy on this computer.
// Usage: npm run db:backup [-- --local-only]

import { mkdirSync, writeFileSync } from 'node:fs';
import { BUCKET, backupName, dumpProducts, expiredBackups, packBackup } from './backups';
import { connect } from './db';
import { ROOT } from './env';
import { todayInKorea } from './sites/common';
import { listFiles, removeFiles, upload } from './storage';

const localOnly = process.argv.includes('--local-only');
const sql = connect();
try {
  const backup = await dumpProducts(sql);
  const data = packBackup(backup);
  const today = todayInKorea();
  const name = backupName(today);
  mkdirSync(`${ROOT}data/backups`, { recursive: true });
  writeFileSync(`${ROOT}data/backups/${name}`, data);
  console.log(`${backup.rows.length} products, ${Math.round(data.length / 1024)} KB -> data/backups/${name}`);
  if (!localOnly) {
    await upload(BUCKET, name, data, 'application/gzip');
    const expired = expiredBackups(await listFiles(BUCKET), today);
    await removeFiles(BUCKET, expired);
    console.log(`saved to storage ${BUCKET}/${name}${expired.length ? `; removed ${expired.join(', ')}` : ''}`);
  }
} finally {
  await sql.end();
}
