// Attaches product photos found on brand sites to products from the nutrition DB,
// by product name. The DB and the brand sites name things slightly differently
// ("빅맥 버거" vs "빅맥", "아이스 카페 아메리카노" vs "카페 아메리카노" + ICED).

import type { Product } from '@jumeokbap/core';

export interface PhotoEntry {
  name: string;
  image: string;
}

/** Lowercase, no brackets or punctuation, no temperature words. */
export function photoKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/\([^)]*\)|\[[^\]]*\]/g, '')
    .replace(/\b(iced|ice|hot)\b/g, '')
    // Only a standalone word: "아이스티" (iced tea) is part of the name.
    .replace(/^\s*(아이스|핫)\s+/, '')
    .replace(/[^0-9a-z가-힣]/g, '');
}

const isIcedName = (name: string) => /^\s*아이스\s|\bice[d]?\b|\(ice[d]?\)/i.test(name);
const looseKey = (key: string) => key.replace(/(버거|세트|단품)$/, '');

interface Indexed {
  key: string;
  loose: string;
  iced: boolean;
  image: string;
}

/** Picks the photo for one product, or undefined when nothing is a confident match. */
function findPhoto(product: Product, entries: readonly Indexed[]): string | undefined {
  const key = photoKey(product.name);
  if (key.length < 2) return undefined;
  const wantIced = /ICED/.test(product.variant ?? '');
  const prefer = (list: Indexed[]) => list.find((e) => e.iced === wantIced) ?? list[0];

  const exact = entries.filter((e) => e.key === key);
  if (exact.length) return prefer(exact)!.image;

  const loose = looseKey(key);
  if (loose.length >= 2) {
    const sameLoose = entries.filter((e) => e.loose === loose);
    if (sameLoose.length) return prefer(sameLoose)!.image;
  }

  // One name contains the other and they are mostly the same length.
  const contained = entries
    .filter((e) => {
      const [short, long] = e.key.length < key.length ? [e.key, key] : [key, e.key];
      return short.length >= 4 && long.includes(short) && short.length / long.length >= 0.6;
    })
    .sort((a, b) => b.key.length - a.key.length);
  if (contained.length) return prefer(contained)!.image;

  // Same words in a different order ("초코 라떼 빽사이즈" vs "빽사이즈 초코라떼").
  const words = product.name
    .replace(/\([^)]*\)/g, ' ')
    .split(/\s+/)
    .map(photoKey)
    .filter((w) => w.length >= 2);
  if (words.length >= 2) {
    const reordered = entries.filter((e) => e.key.length <= key.length * 1.3 && words.every((w) => e.key.includes(w)));
    if (reordered.length) return prefer(reordered)!.image;
  }
  return undefined;
}

export interface PhotoResult {
  products: Product[];
  matched: number;
  unmatched: string[];
}

/** Adds photos to products that do not have one yet. */
export function attachPhotos(products: readonly Product[], entries: readonly PhotoEntry[]): PhotoResult {
  const indexed: Indexed[] = entries.map((e) => {
    const key = photoKey(e.name);
    return { key, loose: looseKey(key), iced: isIcedName(e.name), image: e.image };
  });
  let matched = 0;
  const unmatched: string[] = [];
  const result = products.map((p) => {
    if (p.image) return p;
    const image = findPhoto(p, indexed);
    if (!image) {
      unmatched.push(p.name);
      return p;
    }
    matched++;
    return { ...p, image };
  });
  return { products: result, matched, unmatched: [...new Set(unmatched)] };
}

/** Carries photos over from the previous run, for when a photo source is temporarily down. */
export function keepPreviousPhotos(products: readonly Product[], previous: readonly Product[]): Product[] {
  const old = new Map(previous.map((p) => [p.id, p.image]));
  return products.map((p) => (p.image || !old.get(p.id) ? p : { ...p, image: old.get(p.id)! }));
}
