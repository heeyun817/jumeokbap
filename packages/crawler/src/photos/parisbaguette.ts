// 파리바게뜨's site is WordPress; its products are a public post type:
// /wp-json/wp/v2/product?per_page=100&page=N&_embed=wp:featuredmedia
// gives each product's name and photo.

import { fetchWithRetry } from '../http';
import type { PhotoEntry } from './match';

const API = 'https://www.paris.co.kr/wp-json/wp/v2/product';

interface WpProduct {
  title: { rendered: string };
  _embedded?: { 'wp:featuredmedia'?: { source_url?: string; media_details?: { sizes?: { medium?: { source_url?: string } } } }[] };
}

const decodeEntities = (s: string) =>
  s.replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n))).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/<[^>]*>/g, '');

export function parseParisProducts(items: readonly WpProduct[]): PhotoEntry[] {
  return items.flatMap((p) => {
    const media = p._embedded?.['wp:featuredmedia']?.[0];
    const image = media?.media_details?.sizes?.medium?.source_url ?? media?.source_url;
    const name = decodeEntities(p.title.rendered).trim();
    return image && name ? [{ name, image: encodeURI(decodeURI(image)) }] : [];
  });
}

export async function fetchParisPhotos(): Promise<PhotoEntry[]> {
  const entries: PhotoEntry[] = [];
  for (let page = 1; page <= 20; page++) {
    const res = await fetchWithRetry(`${API}?per_page=100&page=${page}&_embed=wp:featuredmedia&_fields=title,_links,_embedded`);
    const items = (await res.json()) as WpProduct[];
    entries.push(...parseParisProducts(items));
    if (page >= Number(res.headers.get('x-wp-totalpages') ?? 1)) break;
  }
  return entries;
}
