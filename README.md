# 주먹밥

편의점, 카페, 프랜차이즈 음식을 **목적별 영양 점수**로 줄 세워 보는 사이트입니다.

https://jumeokbap.vercel.app

- **목적**: 체중 감량, 근육 증량, 저당, 저나트륨, 고단백
- **매장**: 카페, 편의점, 버거, 피자, 치킨, 베이커리, 식당
- **점수**: 1회 제공량(1개, 1잔, 1조각) 기준 100점 만점. 식사, 간식, 음료끼리만 비교합니다. 커피와 도시락을 한 줄에 세우지 않습니다.
- **목적이 먼저**: 목적을 고르면 거기에 맞는 메뉴만 후보가 됩니다. 근육 증량과 고단백은 단백질 급원(1회 5.5g, 100kcal당 2.75g 이상)만 줄 세우므로 아메리카노는 나오지 않습니다.
- **내 기준**: 목적별 기본 배점 대신 항목마다 비중을 직접 정해 랭킹을 볼 수 있습니다.
- **비교**: 상품을 4개까지 담아 점수와 영양정보를 나란히 봅니다.
- 로그인도, 방문자가 저장하는 데이터도 없습니다. 고른 조건, 내 기준 배점, 비교할 상품은 주소(URL)에만 담깁니다.

점수는 영양성분표 숫자를 비교하기 위한 참고용입니다. 의료나 영양 상담을 대신하지 않습니다.

## 구조

```
매일 04:00 GitHub Actions에서 크롤러 실행
  → 식약처 영양성분DB, 푸드QR, 브랜드 홈페이지, 편의점 상품 목록 수집
  → Supabase products 테이블에 바로 저장 (실행 기록은 crawl_runs)
  → 웹이 DB를 읽어 화면을 만듦 (최대 10분 캐시, 다시 빌드할 필요 없음)
```

npm workspaces로 묶은 저장소입니다.

| 폴더 | 내용 |
|---|---|
| `apps/web` | 웹 사이트. Next.js (App Router) |
| `packages/core` | 상품 형식과 검증, 1회 제공량 환산, 점수 공식, 상품 종류 분류 |
| `packages/crawler` | 수집기, DB 쓰기, 마이그레이션, 백업과 복원 |
| `supabase/migrations` | DB 테이블 구조 |
| `docs` | 계획, 데이터 출처, 점수 기준, 디자인 문서 |

## 시작하기

Node.js 22 이상이 필요합니다.

```bash
npm ci
npm run dev          # http://localhost:3000
```

웹을 띄우려면 `apps/web/.env.local`이, 크롤러를 돌리려면 루트의 `.env.local`이 필요합니다. 두 파일 모두 git에 올리지 않습니다.

| 변수 | 파일 | 용도 |
|---|---|---|
| `SUPABASE_URL` | 둘 다 | Supabase 프로젝트 주소 |
| `SUPABASE_PUBLISHABLE_KEY` | `apps/web/.env.local` | 웹의 읽기 전용 키. 숨기지 않은 상품만 읽힘 (행 수준 보안) |
| `SUPABASE_DB_URL` | `.env.local` | 크롤러가 DB에 쓸 때 쓰는 접속 주소 |
| `SUPABASE_SECRET_KEY` | `.env.local` | 백업 파일을 Storage에 올릴 때 사용 |
| `DATA_GO_KR_SERVICE_KEY` | `.env.local` | 공공데이터포털 인증키 (식약처 영양성분DB, 푸드QR) |

## 명령어

```bash
npm test                     # 전체 테스트
npm run typecheck            # 전체 타입 검사

npm run crawl                # 모든 브랜드 수집
npm run crawl -- cu starbucks   # 고른 브랜드만 수집

npm run db:migrate --workspace=packages/crawler   # supabase/migrations 적용
npm run db:backup  --workspace=packages/crawler   # products 백업
npm run db:restore --workspace=packages/crawler -- <파일 이름>        # 내용만 보기
npm run db:restore --workspace=packages/crawler -- <파일 이름> --yes  # 실제 복원
```

## 자동으로 도는 것

| 워크플로 | 언제 | 하는 일 |
|---|---|---|
| `ci.yml` | push, PR | 타입 검사, 테스트 |
| `crawl.yml` | 매일 04:00 (KST) | 전체 수집 후 DB 저장. 상품 수가 갑자기 줄면 저장하지 않음 |
| `backup.yml` | 일요일 03:00 (KST) | `products` 테이블을 비공개 Storage 버킷 `backups`에 저장. 8주 지난 백업은 삭제 |

워크플로에는 GitHub 저장소 Secrets(`SUPABASE_DB_URL`, `DATA_GO_KR_SERVICE_KEY`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`)가 필요합니다.

컴포즈커피, 서브웨이, 세븐일레븐은 GitHub 서버에서 접속이 막혀 있습니다. 이 세 곳은 가끔 이 컴퓨터에서 직접 수집합니다.

```bash
npm run crawl -- compose subway convenience
```

## 배포

Vercel에 GitHub 저장소가 연결돼 있어서 `main`에 push하면 자동으로 배포됩니다.

- Root Directory: `apps/web`
- 환경변수: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (DB 접속 주소와 비밀 키는 넣지 않음)
- 함수 지역: 도쿄 (`hnd1`). Supabase와 같은 지역

## 데이터 관리

Supabase 표 편집기에서 `products` 행을 직접 고칩니다.

- `hidden`: 사이트에서 숨김. 잘못 수집된 상품에 씁니다.
- `locked`: 크롤러가 덮어쓰거나 지우지 않음. 손으로 고친 값을 지킬 때 씁니다.

브랜드 로고는 저장소에 넣지 않고 공개 Storage 버킷 `brands`에 `<브랜드 id>.png`로 둡니다. 사이트에서는 `/brands/<id>.png`로 보입니다.

## 문서

- [개발 계획과 결정](docs/dev-plan.md)
- [데이터 출처](docs/data-sources.md)
- [점수 기준](docs/scoring.md)
- [디자인 토큰](docs/design-tokens.md)
