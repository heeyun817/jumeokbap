// 롯데리아's brand page on 롯데이츠 lists the whole menu as cards:
// <img src="https://img.lotteeatz.com/upload/product/.../x.png/dims/resize/x214/optimize" alt="리아 불고기">
// The image server resizes on request, so ask for a size that also fits the detail page.

import { fetchWithRetry } from '../http';
import type { PhotoEntry } from './match';

const PAGE = 'https://www.lotteeatz.com/brand/ria';

export function parseLotteriaMenu(html: string): PhotoEntry[] {
  const entries: PhotoEntry[] = [];
  for (const m of html.matchAll(/<img src="(https:\/\/img\.lotteeatz\.com\/upload\/product\/[^"]+)"\s+alt="([^"]+)"/g)) {
    const image = m[1]!.replace(/\/dims\/.*$/, '/dims/resize/x400/optimize');
    entries.push({ name: m[2]!.trim(), image });
  }
  return entries;
}

export async function fetchLotteriaPhotos(): Promise<PhotoEntry[]> {
  const res = await fetchWithRetry(PAGE);
  return parseLotteriaMenu(await res.text());
}
