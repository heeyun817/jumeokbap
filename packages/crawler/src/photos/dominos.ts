// 도미노피자's pizza list (EUC-KR) shows every pizza on the menu as a card:
// <img class="lazyload" src="…/bg.gif" data-src="https://cdn.dominos.co.kr/admin/upload/goods/….jpg" … alt="리얼불고기" />
// Half-and-half cards ("무진장 슈림프 스테이크+포테이토") match no single pizza and are skipped.

import { fetchWithRetry } from '../http';
import type { PhotoEntry } from './match';

const LIST = 'https://web.dominos.co.kr/goods/list?dsp_ctgr=C0101';

export function parseDominosMenu(html: string): PhotoEntry[] {
  const entries: PhotoEntry[] = [];
  for (const m of html.matchAll(/data-src="(https:\/\/cdn\.dominos\.co\.kr\/[^"]+)"[^>]*alt="([^"]+)"/g)) {
    const name = m[2]!.trim();
    if (name.includes('+')) continue;
    entries.push({ name, image: m[1]! });
  }
  return entries;
}

export async function fetchDominosPhotos(): Promise<PhotoEntry[]> {
  const res = await fetchWithRetry(LIST);
  return parseDominosMenu(new TextDecoder('euc-kr').decode(await res.arrayBuffer()));
}
