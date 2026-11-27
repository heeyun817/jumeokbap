// Downloads the processed-food (가공식품) rows of the MFDS nutrition DB into one compact
// JSON file, for matching convenience-store products by name.
// Usage: node scripts/research/download-processed-foods.mjs <envfile> <outfile>

import { writeFileSync } from 'node:fs';

const [envFile, outFile] = process.argv.slice(2);
process.loadEnvFile(envFile);
const key = process.env.DATA_GO_KR_SERVICE_KEY;
const URL_BASE = 'https://apis.data.go.kr/1471000/FoodNtrCpntDbInfo03/getFoodNtrCpntDbInq03';
const ROWS = 500;
const KEEP = ['FOOD_CD', 'FOOD_NM_KR', 'MAKER_NM', 'FOOD_CAT1_NM', 'FOOD_REF_NM', 'SERVING_SIZE', 'NUTRI_AMOUNT_SERVING', 'Z10500', 'ITEM_REPORT_NO', 'UPDATE_DATE',
  'AMT_NUM1', 'AMT_NUM3', 'AMT_NUM4', 'AMT_NUM6', 'AMT_NUM7', 'AMT_NUM13', 'AMT_NUM23', 'AMT_NUM24', 'AMT_NUM25'];

async function page(pageNo) {
  const u = new URL(URL_BASE);
  u.searchParams.set('serviceKey', key);
  u.searchParams.set('type', 'json');
  u.searchParams.set('numOfRows', String(ROWS));
  u.searchParams.set('pageNo', String(pageNo));
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(u, { signal: AbortSignal.timeout(60_000) });
      const json = await res.json();
      return json.body;
    } catch (error) {
      if (attempt === 4) throw error;
      await new Promise((r) => setTimeout(r, 3000 * attempt));
    }
  }
}

const first = await page(1);
const total = first.totalCount;
const pages = Math.ceil(total / ROWS);
const rows = [];
const keep = (items) => {
  for (const item of items ?? []) {
    if (item.DB_GRP_NM !== '가공식품') continue;
    rows.push(Object.fromEntries(KEEP.map((k) => [k, item[k] ?? null])));
  }
};
keep(first.items);
// A few pages at a time: one page takes several seconds, and there are about 700.
const CONCURRENCY = 6;
for (let start = 2; start <= pages; start += CONCURRENCY) {
  const batch = [];
  for (let p = start; p < start + CONCURRENCY && p <= pages; p++) batch.push(page(p));
  for (const body of await Promise.all(batch)) keep(body.items);
  if (Math.floor(start / 60) !== Math.floor((start + CONCURRENCY) / 60)) console.log(`page ${start + CONCURRENCY - 1}/${pages}, kept ${rows.length}`);
}
writeFileSync(outFile, JSON.stringify(rows));
console.log(`done: ${rows.length} processed foods of ${total}`);
