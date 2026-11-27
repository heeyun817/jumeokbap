import { createHash } from 'node:crypto';

/**
 * A stable, URL-safe product id from the brand and display name, so ids survive
 * the source re-issuing its own codes. Product pages are addressed by these ids.
 */
export function productId(brand: string, name: string, variant?: string): string {
  const key = `${name.replace(/\s+/g, '')}|${variant ?? ''}`;
  return `${brand}-${createHash('sha1').update(key).digest('hex').slice(0, 10)}`;
}
