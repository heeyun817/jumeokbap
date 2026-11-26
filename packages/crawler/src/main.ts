// Collects products from every source, writes data/products/*.json, and writes a
// review report to data/raw/crawl-report.md (used as the PR description).
// Usage: npm run crawl [-- brand ...]   (no brands = all)

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import {
  EndorsementFileSchema,
  EndorserFileSchema,
  ProductFileSchema,
  checkEndorsements,
  checkProduct,
  findDuplicateIds,
  type Product,
} from '@jumeokbap/core';
import { ROOT, serviceKey } from './env';
import { buildReport, type BrandResult } from './report';
import { fetchCuProducts } from './sources/cu';
import { MFDS_BRANDS, fetchBrand } from './sources/mfds';
import { PRODUCTS_DIR, diffProducts, looksBroken, readProducts, serializeProducts, writeProducts } from './store';

interface Job {
  brand: string;
  collect: () => Promise<Product[]>;
}

function jobs(key: string): Job[] {
  return [
    ...MFDS_BRANDS.map(({ maker, brand }) => ({ brand, collect: () => fetchBrand(key, maker, brand) })),
    { brand: 'cu', collect: () => fetchCuProducts(key) },
  ];
}

async function runJob({ brand, collect }: Job): Promise<BrandResult> {
  const before = readProducts(brand);
  let after: Product[];
  try {
    after = ProductFileSchema.parse(await collect());
  } catch (error) {
    return { brand, status: 'failed', reason: error instanceof Error ? error.message : String(error), total: before.length, issues: [] };
  }
  const duplicates = findDuplicateIds(after);
  if (duplicates.length) {
    return { brand, status: 'failed', reason: `중복 id: ${duplicates.join(', ')}`, total: before.length, issues: [] };
  }
  const issues = after.flatMap(checkProduct);
  const diff = diffProducts(before, after);
  if (looksBroken(before, after)) {
    const reason = `상품 수가 ${before.length} → ${after.length}로 급감. 출처 문제일 수 있어 저장하지 않음`;
    return { brand, status: 'skipped', reason, total: before.length, diff, issues };
  }
  const unchanged = before.length > 0 && serializeProducts(before) === serializeProducts(after);
  if (!unchanged) writeProducts(brand, after);
  return { brand, status: unchanged ? 'unchanged' : 'written', total: after.length, diff, issues };
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(`${ROOT}${path}`, 'utf8'));
}

async function main() {
  const only = new Set(process.argv.slice(2));
  const selected = jobs(serviceKey()).filter((j) => only.size === 0 || only.has(j.brand));
  const results: BrandResult[] = [];
  for (const job of selected) {
    const result = await runJob(job);
    console.log(`${job.brand}: ${result.status} (${result.total})${result.reason ? ` - ${result.reason}` : ''}`);
    results.push(result);
  }

  const allProducts = existsSync(PRODUCTS_DIR)
    ? readdirSync(PRODUCTS_DIR)
        .filter((f) => f.endsWith('.json'))
        .flatMap((f) => readProducts(f.slice(0, -'.json'.length)))
    : [];
  const endorsementIssues = checkEndorsements(
    EndorsementFileSchema.parse(readJson('data/endorsements.json')),
    EndorserFileSchema.parse(readJson('data/endorsers.json')),
    allProducts,
  );

  const report = buildReport(results, endorsementIssues);
  mkdirSync(`${ROOT}data/raw`, { recursive: true });
  writeFileSync(`${ROOT}data/raw/crawl-report.md`, report);
  console.log('\nreport: data/raw/crawl-report.md');
  if (results.length > 0 && results.every((r) => r.status === 'failed')) process.exitCode = 1;
}

await main();
