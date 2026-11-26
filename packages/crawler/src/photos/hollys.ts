// 할리스 menu pages put every product's photo in one page, with the product name as alt text:
// <img src="//admin.hollys.co.kr/upload/menu/..." alt="블랙 티라미수 라떼">

import { fetchWithRetry } from '../http';
import type { PhotoEntry } from './match';

const PAGES = ['signature', 'espresso', 'hollyccino', 'tea', 'juice', 'bakery'];

export function parseHollysMenu(html: string): PhotoEntry[] {
  const entries: PhotoEntry[] = [];
  for (const m of html.matchAll(/<img src="(\/\/admin\.hollys\.co\.kr\/upload\/menu\/[^"]+)" alt="([^"]+)"/g)) {
    // Long names have a line break in the alt text: "트리플 초코</br>케이크".
    const name = m[2]!.replace(/<\/?br\s*\/?>/gi, ' ').replace(/\s+/g, ' ').trim();
    entries.push({ name, image: `https:${encodeURI(decodeURI(m[1]!))}` });
  }
  return entries;
}

export async function fetchHollysPhotos(): Promise<PhotoEntry[]> {
  const entries: PhotoEntry[] = [];
  for (const page of PAGES) {
    const res = await fetchWithRetry(`https://www.hollys.co.kr/menu/${page}.do`);
    entries.push(...parseHollysMenu(await res.text()));
    await new Promise((r) => setTimeout(r, 500));
  }
  return entries;
}
