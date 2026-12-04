// Attaches product photos found on brand sites to products from the nutrition DB,
// by product name. The DB and the brand sites name things slightly differently
// ("빅맥 버거" vs "빅맥", "아이스 카페 아메리카노" vs "카페 아메리카노" + ICED).

import type { Product } from '@jumeokbap/core';

export interface PhotoEntry {
  name: string;
  image: string;
  /** Used only when no regular photo matches, e.g. a 맥도날드 set photo for a burger sold alone. */
  fallback?: boolean;
}

/** Lowercase, no brackets or punctuation, no temperature words. */
export function photoKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/\([^)]*\)|\[[^\]]*\]/g, '')
    .replace(/\b(iced|ice|hot)\b/g, '')
    // Only a standalone word: "아이스티" (iced tea) is part of the name.
    .replace(/^\s*(아이스|핫)\s+/, '')
    .replace(/[^0-9a-z가-힣]/g, '')
    // Same word, different spelling between the DB and brand sites.
    .replace(/마끼야또/g, '마끼아또');
}

/** A decaf drink looks the same as the regular one, so it can share the photo. */
const DECAF = /^디카페인/;

const isIcedName = (name: string) => /^\s*아이스\s|\bice[d]?\b|\(ice[d]?\)/i.test(name);
// Brand sites sometimes put the brand in front ("리아 새우" for the DB's "새우 버거").
// Pizza sites leave out "피자" ("리얼불고기" for the DB's "리얼불고기 피자").
const looseKey = (key: string) => key.replace(/^(리아|할리스|이디야)/, '').replace(/(버거|세트|콤보|단품|피자|도넛)$/, '');

interface Indexed {
  key: string;
  loose: string;
  iced: boolean;
  image: string;
  /** A nickname from the brackets ("빅불" in "리아 불고기 더블(빅불)"), matched only exactly. */
  alias: boolean;
}

function index(entry: PhotoEntry): Indexed[] {
  const iced = isIcedName(entry.name);
  const key = photoKey(entry.name);
  const items: Indexed[] = [{ key, loose: looseKey(key), iced, image: entry.image, alias: false }];
  for (const [, inner] of entry.name.matchAll(/\(([^)]*)\)/g)) {
    const alias = photoKey(inner!);
    // Only Korean nicknames; "(ICED)", "(L)", "(BASIC)" are sizes and options.
    if (alias.length >= 2 && /[가-힣]/.test(alias)) items.push({ key: alias, loose: looseKey(alias), iced, image: entry.image, alias: true });
  }
  return items;
}

/** Picks the photo for one product, or undefined when nothing is a confident match. */
function findPhoto(product: Product, entries: readonly Indexed[]): string | undefined {
  const found = findPhotoByName(product, product.name, entries);
  if (found || !DECAF.test(photoKey(product.name))) return found;
  return findPhotoByName(product, product.name.replace(/^\s*디카페인\s*/, ''), entries);
}

function findPhotoByName(product: Product, name: string, entries: readonly Indexed[]): string | undefined {
  const key = photoKey(name);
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

  // One name contains the other and they are mostly the same length ("청도홍시주스" vs
  // "홍시주스"), unless the extra part names a different flavor ("피치얼그레이" vs "얼그레이").
  const contained = entries
    .filter((e) => {
      if (e.alias) return false;
      const [short, long] = e.key.length < key.length ? [e.key, key] : [key, e.key];
      if (short.length < 4 || !long.includes(short) || short.length / long.length < 0.6) return false;
      return !DIFFERENT_PRODUCT.test(long.replace(short, ''));
    })
    .sort((a, b) => b.key.length - a.key.length);
  if (contained.length) return prefer(contained)!.image;

  // Same words in a different order ("초코 라떼 빽사이즈" vs "빽사이즈 초코라떼").
  const words = name
    .replace(/\([^)]*\)/g, ' ')
    .split(/\s+/)
    .map(photoKey)
    // A one-letter Korean word still counts: "오븐 바사삭 윙" is not "오븐 바사삭".
    .filter((w) => w.length >= 2 || /[가-힣]/.test(w));
  if (words.length >= 2) {
    const reordered = entries.filter((e) => !e.alias && isSameWords(e.key, words));
    if (reordered.length) return prefer(reordered)!.image;
  }
  return undefined;
}

/**
 * Words that make a longer name a different product, not the same one described more fully:
 * flavors ("피치 얼그레이" ≠ "얼그레이") and kinds of product ("쿠키프라페 마카롱" ≠ "쿠키프라페").
 */
const DIFFERENT_PRODUCT = new RegExp(
  [
    '피치|복숭아|백년초|자몽|레몬|감귤|오렌지|딸기|체리|초코|바닐라|민트|망고|바나나|당근|땅콩|피스타치오|녹차|말차',
    '더블|트리플|에그|흑당|카라멜|헤이즐넛|모카|요거트|치즈|베이컨|새우|치킨|불고기|디카페인|콘파냐',
    '라떼|프라페|프라푸치노|스무디|에이드|주스|마카롱|케이크|쿠키|베이글|크로플|샌드위치|빵',
    // Chicken cuts: "오븐 바사삭 윙" is not the "오븐 바사삭" on the menu.
    '윙|순살|콤보',
  ].join('|'),
);

/** The key is made of exactly these words, in any order. */
function isSameWords(key: string, words: readonly string[]): boolean {
  let rest = key;
  // Longest first, so "카페" is not taken out of "디카페인".
  for (const word of [...words].sort((a, b) => b.length - a.length)) {
    if (!rest.includes(word)) return false;
    rest = rest.replace(word, '');
  }
  return rest.length === 0;
}

export interface PhotoResult {
  products: Product[];
  matched: number;
  unmatched: string[];
}

/** Adds photos to products that do not have one yet. */
export function attachPhotos(products: readonly Product[], entries: readonly PhotoEntry[]): PhotoResult {
  const primary = entries.filter((e) => !e.fallback).flatMap(index);
  const fallback = entries.filter((e) => e.fallback).flatMap(index);
  let matched = 0;
  const unmatched: string[] = [];
  const result = products.map((p) => {
    if (p.image) return p;
    const image = findPhoto(p, primary) ?? findPhoto(p, fallback);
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
