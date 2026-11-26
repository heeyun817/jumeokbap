// 이디야 menu lists load in pages from /inc/ajax_brand.php. Each item is an <li> with
// the name in <h2>name<span>English name</span></h2> and the photo in /files/menu/.
// Names carry the size and temperature: "(L) ICED 바닐라빈 딥라떼".

import { fetchWithRetry } from '../http';
import type { PhotoEntry } from './match';

const ORIGIN = 'https://www.ediya.com';
/** 7 = 음료, 8 = 베이커리 */
const CATEGORIES = [7, 8];
const MAX_PAGES = 100;

export function parseEdiyaMenu(html: string): PhotoEntry[] {
  const entries: PhotoEntry[] = [];
  for (const item of html.split(/<li[\s>]/).slice(1)) {
    const name = item.match(/<h2>([^<]+)/)?.[1]?.trim();
    const path = item.match(/<img src="(\/files\/menu\/[^"]+)"/)?.[1];
    if (name && path) entries.push({ name: decodeEntities(name), image: `${ORIGIN}${encodeURI(decodeURI(path))}` });
  }
  return entries;
}

function decodeEntities(text: string): string {
  return text.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
}

export async function fetchEdiyaPhotos(): Promise<PhotoEntry[]> {
  const entries: PhotoEntry[] = [];
  for (const category of CATEGORIES) {
    for (let page = 1; page <= MAX_PAGES; page++) {
      const url = `${ORIGIN}/inc/ajax_brand.php?gubun=menu_more&product_cate=${category}&chked_val=&skeyword=&page=${page}`;
      const html = await (await fetchWithRetry(url, { method: 'POST' })).text();
      if (html.trim() === 'none') break;
      entries.push(...parseEdiyaMenu(html));
      await new Promise((r) => setTimeout(r, 300));
    }
  }
  return entries;
}
