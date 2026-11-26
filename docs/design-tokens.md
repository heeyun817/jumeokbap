# 주먹밥 웹 토큰

실제 구현은 [globals.css](../apps/web/src/app/globals.css)에 둔다.

| 이름 | 값 | 역할 |
| --- | --- | --- |
| `--paper` / `--ink` | #FFFFFF / #191B19 | 상품 사진 배경과 본문 |
| `--surface` / `--muted` | #F4F5F2 / #59605B | 사진 대기면과 보조 정보 |
| `--line` | #CBD0CA | 목록 행과 표 구분 |
| `--sans` | Gothic A1, Apple SD Gothic Neo, Malgun Gothic, sans-serif | 한글 상품명과 포장 표기 |
| 숫자 | 본문 서체의 `tabular-nums` | 점수·순위·영양 수치의 자릿수 정렬 |
| `--photo-ground` / `--photo-inset` | #F5F5F3 / 6% | 정사각 사진 칸의 바탕과 사방 여백 |
| `--gutter` | clamp(16px, 4.2vw, 80px) | 양옆 여백 |

본문 16px, 보조 13px. 점수는 모바일 목록 22px, 데스크톱 목록 26px, 상세 42~76px. 영양표 외곽선 2px, 제목 아래 5px. 사진은 1:1 칸의 안쪽 88%에 원래 비율로 전부 보이게 맞춘다. 사진이 없으면 목록의 사진 칸을 접고 브랜드·상품명·수치를 표시한다. 같은 순위는 묶음의 첫 상품에만 적는다. 760px 이하에서 사진 목록은 두 열, 상세와 기준 안내는 한 열로 전환한다. 키보드 포커스에는 3px 파란 외곽선을 표시한다.
