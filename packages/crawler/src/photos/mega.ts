// 메가커피 menu lists load from /menu/menu.php, 20 items a page. Each item is a photo
// from img.mega-mgccoffee.com followed by the name in <div class="... cont_text_title"><b>name</b>.

import { fetchWithRetry } from '../http';
import type { PhotoEntry } from './match';

/** menu_category1: 1 = 음료, 2 = 푸드 */
const CATEGORIES = [1, 2];
const MAX_PAGES = 40;

export function parseMegaMenu(html: string): PhotoEntry[] {
  const entries: PhotoEntry[] = [];
  let lastImage: string | undefined;
  const token = /<img src="(https:\/\/img\.mega-mgccoffee\.com\/[^"]*\/upload\/menu\/[^"]+)"|cont_text_title">\s*<div[^>]*>\s*<b>([^<]+)<\/b>/g;
  for (const m of html.matchAll(token)) {
    if (m[1]) lastImage = m[1];
    else if (m[2] && lastImage) {
      entries.push({ name: m[2].trim(), image: encodeURI(decodeURI(lastImage)) });
      lastImage = undefined;
    }
  }
  return entries;
}

export async function fetchMegaPhotos(): Promise<PhotoEntry[]> {
  const entries: PhotoEntry[] = [];
  for (const category of CATEGORIES) {
    const seen = new Set<string>();
    for (let page = 1; page <= MAX_PAGES; page++) {
      const url = `https://www.mega-mgccoffee.com/menu/menu.php?page=${page}&menu_category1=${category}&menu_category2=${category}&category=&list_checkbox_all=all`;
      const found = parseMegaMenu(await (await fetchWithRetry(url)).text());
      // Past the last page the site repeats the last page or returns nothing.
      const fresh = found.filter((e) => !seen.has(e.image));
      if (fresh.length === 0) break;
      for (const e of fresh) seen.add(e.image);
      entries.push(...fresh);
      await new Promise((r) => setTimeout(r, 300));
    }
  }
  return entries;
}
