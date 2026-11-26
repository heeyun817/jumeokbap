// Markdown summary of a crawl, used as the PR description for review.

import type { EndorsementIssue, Issue, Product } from '@jumeokbap/core';
import type { ProductDiff } from './store';

export interface PhotoStatus {
  matched: number;
  total: number;
  /** Set when the photo source failed and last run's photos were kept. */
  error?: string;
}

export interface BrandResult {
  brand: string;
  status: 'written' | 'unchanged' | 'skipped' | 'failed';
  reason?: string;
  total: number;
  diff?: ProductDiff;
  issues: Issue[];
  photos?: PhotoStatus;
}

const label = (p: Product) => `${p.name}${p.variant ? ` (${p.variant})` : ''}`;
const MAX_ROWS = 40;

function list<T>(items: readonly T[], render: (item: T) => string): string[] {
  const lines = items.slice(0, MAX_ROWS).map((item) => `- ${render(item)}`);
  if (items.length > MAX_ROWS) lines.push(`- … 외 ${items.length - MAX_ROWS}건`);
  return lines;
}

export function buildReport(results: readonly BrandResult[], endorsementIssues: readonly EndorsementIssue[]): string {
  const lines = [
    '# 상품 데이터 갱신',
    '',
    '사진 열은 공식 홈페이지 메뉴에서 사진을 찾은 상품 수 / 영양 DB의 상품 수. 홈페이지 메뉴를 읽는 브랜드는',
    '사진을 찾은 상품만 저장한다 (메뉴에 없는 상품은 판매 종료로 보고 제외, 삭제 목록에 표시).',
    '',
    '| 브랜드 | 상태 | 상품 수 | 추가 | 삭제 | 변경 | 확인 필요 | 사진 |',
    '|---|---|---|---|---|---|---|---|',
  ];
  const statusText = { written: '갱신', unchanged: '변경 없음', skipped: '⚠️ 건너뜀', failed: '❌ 실패' };
  const photoText = (p?: PhotoStatus) => (p ? `${p.matched}/${p.total}${p.error ? ' ⚠️' : ''}` : '-');
  for (const r of results) {
    lines.push(
      `| ${r.brand} | ${statusText[r.status]} | ${r.total} | ${r.diff?.added.length ?? '-'} | ${r.diff?.removed.length ?? '-'} | ${r.diff?.changed.length ?? '-'} | ${r.issues.length} | ${photoText(r.photos)} |`,
    );
  }

  const problems = results.filter((r) => r.reason);
  if (problems.length) {
    lines.push('', '## 실패·건너뜀', '', ...problems.map((r) => `- **${r.brand}**: ${r.reason}`));
  }
  const photoProblems = results.filter((r) => r.photos?.error);
  if (photoProblems.length) {
    lines.push('', '## 사진 수집 실패 (지난 사진 유지)', '', ...photoProblems.map((r) => `- **${r.brand}**: ${r.photos!.error}`));
  }

  for (const r of results) {
    const d = r.diff;
    if (!d || (!d.added.length && !d.removed.length && !d.changed.length && !r.issues.length)) continue;
    lines.push('', `## ${r.brand}`);
    if (r.issues.length) lines.push('', '**확인 필요 (자동 검증)**', ...list(r.issues, (i) => `${i.productId}: ${i.message}`));
    if (d.added.length) lines.push('', `**추가 ${d.added.length}**`, ...list(d.added, label));
    if (d.removed.length) lines.push('', `**삭제 ${d.removed.length}**`, ...list(d.removed, label));
    if (d.changed.length) {
      lines.push('', `**변경 ${d.changed.length}**`);
      lines.push(
        ...list(d.changed, (c) => {
          const detail = c.fields
            .map((f) => {
              if (!f.startsWith('nutrition.')) return f;
              const key = f.slice('nutrition.'.length) as keyof Product['nutrition'];
              return `${key} ${c.before.nutrition[key]} → ${c.after.nutrition[key]}`;
            })
            .join(', ');
          return `${label(c.after)}: ${detail}`;
        }),
      );
    }
  }

  if (endorsementIssues.length) {
    lines.push('', '## 추천 기록 확인 필요', '', ...list(endorsementIssues, (i) => i.message));
  }
  return `${lines.join('\n')}\n`;
}
