// Collects products from every source, writes them to the products table (Supabase),
// and records a review report in crawl_runs (also data/raw/crawl-report.md, and the
// GitHub Actions job summary when run there).
// Usage: npm run crawl [-- brand ...]   (no brands = all)

import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import {
  ProductFileSchema,
  checkProduct,
  findDuplicateIds,
  type Product,
} from '@jumeokbap/core';
import { connect, readProducts, saveCrawlRun, writeProducts, type Sql } from './db';
import { ROOT, serviceKey } from './env';
import { PHOTO_SOURCES } from './photos/index';
import { attachPhotos, keepPreviousPhotos, type PhotoEntry } from './photos/match';
import { buildReport, type BrandResult, type PhotoStatus } from './report';
import { keepCheckedDates } from './sites/common';
import { SITE_SOURCES } from './sites/index';
import { fetchConvenienceGoods } from './sources/convenience';
import { fetchCuProducts } from './sources/cu';
import { MFDS_BRANDS, fetchBrand } from './sources/mfds';
import { PIZZA_BRANDS, fetchPizzaBrand } from './sources/pizza';
import { CHICKEN_BRANDS, fetchChickenBrand } from './sources/chicken';
import { BAKERY_BRANDS, fetchBakeryBrand } from './sources/bakery';
import { diffProducts, looksBroken, serializeProducts } from './store';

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
    // Pizza chains: one product per pizza, per slice. With a menu page, only pizzas on it are kept.
    ...PIZZA_BRANDS.map((spec): Job => ({
      brand: spec.brand,
      collect: () => fetchPizzaBrand(key, spec),
      ...(PHOTO_SOURCES[spec.brand] ? { photos: PHOTO_SOURCES[spec.brand] } : {}),
    })),
    // Chicken chains in the public DB: per 100 g; only items on the brand's menu page are kept.
    ...CHICKEN_BRANDS.map((spec): Job => ({
      brand: spec.brand,
      collect: () => fetchChickenBrand(key, spec),
      ...(PHOTO_SOURCES[spec.brand] ? { photos: PHOTO_SOURCES[spec.brand] } : {}),
    })),
    // Bakery chains: per item. With a menu source, only items on it are kept.
    ...BAKERY_BRANDS.map((spec): Job => ({
      brand: spec.brand,
      collect: () => fetchBakeryBrand(key, spec),
      ...(PHOTO_SOURCES[spec.brand] ? { photos: PHOTO_SOURCES[spec.brand] } : {}),
    })),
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

async function runJob(sql: Sql, job: Job): Promise<BrandResult> {
  const { brand } = job;
  const before = await readProducts(sql, brand);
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
  if (!unchanged) await writeProducts(sql, brand, after);
  return { brand, status: unchanged ? 'unchanged' : 'written', total: after.length, diff, issues, photos };
}

async function main() {
  const startedAt = new Date();
  const only = new Set(process.argv.slice(2));
  const selected = jobs(serviceKey()).filter((j) => only.size === 0 || only.has(j.brand));
  const sql = connect();
  try {
    const results: BrandResult[] = [];
    for (const job of selected) {
      const result = await runJob(sql, job);
      console.log(`${job.brand}: ${result.status} (${result.total})${result.reason ? ` - ${result.reason}` : ''}`);
      results.push(result);
    }

    const report = buildReport(results);
    // A short summary per job; the full lists are in the report text.
    const summary = results.map(({ diff, issues, ...r }) => ({
      ...r,
      added: diff?.added.length ?? 0,
      removed: diff?.removed.length ?? 0,
      changed: diff?.changed.length ?? 0,
      issues: issues.length,
    }));
    await saveCrawlRun(sql, startedAt, report, summary);
    mkdirSync(`${ROOT}data/raw`, { recursive: true });
    writeFileSync(`${ROOT}data/raw/crawl-report.md`, report);
    // On GitHub Actions the report also shows on the run's summary page.
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
    console.log('\nreport: data/raw/crawl-report.md and table crawl_runs');
    if (results.length > 0 && results.every((r) => r.status === 'failed')) process.exitCode = 1;
  } finally {
    await sql.end();
  }
}

await main();
