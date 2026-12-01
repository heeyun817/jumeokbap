'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';

export function KindChoices({ options, current }: {
  options: { name: string; href: string }[];
  current: string;
}) {
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = rail.current;
    const selected = container?.querySelector('[aria-current]');
    if (!container || !selected) return;
    const bounds = container.getBoundingClientRect();
    const item = selected.getBoundingClientRect();
    if (item.left < bounds.left) container.scrollLeft += item.left - bounds.left - 4;
    else if (item.right > bounds.right) container.scrollLeft += item.right - bounds.right + 4;
  }, [current]);

  return (
    <div className="kind-choices" ref={rail} role="group" aria-label="상품 종류">
      {options.map(({ name, href }) => (
        <Link key={name} href={href} scroll={false} aria-current={current === name ? 'true' : undefined}>{name}</Link>
      ))}
    </div>
  );
}
