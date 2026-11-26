// Usage: node scripts/research/query-nutrition-db.mjs <envfile> [KEY=VALUE ...]
// Queries the 식품영양성분DB API and prints a compact view of each item.
import { readFileSync } from 'node:fs';

const [envFile, ...pairs] = process.argv.slice(2);
const env = Object.fromEntries(
  readFileSync(envFile, 'utf8').split(/\r?\n/).filter(Boolean).map((l) => {
    const i = l.indexOf('=');
    return [l.slice(0, i), l.slice(i + 1)];
  }),
);
const params = new URLSearchParams({
  serviceKey: env.DATA_GO_KR_SERVICE_KEY,
  pageNo: '1',
  numOfRows: '5',
  type: 'json',
});
let full = false;
for (const p of pairs) {
  if (p === '--full') { full = true; continue; }
  const i = p.indexOf('=');
  params.set(p.slice(0, i), p.slice(i + 1));
}
const url = `https://apis.data.go.kr/1471000/FoodNtrCpntDbInfo03/getFoodNtrCpntDbInq03?${params}`;
const res = await fetch(url);
const text = await res.text();
let json;
try { json = JSON.parse(text); } catch { console.log(res.status, text.slice(0, 500)); process.exit(1); }
const body = json.body ?? json.response?.body;
console.log('status', res.status, json.header?.resultCode, json.header?.resultMsg, 'total', body?.totalCount);
for (const it of body?.items ?? []) {
  if (full) { console.log(JSON.stringify(it)); continue; }
  const pick = (k) => it[k];
  console.log([
    pick('DB_GRP_NM'), pick('DB_CLASS_NM'), pick('FOOD_CAT1_NM'), '|', pick('FOOD_NM_KR'),
    '| maker:', pick('MAKER_NM'), '| seller:', pick('SELLER_MANUFAC_NM'), '| imp:', pick('IMP_MANUFAC_NM'),
    '| serving:', pick('SERVING_SIZE'), 'nutriServ:', pick('NUTRI_AMOUNT_SERVING'), 'weight:', pick('Z10500'),
    '| N1..N13:', [1,2,3,4,5,6,7,8,9,10,11,12,13].map((n) => it[`AMT_NUM${n}`]).join(','),
    '| N23,24:', it.AMT_NUM23, it.AMT_NUM24,
    '| src:', pick('SUB_REF_NAME'), pick('CRT_MTH_NM'), pick('UPDATE_DATE'),
  ].join(' '));
}
