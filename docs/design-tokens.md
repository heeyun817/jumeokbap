# 주먹밥 웹 디자인 토큰

GS 리테일 디자인 가이드(`design/gs-retail.md`, 외부 문서라 저장소에 넣지 않고 로컬에만 둠)를 화면에 옮긴 값이다. 구현은 [globals.css](../apps/web/src/app/globals.css)를 따른다.

| CSS 토큰 | 값 | 사용처 |
| --- | --- | --- |
| --ink / --paper | #1E2530 / #FFFFFF | primary-dark 본문·선택 필터·주요 버튼, 흰 바탕과 반전 글자 |
| --signature / --focus | #00D4EA | 매장 탭 밑줄, 선택 브랜드 테두리, 켜진 스위치, 키보드 포커스 |
| --pressed | #001C43 | 주요 버튼 눌림 |
| --surface / --line / --muted | #F4F5FB / #D6D9E1 / #515160 | 카드와 사진 바탕, 테두리, 보조 글자 |
| --card-radius | 18px | 상품·점수 카드와 영양표 외곽. 그림자 없이 바탕으로 구분 |
| --pill-radius / --button-radius | 999px / 36px | 필터·스위치·배지 / 주요·보조 버튼 |
| --target / --gutter | 44px / 모바일 16px | 필터 최소 터치 영역 / 화면 좌우 여백 |
| --display / --sans | 배민 주아체 / 프리텐다드 | 화면 제목 / 본문·상품명·숫자. 숫자는 tabular-nums |
| --photo-ground / --photo-inset | --surface / 6% | 1:1 사진 칸. 스타벅스는 cover, 그 외는 contain |

- **action-pill** — 카테고리와 목적은 흰 바탕과 회색 선, 선택하면 진한 바탕과 흰 글자. 여러 줄로 감싼다.
- **segmented-tab / category-icon-grid** — 매장은 가로 스크롤 밑줄 탭. 브랜드는 지름 56px 원 아래에 이름을 두고 선택하면 청록 테두리와 굵은 이름을 쓴다.
- **button-primary** — 전체 랭킹과 더 보기는 진한 채움, 보조 행동은 흰 바탕 테두리형.
- **promo-tag** — 사진 왼쪽 위에 12px 순위·추천 배지. 순위는 진한 채움, 추천은 흰 바탕과 진한 테두리. 텍스트 목록에서는 상품 정보 위에 둔다.
- **영양표** — 외곽 2px, 제목 아래 5px. 숫자를 오른쪽에 맞춘다.
