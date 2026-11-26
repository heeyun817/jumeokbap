// 컴포즈커피 menu is a gallery per category on the site's CMS. Each product is
// <img src="/files/attach/images/..." alt="H-아메리카노">, where H-/I- marks hot or iced.

import { fetchWithRetry } from '../http';
import type { PhotoEntry } from './match';

const ORIGIN = 'https://composecoffee.com';
const MAX_PAGES = 20;

export function parseComposeMenu(html: string): PhotoEntry[] {
  const entries: PhotoEntry[] = [];
  for (const m of html.matchAll(/<img src="(\/files\/attach\/images\/[^"]+)" alt="([^"]+)"/g)) {
    // "I-아메리카노" -> "아이스 아메리카노" so the iced photo goes to the ICED product.
    const name = m[2]!.trim().replace(/^I-\s*/, '아이스 ').replace(/^H-\s*/, '');
    entries.push({ name, image: `${ORIGIN}${encodeURI(decodeURI(m[1]!))}` });
  }
  return entries;
}

/** Category ids from the menu links on the site's front page. */
export function parseComposeCategories(html: string): string[] {
  return [...new Set([...html.matchAll(/act=dispCafemenuGalleryList&amp;category_srl=(\d+)/g)].map((m) => m[1]!))];
}

export async function fetchComposePhotos(): Promise<PhotoEntry[]> {
  const front = await (await fetchWithRetry(`${ORIGIN}/index1`)).text();
  const categories = parseComposeCategories(front);
  if (categories.length === 0) throw new Error('메뉴 분류를 찾지 못함 (사이트 구조 변경 가능성)');
  const entries: PhotoEntry[] = [];
  const seen = new Set<string>();
  for (const category of categories) {
    for (let page = 1; page <= MAX_PAGES; page++) {
      const url = `${ORIGIN}/index.php?mid=compose&act=dispCafemenuGalleryList&category_srl=${category}&page=${page}`;
      const fresh = parseComposeMenu(await (await fetchWithRetry(url)).text()).filter((e) => !seen.has(e.image));
      if (fresh.length === 0) break;
      for (const e of fresh) seen.add(e.image);
      entries.push(...fresh);
      await new Promise((r) => setTimeout(r, 300));
    }
  }
  return entries;
}
