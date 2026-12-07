# 글꼴 교체 (Jua·검은고딕 → 베이글팻·파셜산스·런드리고딕) — 2026-12-06

font-research 로 고른 세 글꼴. 라이선스 판정은 각 배포처 원문을 읽고 정했다 (법률 자문이 아니다).

| 글꼴 | 제작 | 라이선스 (원문) | 받은 곳 | 역할 | 저장소 |
|---|---|---|---|---|---|
| 베이글팻 Bagel Fat One | 김경원, JAMO | SIL OFL 1.1 (`assets/fonts/OFL-BagelFatOne.txt`) | github.com/google/fonts `ofl/bagelfatone` | 로고, 굵은 36px 이상 (화면 제목·큰 버튼) | 부분 글꼴 woff2, 공개 |
| 파셜산스 Partial Sans KR | 박준영 | 자체 라이선스 (`assets/fonts/LICENSE-PartialSansKR.txt`) | 눈누 1186 → 제작자 배포 파일 | 숫자(`uiNum`), 로고 영문 | 부분 글꼴 woff2, 공개 |
| 런드리고딕 LaundryGothic | (주)의식주컴퍼니 | 자체 라이선스 (`laundrygothic_font_license.pdf`, 24.04.15) | static.laundrygo.com/etc/laundrygothic_ttf.zip | 대사·본문·UI (Regular / Bold) | 배포 파일 그대로, **assets-private/** |

용도별 판정 (O 가능 · X 불가)

| | 인쇄 | 웹 임베딩 | 앱 탑재 | 영상 | 포장 | BI/CI | 수정(부분 글꼴) | 파일 재배포 |
|---|---|---|---|---|---|---|---|---|
| 베이글팻 | O | O | O | O | O | O | O | O (판매 금지, 라이선스 동봉) |
| 파셜산스 | O | O | O | O | O | O | O | O (유료 판매 금지, 반사회적 제작물 금지) |
| 런드리고딕 | O | O | O | O | O | O | **X** | **X** (임의 수정·재배포·판매 금지) |

- 런드리고딕은 "임베딩: 웹사이트 및 프로그램 서버 내 서체 파일 탑재 O", "디바이스: 애플리케이션 UI 탑재 O" 지만 "폰트 파일을 임의 수정 및 재배포할 수 없다". 그래서 부분 글꼴로 줄이지 않고 배포처 webfont/*.woff 를 그대로 쓰고, 공개 저장소에 두지 않는다. 앱·플레이 링크 빌드에만 들어가고, 공개 빌드 본문은 기기 글꼴(Pretendard, Noto Sans KR …)로 그린다.

## 확인한 것 (fontTools)

| 파일 | 패밀리 | 굵기 | 한글 | KS X 1001 2,350 | 게임 글자 1,168 | ASCII |
|---|---|---|---|---|---|---|
| BagelFatOne-Regular.ttf (원본) | Bagel Fat One | 400 | 2,783 | 2,350 | 1,168 | 95 |
| BagelFatOne-subset.woff2 (354 KB) | Bagel Fat One | 400 | 2,350 | 2,350 | 1,168 | 95 |
| PartialSansKR-Regular.otf (원본) | Partial Sans KR | 400 | 2,780 | 2,350 | 1,168 | 95 |
| PartialSansKR-subset.woff2 (128 KB) | Partial Sans KR | 400 | 2,350 | 2,350 | 1,168 | 95 |
| LaundryGothic Regular.woff (349 KB) | LaundryGothic Regular | 400 | 11,172 | 2,350 | 1,168 | 95 |
| LaundryGothic Bold.woff (355 KB) | LaundryGothic Bold | 700 | 11,172 | 2,350 | 1,168 | 95 |

## 확인한 게이트

- tsc, vitest 765/765, playwright e2e 37/37, check:content 경고 0, check:assets 실패 0 (공개 빌드에 런드리고딕 없음), build:release + check-release 0건
- 결정론 리플레이 2회: 서로 같고 `replay/phase4.tsv` (1,360줄)와 같다 — 글꼴은 게임 상태에 닿지 않는다
- 시각 회귀 기준 이미지 33장 갱신 (local `linux/`)
- 이 폴더의 PNG 는 공개 빌드(받은 그림·런드리고딕 없음)로 찍었다. 받은 빌드의 화면은 저장소에 남기지 않았다

## CSS (index.html, src/assets/fonts.ts)

```css
@font-face { font-family: 'GB Display'; src: url('assets/fonts/BagelFatOne-subset.woff2') format('woff2'); font-display: swap; }
@font-face { font-family: 'GB Number';  src: url('assets/fonts/PartialSansKR-subset.woff2') format('woff2'); font-display: swap; }
/* GB Body (런드리고딕) 는 받은 빌드에서만 JS FontFace 로 등록: Regular = weight 100–600, Bold = 700–900 */
```

## 고침: 상단 막대 숫자가 칸 밖으로 나감 (2026-12-06, 사용자 제보)

파셜산스는 숫자 폭이 넓어 영업 화면 상단 막대에서 점수(100점)와 매출 칸(65,400)이 겹치고 '점'이 가려졌다.
- 숫자 글꼴은 크기로 나눈다: FS.lg(28) 이상의 큰 숫자(정산 합계, 결과 점수, 주급)만 파셜산스, 작은 숫자(상단 막대, 배지, 가격표)는 런드리고딕 굵게
- 시계 칸과 '점' 위치를 실제 숫자 폭(numWidth / uiNum 이 돌려준 폭)으로 잰다
- 매출 칸은 숫자에 맞춰 폭이 자라고, 점수 글자와 붙으면 숫자를 줄인다 (uiNum 의 maxW). 배지 숫자도 동그라미 폭을 넘지 않는다
- 증거: `hud_360_{a,b,c}.png` (공개 빌드, 360×800, 매출 0 / 65,400 / 1,234,500)
