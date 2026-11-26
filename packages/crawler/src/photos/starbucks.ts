// Starbucks Korea publishes each menu category as JSON at /upload/json/menu/<code>.js.

import { fetchWithRetry } from '../http';
import type { PhotoEntry } from './match';

/** Drink and food category codes from starbucks.co.kr/menu/drink_list.do and food_list.do. */
const CATEGORY_CODES = [
  'W0000003', 'W0000004', 'W0000005', 'W0000012', 'W0000022', 'W0000053', 'W0000060', 'W0000061',
  'W0000062', 'W0000075', 'W0000171', 'W0000422', 'W0000575', 'W0000013', 'W0000032', 'W0000033',
  'W0000054', 'W0000055', 'W0000056', 'W0000064', 'W0000123', 'W0000347', 'W0000576',
];

interface StarbucksItem {
  product_NM?: string;
  img_UPLOAD_PATH?: string;
  file_PATH?: string;
}

export function parseStarbucksMenu(json: unknown): PhotoEntry[] {
  const list = (json as { list?: StarbucksItem[] })?.list ?? [];
  return list.flatMap((item) =>
    item.product_NM && item.img_UPLOAD_PATH && item.file_PATH
      ? [{ name: item.product_NM.trim(), image: encodeURI(`${item.img_UPLOAD_PATH}${item.file_PATH}`) }]
      : [],
  );
}

export async function fetchStarbucksPhotos(): Promise<PhotoEntry[]> {
  const entries: PhotoEntry[] = [];
  for (const code of CATEGORY_CODES) {
    try {
      const res = await fetchWithRetry(`https://www.starbucks.co.kr/upload/json/menu/${code}.js`, {}, 2);
      entries.push(...parseStarbucksMenu(JSON.parse(await res.text())));
    } catch {
      // Some codes are section headers without a menu file; skip them.
    }
  }
  return entries;
}
