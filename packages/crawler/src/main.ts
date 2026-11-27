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
import { PHOTO_SOURCES } from './photos/index';
import { attachPhotos, keepPreviousPhotos, type PhotoEntry } from './photos/match';
import { buildReport, type BrandResult, type PhotoStatus } from './report';
import { keepCheckedDates } from './sites/common';
import { SITE_SOURCES } from './sites/index';
import { fetchConvenienceGoods } from './sources/convenience';
import { fetchCuProducts } from './sources/cu';
import { MFDS_BRANDS, fetchBrand } from './sources/mfds';
import { PRODUCTS_DIR, diffProducts, looksBroken, readProducts, serializeProducts, writeProducts } from './store';

interface Job {
  brand: string;
  /** Products from the source. Gets last run's products to carry over unchanged dates. */
  collect: (before: Product[]) => Promise<Product[]>;
  /** Photos from the brand's own site, matched to products by name. */
  photos?: () => Promise<PhotoEntry[]>;
}

function jobs(key: string): Job[] {
  return [
    ...MFDS_BRANDS.map(({ maker, brand }): Job => {
      const site = SITE_SOURCES[brand];
      // The brand's own menu, when it lists nutrition; otherwise the public DB plus photos.
      if (site) return { brand, collect: async (before) => keepCheckedDates(await site(), before) };
      return {
        brand,
        collect: () => fetchBrand(key, maker, brand),
        ...(PHOTO_SOURCES[brand] ? { photos: PHOTO_SOURCES[brand] } : {}),
      };
    }),
    { brand: 'cu', collect: () => fetchCuProducts(key) },
    // Packaged goods at CU, 세븐일레븐, 이마트24, one file because one product is sold at several stores.
    { brand: 'convenience', collect: () => fetchConvenienceGoods(key) },
  ];
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Adds photos; if the photo source fails, keeps the photos from the last run. */
async function addPhotos(job: Job, products: Product[], before: Product[]): Promise<{ products: Product[]; photos: PhotoStatus }> {
  if (!job.photos) return { products, photos: { matched: products.filter((p) => p.image).length, total: products.length } };
  try {
    const entries = await job.photos();
    if (entries.length === 0) throw new Error('사진 목록이 비어 있음 (사이트 구조 변경 가능성)');
    const result = attachPhotos(products, entries);
    return { products: result.products, photos: { matched: result.matched, total: products.length } };
  } catch (error) {
    const kept = keepPreviousPhotos(products, before);
    return { products: kept, photos: { matched: kept.filter((p) => p.image).length, total: kept.length, error: message(error) } };
  }
}

/**
 * For a brand whose own menu we read, a product the menu does not show (no photo matched)
 * is no longer sold: the nutrition DB keeps old menu items for years. Those are left out.
 */
const onMenu = (job: Job, products: readonly Product[]) => (job.photos ? products.filter((p) => p.image) : [...products]);

async function runJob(job: Job): Promise<BrandResult> {
  const { brand } = job;
  const before = readProducts(brand);
  let collected: Product[];
  let after: Product[];
  let photos: PhotoStatus;
  try {
    ({ products: collected, photos } = await addPhotos(job, await job.collect(before), before));
    after = ProductFileSchema.parse(onMenu(job, collected));
  } catch (error) {
    return { brand, status: 'failed', reason: message(error), total: before.length, issues: [] };
  }
  const duplicates = findDuplicateIds(after);
  if (duplicates.length) {
    return { brand, status: 'failed', reason: `중복 id: ${duplicates.join(', ')}`, total: before.length, issues: [] };
  }
  const issues = after.flatMap(checkProduct);
  const diff = diffProducts(before, after);
  // Compare menu to menu, so the first run that leaves out discontinued items is not a "drop".
  const beforeOnMenu = onMenu(job, before);
  if (looksBroken(before, collected) || looksBroken(beforeOnMenu, after)) {
    const reason = `상품 수가 ${beforeOnMenu.length} → ${after.length}로 급감. 출처 문제일 수 있어 저장하지 않음`;
    return { brand, status: 'skipped', reason, total: before.length, diff, issues, photos };
  }
  const unchanged = before.length > 0 && serializeProducts(before) === serializeProducts(after);
  if (!unchanged) writeProducts(brand, after);
  return { brand, status: unchanged ? 'unchanged' : 'written', total: after.length, diff, issues, photos };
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
