// 맥도날드 menu comes from the site's JSON API, one list per menu category.
// Burgers are shown only as sets (burger + fries + drink). Our nutrition is for the
// burger alone, so a set photo is used only when there is no photo of the item itself.

import { fetchWithRetry } from '../http';
import type { PhotoEntry } from './match';

const API = 'https://www.mcdonalds.co.kr/api/v1/kor/product/product/list';
const ORIGIN = 'https://www.mcdonalds.co.kr';
/** 1 버거, 7 맥런치, 8 해피 스낵, 4 사이드&디저트, 2 맥모닝, 3 해피밀, 5 맥카페&음료 */
const CATEGORIES = [1, 7, 8, 4, 2, 3, 5];

interface McdItem {
  korName?: string;
  pcImageUrl?: string;
}

export function parseMcdonaldsList(json: unknown): PhotoEntry[] {
  const list = (json as { resultObject?: { list?: McdItem[] } }).resultObject?.list ?? [];
  return list.flatMap((item) => {
    // "빅맥<sub class=reg>®</sub> 세트" -> "빅맥 세트"
    const name = (item.korName ?? '').replace(/<[^>]*>[^<]*<\/[^>]*>|<[^>]*>/g, '').replace(/[®™]/g, '').replace(/\s+/g, ' ').trim();
    if (!name || !item.pcImageUrl) return [];
    const image = `${ORIGIN}${encodeURI(decodeURI(item.pcImageUrl))}`;
    const fallback = /(세트|콤보)$/.test(name);
    // The site says "맥크리스피 치킨 디럭스", the nutrition DB "맥크리스피디럭스 버거".
    const names = /^맥크리스피 치킨 /.test(name) ? [name, name.replace('치킨 ', '')] : [name];
    return names.map((n) => (fallback ? { name: n, image, fallback } : { name: n, image }));
  });
}

export async function fetchMcdonaldsPhotos(): Promise<PhotoEntry[]> {
  const entries: PhotoEntry[] = [];
  for (const category of CATEGORIES) {
    const res = await fetchWithRetry(`${API}?page=1&view_rows=200&mainCategory=${category}`);
    entries.push(...parseMcdonaldsList(await res.json()));
    await new Promise((r) => setTimeout(r, 300));
  }
  return entries;
}
