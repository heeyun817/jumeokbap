'use client';

import { useState } from 'react';

/** The seller's product photo. Without one (or if it fails to load), a plain "no photo" tile. */
export function ProductImage({ src, className }: { src?: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <span className={['photo-missing', className].filter(Boolean).join(' ')}>사진 준비 중</span>;
  }
  return (
    // Remote store photos: plain <img> so no image proxy or domain config is needed.
    // eslint-disable-next-line @next/next/no-img-element
    <img className={className} src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
  );
}
