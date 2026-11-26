// 빽다방 menu pages list each product as a photo followed by <h3 class="font-bl">name</h3>.

import { fetchWithRetry } from '../http';
import type { PhotoEntry } from './match';

const PAGES = ['menu_new', 'menu_coffee', 'menu_drink', 'menu_ccino', 'menu_dessert'];

export function parsePaikMenu(html: string): PhotoEntry[] {
  const entries: PhotoEntry[] = [];
  let lastImage: string | undefined;
  const token = /<img[^>]+src="(https:\/\/paikdabang\.com\/wp-content\/uploads\/[^"]+)"|<h3 class="font-bl">([^<]+)<\/h3>/g;
  for (const m of html.matchAll(token)) {
    if (m[1]) lastImage = m[1];
    else if (m[2] && lastImage) {
      entries.push({ name: m[2].trim(), image: encodeURI(decodeURI(lastImage)) });
      lastImage = undefined;
    }
  }
  return entries;
}

export async function fetchPaikPhotos(): Promise<PhotoEntry[]> {
  const entries: PhotoEntry[] = [];
  for (const page of PAGES) {
    const res = await fetchWithRetry(`https://paikdabang.com/menu/${page}/`);
    entries.push(...parsePaikMenu(await res.text()));
    await new Promise((r) => setTimeout(r, 500));
  }
  return entries;
}
