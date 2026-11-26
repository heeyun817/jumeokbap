import type { ProductEndorsement } from '@jumeokbap/core';

/** "추천인 추천" or "추천인 외 2명 추천", newest recommender first, each person once. */
export function EndorsementBadge({ endorsements }: { endorsements?: ProductEndorsement[] }) {
  const names = [...new Set((endorsements ?? []).map((e) => e.endorser.name))];
  if (names.length === 0) return null;
  const others = names.length > 1 ? ` 외 ${names.length - 1}명` : '';
  return <span className="endorsement-badge">{`${names[0]}${others} 추천`}</span>;
}
