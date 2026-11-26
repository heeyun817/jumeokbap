'use client';

import { useState } from 'react';

export function ProductImage({ src, fallbackBrand }: { src?: string; fallbackBrand?: string }) {
  const [failedSrc, setFailedSrc] = useState<string>();
  if (!src || failedSrc === src) {
    if (!fallbackBrand) return <span className="photo-missing">사진 준비 중</span>;
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img className="fallback-logo" src={`/brands/${fallbackBrand}.png`} alt="" />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="product-photo" src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailedSrc(src)} />
  );
}
