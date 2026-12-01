// 교촌치킨's menu pages list every item as a card:
// <img src="/uploadFiles/TB_ITEM/….png" alt="간장콤보 제품 이미지" …/> … <dt>간장콤보</dt>
// Sizes and boxes ("간장콤보[S]", "레드윙박스16PCS") are listed too; the plain name is matched.

import { fetchWithRetry } from '../http';
import type { PhotoEntry } from './match';

const ORIGIN = 'https://www.kyochon.com';
const PAGES = ['/menu/chicken.asp', '/menu/side.asp'];

export function parseKyochonMenu(html: string): PhotoEntry[] {
  const entries: PhotoEntry[] = [];
  for (const m of html.matchAll(/<img src="(\/uploadFiles\/TB_ITEM\/[^"]+)" alt="([^"]+?) 제품 이미지"/g)) {
    entries.push({ name: m[2]!.trim(), image: `${ORIGIN}${encodeURI(decodeURI(m[1]!))}` });
  }
  return entries;
}

export async function fetchKyochonPhotos(): Promise<PhotoEntry[]> {
  const entries: PhotoEntry[] = [];
  for (const page of PAGES) entries.push(...parseKyochonMenu(await (await fetchWithRetry(`${ORIGIN}${page}`)).text()));
  return entries;
}
