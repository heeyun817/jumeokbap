import Link from 'next/link';
import { GOALS } from '@jumeokbap/core';
import { WeightEditor } from './WeightEditor';
import type { Selection } from '@/lib/selection';
import { CUSTOM_NAME } from '@/lib/weights';

/** The goal tabs, a "내 기준" tab while the user's own weights are on, and the button to change them. */
export function GoalRail({ selection, href, label = '목적' }: {
  selection: Pick<Selection, 'goal' | 'weights'>;
  /** This page with the goal or weights changed. */
  href: (change: Partial<Selection>) => string;
  label?: string;
}) {
  return (
    <div className="goal-bar">
      <nav className="guide-tabs goal-rail" aria-label={label}>
        {GOALS.map((goal) => (
          <Link key={goal.id} href={href({ goal: goal.id, weights: null })} scroll={false}
            aria-current={!selection.weights && goal.id === selection.goal ? 'true' : undefined}>
            {goal.name}
          </Link>
        ))}
        {selection.weights && (
          <Link href={href({})} scroll={false} aria-current="true">{CUSTOM_NAME}</Link>
        )}
      </nav>
      <WeightEditor goal={selection.goal} weights={selection.weights} />
    </div>
  );
}
