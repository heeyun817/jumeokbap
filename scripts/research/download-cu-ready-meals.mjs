// Usage: node scripts/research/download-cu-ready-meals.mjs <outfile>
// Collects the CU 간편식사 (category 10) product list: name, price, barcode (from image filename).
import { writeFileSync } from 'node:fs';

const [outFile] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const items = new Map();
for (let page = 1; page <= 40; page++) {
  const body = new URLSearchParams({
    pageIndex: String(page), searchMainCategory: '10', listType: '0',
    searchCondition: 'setA', codeParent: '10',
  });
  const res = await fetch('https://cu.bgfretail.com/product/productAjax.do', {
    method: 'POST', body, headers: { 'User-Agent': 'Mozilla/5.0', 'Content-Type': 'application/x-www-form-urlencoded' },
  });
  const html = await res.text();
  const blocks = html.split(/<li class="prod_list"/).slice(1);
  if (blocks.length === 0) break;
  let added = 0;
  for (const b of blocks) {
    const barcode = b.match(/product\/(\d{8,14})\.(?:jpg|png)/i)?.[1];
    const name = b.match(/class="name"[^>]*>\s*<p>([^<]+)</)?.[1]?.trim();
    const price = b.match(/class="price"[^>]*>\s*<strong>([\d,]+)</)?.[1];
    const gdIdx = b.match(/view\((\d+)\)/)?.[1];
    if (barcode && !items.has(barcode)) { items.set(barcode, { barcode, name, price, gdIdx }); added++; }
  }
  process.stderr.write(`page ${page}: ${blocks.length} blocks, +${added}, total ${items.size}\n`);
  if (added === 0) break;
  await sleep(700);
}
writeFileSync(outFile, JSON.stringify([...items.values()]));
console.log('saved', items.size);
