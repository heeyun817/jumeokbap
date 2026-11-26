# 주먹밥 웹 디자인 토큰

[적용 기준](../design/gs-retail.md). 웹 시안은 확인된 색과 섹션 제목 규격을 차용했다. 그리드·분기점·카드 곡률은 주먹밥 자체 규격이다.

| CSS 이름 | 값 | 사용 |
| --- | --- | --- |
| --paper | #FFFFFF | 헤더, 본문 |
| --ink | #1E2530 | 제목, 기본 버튼 바탕 |
| --cyan | #00D4EA | 활성 탭 밑줄, 선택 브랜드 테두리, 심벌 배경 |
| --active | #001C43 | 버튼 누름 |
| --muted | #515160 | 설명·단위 |
| --soft | #F4F5FB | 필터·영양 요약 면 |
| --line | #D6D9E1 | 구분선 |
| --ice | #E6FAFA | 선택 칩·상품 배경 |
| --font | "Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif | 로컬 한글 글꼴 |
| --gutter | clamp(16px,4vw,84px) | 웹 좌우 간격, 모바일 16px |
| --radius | 18px | 카드 곡률 |
| --pill | 36px | 칩·CTA 곡률 |
| --touch | 44px | 최소 조작 높이 |

본문 16px, 보조 13px, 섹션 제목 18px/700. 기본 그림자는 none. 760px 이하에서는 한 열 흐름과 두 열 상품 목록을 쓰고 그 위에서는 필터와 유동 다열 목록을 병치한다.
