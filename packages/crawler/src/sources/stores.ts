// Product lists from convenience-store sites: name, price, photo, and barcode (each site
// names the photo file after the barcode). The sites have no nutrition; processed.ts links
// each product to the nutrition DB.

import { fetchWithRetry } from '../http';
import { parseCuList } from './cu';
import type { StoreProduct, StoreSection } from './processed';

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const form = (fields: Record<string, string>) => ({
  method: 'POST',
  body: new URLSearchParams(fields),
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
});

// ---------------------------------------------------------------- CU

/** CU main categories past 간편식사 (10, read with FoodQR in cu.ts). 70 is household goods. */
const CU_SECTIONS: Record<string, StoreSection> = { '20': 'hot-food', '30': 'snack', '40': 'ice-cream', '50': 'food', '60': 'drink' };

export async function fetchCuCatalog(): Promise<StoreProduct[]> {
  const items = new Map<string, StoreProduct>();
  for (const [code, section] of Object.entries(CU_SECTIONS)) {
    for (let page = 1; page <= 120; page++) {
      const res = await fetchWithRetry(
        'https://cu.bgfretail.com/product/productAjax.do',
        form({ pageIndex: String(page), searchMainCategory: code, listType: '0', searchCondition: 'setA', codeParent: code }),
      );
      const found = parseCuList(await res.text()).filter((i) => !items.has(i.barcode));
      if (found.length === 0) break;
      for (const i of found) {
        items.set(i.barcode, { brand: 'cu', barcode: i.barcode, rawName: i.name, section, ...(i.price ? { price: i.price } : {}), ...(i.image ? { image: i.image } : {}) });
      }
      await pause(300);
    }
  }
  return [...items.values()];
}

// ---------------------------------------------------------------- 세븐일레븐

const price = (text: string | undefined) => {
  const n = Number((text ?? '').replace(/[^0-9]/g, ''));
  return n > 0 ? n : undefined;
};

/**
 * One item per <div class="pic_product">: the photo "/upload/product/8809274/510916.1.jpg"
 * gives barcode 8809274510916. Items shown with the default picture have no barcode.
 */
export function parseSevenList(html: string): StoreProduct[] {
  const products: StoreProduct[] = [];
  for (const block of html.split('class="pic_product"').slice(1)) {
    const name = block.match(/class='name'[^>]*>([^<]+)</)?.[1]?.trim();
    if (!name) continue;
    const photo = block.match(/<img src="(\/upload\/product\/(\d+)\/(\d+)\.\d+\.jpg)"/);
    const barcode = photo ? `${photo[2]}${photo[3]}` : undefined;
    const cost = price(block.match(/class='price'[^>]*>\s*<span>([^<]*)<\/span>/)?.[1]);
    products.push({
      brand: 'seven-eleven',
      ...(barcode && /^\d{8,14}$/.test(barcode) ? { barcode } : {}),
      rawName: name,
      section: 'food',
      ...(cost ? { price: cost } : {}),
      ...(photo ? { image: `https://www.7-eleven.co.kr${photo[1]}` } : {}),
    });
  }
  return products;
}

/** 1+1, 2+1, 증정, 할인 tabs of the event list: the store's best-known packaged goods. */
const SEVEN_TABS = ['1', '2', '3', '4'];

export async function fetchSevenCatalog(): Promise<StoreProduct[]> {
  const items = new Map<string, StoreProduct>();
  for (const tab of SEVEN_TABS) {
    for (let page = 1; page <= 120; page++) {
      const res = await fetchWithRetry(
        'https://www.7-eleven.co.kr/product/listMoreAjax.asp',
        form({ intPageSize: '13', intCurrPage: String(page), cateCd1: '', cateCd2: '', cateCd3: '', pTab: tab }),
      );
      const onPage = parseSevenList(await res.text());
      if (onPage.length === 0) break;
      for (const i of onPage) items.set(i.barcode ?? i.rawName, i);
      await pause(300);
    }
  }
  return [...items.values()];
}

// ---------------------------------------------------------------- 이마트24

/** One item: <img src=".../plu_image/500x500/8800348946549.JPG"> ... <a href="#none">QWER_콘에그햄샌드위치</a> ... 3,900 원 */
export function parseEmart24List(html: string, section: StoreSection): StoreProduct[] {
  const products: StoreProduct[] = [];
  for (const block of html.split('class="itemWrap"').slice(1)) {
    const img = block.match(/src="(https:\/\/[^"]*\/plu_image\/[^"]*\/(\d{8,14})\.(?:jpg|JPG|png|PNG))"/);
    const name = block.match(/class="itemtitle">\s*<p>\s*<a[^>]*>([^<]+)<\/a>/)?.[1]?.trim();
    if (!img || !name) continue;
    const cost = price(block.match(/class="price">([^<]*)</)?.[1]);
    products.push({ brand: 'emart24', barcode: img[2]!, rawName: name, section, ...(cost ? { price: cost } : {}), image: img[1]! });
  }
  return products;
}

/** 간편식(ff), PB 상품(pl), 행사 상품(event). */
const EMART24_LISTS: { path: string; section: StoreSection }[] = [
  { path: 'ff', section: 'meal' },
  { path: 'pl', section: 'food' },
  { path: 'event', section: 'food' },
];

export async function fetchEmart24Catalog(): Promise<StoreProduct[]> {
  const items = new Map<string, StoreProduct>();
  for (const { path, section } of EMART24_LISTS) {
    for (let page = 1; page <= 150; page++) {
      const res = await fetchWithRetry(`https://emart24.co.kr/goods/${path}?search=&page=${page}&category_seq=&align=`);
      const found = parseEmart24List(await res.text(), section).filter((i) => !items.has(i.barcode!));
      if (found.length === 0) break;
      for (const i of found) items.set(i.barcode!, i);
      await pause(300);
    }
  }
  return [...items.values()];
}
