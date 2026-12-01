// 피자스쿨's menu page lists every item as a link with its name in the title and the photo
// loaded lazily from data-src:
// <a href="http://pizzaschool.net/menu/…/" title='콘치즈피자' …> <img … data-src="https://lh3.googleusercontent.com/…" />

import { fetchWithRetry } from '../http';
import type { PhotoEntry } from './match';

const MENU = 'http://pizzaschool.net/menu/';

export function parsePizzaschoolMenu(html: string): PhotoEntry[] {
  const entries: PhotoEntry[] = [];
  const cards = /<a href="http:\/\/pizzaschool\.net\/menu\/[^"]+" title='([^']+)'[^>]*>\s*<img([^>]*)>/g;
  for (const m of html.matchAll(cards)) {
    const image = m[2]!.match(/data-src="(https:[^"]+)"/)?.[1];
    if (image) entries.push({ name: m[1]!.trim(), image });
  }
  return entries;
}

export async function fetchPizzaschoolPhotos(): Promise<PhotoEntry[]> {
  const res = await fetchWithRetry(MENU);
  return parsePizzaschoolMenu(await res.text());
}
