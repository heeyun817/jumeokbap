// "추천" badges: who recommended which product, with a link to the post or video.
// Stored by hand in data/endorsers.json and data/endorsements.json, separate from
// crawled product data so crawler updates never touch them.

import { z } from 'zod';
import type { Product } from './product';

const slug = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'lowercase letters, digits, and hyphens');

export const PLATFORMS = ['instagram', 'youtube', 'blog', 'other'] as const;

export const EndorserSchema = z.object({
  id: slug,
  /** Shown in the badge as "<name> 추천". */
  name: z.string().min(1),
  platform: z.enum(PLATFORMS),
  /** Profile or channel page. */
  url: z.url(),
  /** Who they are, such as "약사 유튜버". */
  description: z.string().min(1).optional(),
});
export type Endorser = z.infer<typeof EndorserSchema>;

export const EndorsementSchema = z.object({
  productId: z.string().min(1),
  endorserId: slug,
  /** The post or video where the product was recommended. Required so every badge can be checked. */
  url: z.url(),
  /** When it was posted, YYYY-MM-DD, if known. */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  note: z.string().min(1).optional(),
});
export type Endorsement = z.infer<typeof EndorsementSchema>;

export const EndorserFileSchema = z.array(EndorserSchema);
export const EndorsementFileSchema = z.array(EndorsementSchema);

export interface ProductEndorsement {
  endorser: Endorser;
  url: string;
  date?: string;
  note?: string;
}

/** Groups endorsements by product id, newest first. Entries with unknown endorsers are skipped. */
export function groupEndorsements(
  endorsements: readonly Endorsement[],
  endorsers: readonly Endorser[],
): Map<string, ProductEndorsement[]> {
  const byId = new Map(endorsers.map((e) => [e.id, e]));
  const grouped = new Map<string, ProductEndorsement[]>();
  for (const { productId, endorserId, url, date, note } of endorsements) {
    const endorser = byId.get(endorserId);
    if (!endorser) continue;
    const list = grouped.get(productId) ?? [];
    list.push({ endorser, url, ...(date ? { date } : {}), ...(note ? { note } : {}) });
    grouped.set(productId, list);
  }
  for (const list of grouped.values()) list.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
  return grouped;
}

export interface EndorsementIssue {
  code: 'unknown-endorser' | 'unknown-product' | 'duplicate-endorsement' | 'duplicate-endorser-id';
  message: string;
}

/** Finds endorsements that point at missing products or endorsers, and repeated entries. */
export function checkEndorsements(
  endorsements: readonly Endorsement[],
  endorsers: readonly Endorser[],
  products: readonly Pick<Product, 'id'>[],
): EndorsementIssue[] {
  const issues: EndorsementIssue[] = [];
  const endorserIds = new Set<string>();
  for (const { id } of endorsers) {
    if (endorserIds.has(id)) issues.push({ code: 'duplicate-endorser-id', message: `추천인 id ${id} 중복` });
    endorserIds.add(id);
  }
  const productIds = new Set(products.map((p) => p.id));
  const seen = new Set<string>();
  for (const e of endorsements) {
    if (!endorserIds.has(e.endorserId)) {
      issues.push({ code: 'unknown-endorser', message: `없는 추천인 ${e.endorserId} (${e.url})` });
    }
    if (!productIds.has(e.productId)) {
      issues.push({ code: 'unknown-product', message: `없는 상품 ${e.productId} (${e.url})` });
    }
    const key = `${e.productId}|${e.endorserId}|${e.url}`;
    if (seen.has(key)) issues.push({ code: 'duplicate-endorsement', message: `중복 추천 ${key}` });
    seen.add(key);
  }
  return issues;
}
