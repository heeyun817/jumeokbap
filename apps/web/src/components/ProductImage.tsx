'use client';

import { useState } from 'react';

/** The seller's photo when there is one; the illustration if it is missing or fails to load. */
export function ProductImage({ src, fallback, className }: { src?: string; fallback: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const url = src && !failed ? src : fallback;
  return (
    // Remote store photos: plain <img> so no image proxy or domain config is needed.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={url}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}
