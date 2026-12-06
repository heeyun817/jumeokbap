'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';

type Option = { name: string; href: string; count: number };
type Group = { name: string; kinds: readonly string[] };

/** "전체" plus the kinds of product that have something for the goal, with how many each has. */
export function KindChoices({ all, options, groups, current }: {
  /** Every kind at once. */
  all: Option;
  options: Option[];
  groups: readonly Group[];
  /** The kind shown, or null for all of them. */
  current: string | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const selectedGroup = current ? groups.find(group => group.kinds.includes(current)) : undefined;
  const [section, setSection] = useState('');
  const active = groups.find(group => group.name === section) ?? selectedGroup ?? groups[0];

  function choice({ name, href, count }: Option, isAll = false, label = name) {
    const on = isAll ? current === null : name === current;
    return (
      <Link key={isAll ? '' : name} href={href} aria-current={on ? 'true' : undefined} scroll={false} onClick={() => dialog.current?.close()}>
        <span>{label} <small>{count.toLocaleString('ko-KR')}</small></span>
      </Link>
    );
  }

  if (options.length <= 4) {
    return (
      <div className="kind-direct" role="group" aria-label="상품 종류">
        {choice(all, true)}
        {options.map(option => choice(option))}
      </div>
    );
  }

  return (
    <>
      <button className="kind-trigger" aria-haspopup="dialog" onClick={() => {
        setSection(selectedGroup?.name ?? groups[0]?.name ?? '');
        dialog.current?.showModal();
      }}>
        <span>
          {selectedGroup && <small>{selectedGroup.name} / </small>}
          <strong>{current ?? '전체 메뉴'}</strong>
        </span>
        <span className="kind-change">{current ? '종류 변경' : '종류 고르기'}</span>
      </button>
      <dialog ref={dialog} className="kind-dialog" aria-labelledby="kind-title"
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <div className="kind-panel">
          <div className="kind-heading">
            <h2 id="kind-title">상품 종류 선택</h2>
            <button type="button" aria-label="닫기" onClick={() => dialog.current?.close()}/>
          </div>
          <div className="kind-all">{choice(all, true, '전체 메뉴')}</div>
          <div className="kind-directory">
            <div className="kind-index" role="group" aria-label="큰 분류">
              {groups.map(group => (
                <button type="button" key={group.name} aria-pressed={active?.name === group.name}
                  onClick={() => setSection(group.name)}>{group.name}</button>
              ))}
            </div>
            <div className="kind-items" key={active?.name} role="group" aria-label={active?.name ?? '종류'}>
              {options.filter(option => !active || active.kinds.includes(option.name)).map(option => choice(option))}
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
