'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';

type Option = { name: string; href: string };
type Group = { name: string; kinds: readonly string[] };

export function KindChoices({ options, groups, current }: {
  options: Option[];
  groups: readonly Group[];
  current: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const selectedGroup = groups.find(group => group.kinds.includes(current));
  const [section, setSection] = useState('');
  const active = groups.find(group => group.name === section) ?? selectedGroup ?? groups[0];

  function choices(items: Option[]) {
    return items.map(({ name, href }) => (
      <Link key={name} href={href} aria-current={name === current ? 'true' : undefined}
        scroll={false} onClick={() => dialog.current?.close()}>{name}</Link>
    ));
  }

  if (options.length <= 4) {
    return <div className="kind-direct" role="group" aria-label="상품 종류">{choices(options)}</div>;
  }

  return (
    <>
      <button className="kind-trigger" aria-haspopup="dialog" onClick={() => {
        setSection(selectedGroup?.name ?? groups[0]?.name ?? '');
        dialog.current?.showModal();
      }}>
        <span>{selectedGroup && selectedGroup.name !== current && <small>{selectedGroup.name} / </small>}<strong>{current}</strong></span>
        <span className="kind-change">종류 변경</span>
      </button>
      <dialog ref={dialog} className="kind-dialog" aria-labelledby="kind-title"
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <div className="kind-panel">
          <div className="kind-heading">
            <h2 id="kind-title">상품 종류 선택</h2>
            <button type="button" aria-label="닫기" onClick={() => dialog.current?.close()}/>
          </div>
          <div className="kind-directory">
            <div className="kind-index" role="group" aria-label="큰 분류">
              {groups.map(group => (
                <button type="button" key={group.name} aria-pressed={active?.name === group.name}
                  onClick={() => setSection(group.name)}>{group.name}</button>
              ))}
            </div>
            <div className="kind-items" key={active?.name} role="group" aria-label={active?.name ?? '종류'}>
              {choices(options.filter(option => !active || active.kinds.includes(option.name)))}
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
