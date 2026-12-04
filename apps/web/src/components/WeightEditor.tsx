'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { GOALS, METRIC_IDS, customCriteria, type GoalId } from '@jumeokbap/core/scoring';
import { METRIC_LABELS, WEIGHT_MAX, WEIGHT_STEP, formatWeights, goalOfWeights, goalWeights, type Weights } from '@/lib/weights';

/**
 * A sheet for choosing how much each metric counts. It starts from the current goal's
 * weights (or the user's own), and applying it puts the weights in the URL (?w=).
 */
export function WeightEditor({ goal, weights }: { goal: GoalId; weights: Weights | null }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [draft, setDraft] = useState<Weights>(() => weights ?? goalWeights(goal));
  const criteria = customCriteria(draft);
  const points = new Map(criteria?.map((c) => [c.metric, c.weight]));
  const draftGoal = goalOfWeights(draft);

  function open() {
    setDraft(weights ?? goalWeights(goal));
    dialog.current?.showModal();
  }

  function apply(next: Weights | null) {
    const url = new URL(window.location.href);
    // A goal's own weights are just that goal, so the tab for it lights up again.
    const asGoal = next ? goalOfWeights(next) : undefined;
    if (next && !asGoal) url.searchParams.set('w', formatWeights(next));
    else url.searchParams.delete('w');
    if (asGoal) url.searchParams.set('goal', asGoal);
    url.searchParams.delete('limit');
    dialog.current?.close();
    router.push(`${url.pathname}${url.search}`, { scroll: false });
  }

  return (
    <>
      <button type="button" className="weight-trigger" aria-haspopup="dialog" onClick={open}>
        {weights ? '내 기준 수정' : '기준 직접 정하기'}
      </button>
      <dialog ref={dialog} className="sheet-dialog" aria-labelledby="weight-title"
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <form className="sheet-panel weight-panel" onSubmit={(event) => { event.preventDefault(); if (criteria) apply(draft); }}>
          <div className="sheet-heading">
            <h2 id="weight-title">점수 기준 정하기</h2>
            <button type="button" aria-label="닫기" onClick={() => dialog.current?.close()} />
          </div>
          <p className="weight-intro">중요한 항목일수록 많이 올려 주세요. 올린 비율대로 100점을 나눠요.</p>

          <div className="preset-row" role="group" aria-label="목적별 기본 기준에서 시작">
            {GOALS.map((g) => (
              <button type="button" key={g.id} aria-pressed={draftGoal === g.id} onClick={() => setDraft(goalWeights(g.id))}>
                {g.name}
              </button>
            ))}
          </div>

          <ul className="weight-list">
            {METRIC_IDS.map((metric) => {
              const label = METRIC_LABELS[metric];
              const share = points.get(metric) ?? 0;
              return (
                <li key={metric} data-off={share === 0 || undefined}>
                  <label htmlFor={`weight-${metric}`}>
                    <strong>{label.name}</strong>
                    <small>{label.hint}</small>
                  </label>
                  <output htmlFor={`weight-${metric}`}>{share === 0 ? '안 봄' : <>{share}<small>점</small></>}</output>
                  <input id={`weight-${metric}`} type="range" min={0} max={WEIGHT_MAX} step={WEIGHT_STEP}
                    value={draft[metric] ?? 0} aria-valuetext={share === 0 ? '안 봄' : `${share}점`}
                    onChange={(event) => setDraft({ ...draft, [metric]: Number(event.target.value) })} />
                </li>
              );
            })}
          </ul>

          <div className="sheet-actions">
            {weights && <button type="button" className="text-button" onClick={() => apply(null)}>목적 기본값으로</button>}
            <button type="submit" className="primary" disabled={!criteria}>
              {criteria ? '이 기준으로 보기' : '항목을 하나 이상 올려 주세요'}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
