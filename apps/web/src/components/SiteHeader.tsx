import Link from 'next/link';
import Image from 'next/image';

type Section = 'home' | 'kinds' | 'ranking' | 'scoring' | 'product' | 'compare';

export function SiteHeader({ current, query = '' }: { current: Section; query?: string }) {
  const link = (section: Section, href: string, label: string) => (
    <Link href={`${href}${query}`} aria-current={current === section ? 'page' : undefined}>
      {label}
    </Link>
  );
  return (
    <header>
      <Link className="logo" href="/">
        <Image src="/jumeokbap-round.webp" alt="주먹밥 홈" width={420} height={129} unoptimized />
      </Link>
      <nav aria-label="주 메뉴">
        {link('home', '/', '매장 탐색')}
        {link('kinds', '/kinds', '종류별')}
        {link('ranking', '/ranking', '영양 랭킹')}
        {link('scoring', '/scoring', '점수 기준')}
      </nav>
    </header>
  );
}
