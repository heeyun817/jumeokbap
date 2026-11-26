import type { Metadata, Viewport } from 'next';
import { Jua } from 'next/font/google';
import './globals.css';

// 배민 주아체. Google Fonts serves it in unicode-range slices, so a page loads only the
// glyphs it uses instead of the whole 2MB font.
const jua = Jua({ weight: '400', variable: '--font-jua', display: 'swap', preload: false });

export const metadata: Metadata = {
  title: { default: '주먹밥', template: '%s | 주먹밥' },
  description: '편의점·버거·카페 상품을 목적별 영양 점수로 비교',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={jua.variable}>
      <body>
        <main>
          {children}
          <footer>
            <p>영양정보 출처　식품의약품안전처 식품영양성분DB, 푸드QR</p>
            <p>점수는 영양성분 비교를 위한 참고용이며 의료나 영양 상담을 대신하지 않습니다.</p>
          </footer>
        </main>
      </body>
    </html>
  );
}
