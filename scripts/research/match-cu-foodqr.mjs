// Usage: node scripts/research/match-cu-foodqr.mjs <cu.json> <foodqr.json>
// Reports how many CU ready meals can be matched to FoodQR entries.
// A match is an exact barcode (padded to 14 digits), or the same normalized name
// with the same GS1 company prefix (first 8 digits of the 14-digit barcode).
import { readFileSync } from 'node:fs';

const [cuFile, fqFile] = process.argv.slice(2);
const cu = JSON.parse(readFileSync(cuFile, 'utf8'));
const fq = JSON.parse(readFileSync(fqFile, 'utf8'));

const pad = (b) => b.padStart(14, '0');
// CU names start with a type prefix such as "도)" or "김)".
const typeOf = (name) => name.match(/^([^)]*)\)/)?.[1] ?? '기타';
const norm = (s) => (s ?? '').replace(/^[^)]*\)/, '').replace(/[\s()[\]&]/g, '').toLowerCase();

const byBarcode = new Map(fq.map((x) => [x.BRCD_NO, x]));
const byName = new Map();
for (const x of fq) {
  const k = norm(x.PRDCT_NM);
  if (!byName.has(k)) byName.set(k, []);
  byName.get(k).push(x);
}

const perType = {};
let barcodeHits = 0;
let nameHits = 0;
for (const c of cu) {
  const t = typeOf(c.name);
  perType[t] ??= { total: 0, matched: 0 };
  perType[t].total++;
  const b = pad(c.barcode);
  if (byBarcode.has(b)) {
    barcodeHits++;
    perType[t].matched++;
  } else if ((byName.get(norm(c.name)) ?? []).some((x) => x.BRCD_NO.slice(0, 8) === b.slice(0, 8))) {
    nameHits++;
    perType[t].matched++;
  }
}

const matched = barcodeHits + nameHits;
console.log(`CU ready meals: ${cu.length}`);
console.log(`matched: ${matched} (${((matched / cu.length) * 100).toFixed(1)}%) = barcode ${barcodeHits} + name/prefix ${nameHits}`);
for (const [t, { total, matched: m }] of Object.entries(perType)) console.log(`  ${t}: ${m}/${total}`);
