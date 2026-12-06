import Link from 'next/link';
import { PROTEIN_SOURCE_TEXT } from '@/lib/view';

/** What to say when there is nothing to rank: nothing at all, or nothing that fits the goal. */
export function NoFit({ subject, criteria, inScope, allHref }: {
  /** What was looked at: "아메리카노", "카페 / 스타벅스". */
  subject: string;
  /** The goal's name, or 내 기준. */
  criteria: string;
  /** Products there before the goal picked any. */
  inScope: number;
  /** The same store without the kind, when a kind is chosen. */
  allHref?: string;
}) {
  if (inScope === 0) {
    return <p className="empty-state">이 조건에 등록된 상품이 아직 없어요. 다른 브랜드나 매장을 골라 보세요.</p>;
  }
  return (
    <div className="no-fit">
      <p><strong>{subject}에는 {criteria}에 맞는 메뉴가 없어요.</strong></p>
      <p>{PROTEIN_SOURCE_TEXT}인 메뉴만 순위에 올려요.</p>
      {allHref && <Link className="primary" href={allHref} scroll={false}>전체 메뉴에서 보기</Link>}
    </div>
  );
}
