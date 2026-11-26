// Usage: node scripts/research/download-foodqr-list.mjs <envfile> <outfile>
// Downloads the whole FoodQR product list (getFoodQrProdList02) into a JSON file.
import { readFileSync, writeFileSync } from 'node:fs';

const [envFile, outFile] = process.argv.slice(2);
const key = readFileSync(envFile, 'utf8').match(/DATA_GO_KR_SERVICE_KEY=(.+)/)[1].trim();
const base = 'https://apis.data.go.kr/1471000/FoodQrInfoService02/getFoodQrProdList02';
const rows = 100;
const all = [];
let total = Infinity;
for (let page = 1; (page - 1) * rows < total; page++) {
  const params = new URLSearchParams({ serviceKey: key, type: 'json', numOfRows: String(rows), pageNo: String(page) });
  const res = await fetch(`${base}?${params}`);
  const json = await res.json();
  total = json.body.totalCount;
  all.push(...(json.body.items ?? []));
  process.stderr.write(`page ${page} -> ${all.length}/${total}\n`);
}
writeFileSync(outFile, JSON.stringify(all));
console.log('saved', all.length);
