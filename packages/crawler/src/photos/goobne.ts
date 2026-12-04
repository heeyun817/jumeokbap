// 굽네치킨's menu page lists every item on one page as a card:
// <a href="/menu/menu_view_p?itemId=30001" class="item"><span><img src="https://cdn.goob-ne.com/…png" alt="New 오리지널"></span>
// The site shows nutrition only as a picture of a table, so the values come from the public DB
// and this list decides what is still sold.

import { fetchWithRetry } from '../http';
import type { PhotoEntry } from './match';

const MENU = 'https://www.goobne.co.kr/menu/menu_list_p';

const decode = (text: string) => text.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');

export function parseGoobneMenu(html: string): PhotoEntry[] {
  const entries: PhotoEntry[] = [];
  for (const m of html.matchAll(/class="item">\s*<span><img src="([^"]+)" alt="([^"]*)"/g)) {
    const name = decode(m[2]!).trim();
    if (name) entries.push({ name, image: m[1]! });
  }
  return entries;
}

export async function fetchGoobnePhotos(): Promise<PhotoEntry[]> {
  return parseGoobneMenu(await (await fetchWithRetry(MENU)).text());
}
