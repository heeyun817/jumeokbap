// 던킨's site (Laravel + Inertia) puts each menu page's data in the data-page JSON:
// /menu?cat=N&page=P → props.products = { data: [{ TITLE, MAIN_IMG_FILE }], meta: { last_page } }.

import { fetchWithRetry } from '../http';
import type { PhotoEntry } from './match';

const ORIGIN = 'https://www.dunkindonuts.co.kr';
/** Menu categories (도넛·베이커리, 커피, 음료…); 4 is not used on the site. */
const CATEGORIES = [1, 2, 3, 5, 6];

interface MenuPage {
  products?: { data?: { TITLE?: string; MAIN_IMG_FILE?: string | null }[]; meta?: { last_page?: number } };
}

export function parseDunkinPage(html: string): { entries: PhotoEntry[]; lastPage: number } {
  const raw = html.match(/data-page="([^"]+)"/)?.[1];
  if (!raw) return { entries: [], lastPage: 1 };
  const json = raw.replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const products = (JSON.parse(json) as { props?: MenuPage }).props?.products;
  const entries = (products?.data ?? []).flatMap((p) =>
    p.TITLE && p.MAIN_IMG_FILE ? [{ name: p.TITLE.trim(), image: `${ORIGIN}${p.MAIN_IMG_FILE}` }] : [],
  );
  return { entries, lastPage: products?.meta?.last_page ?? 1 };
}

export async function fetchDunkinPhotos(): Promise<PhotoEntry[]> {
  const entries: PhotoEntry[] = [];
  for (const cat of CATEGORIES) {
    for (let page = 1; page <= 30; page++) {
      const { entries: found, lastPage } = parseDunkinPage(await (await fetchWithRetry(`${ORIGIN}/menu?cat=${cat}&page=${page}`)).text());
      entries.push(...found);
      if (page >= lastPage) break;
    }
  }
  return entries;
}
