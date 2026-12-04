# 5단계 시각 회귀 (2026-12-04)

명령: `npm run test:visual` (tools/qa/visual.mjs → `GB_PUBLIC=1 vite build --mode single` → `playwright test -c playwright.visual.config.ts`).
기준 이미지: `tests/visual/__screenshots__/linux/` 33장, 540x960 (9:16), 배율 1. 공개 빌드(받은 그림 없음)로만 찍는다.
화면 차례: `tests/visual/screens.ts` (tools/qa/shots.mjs 와 같은 창구로 띄운다).

## 찍는 화면 (33)

시작, 슬롯(빈 것), 설정, 난이도, 인트로 대화, 파트너 선택, 출근 전 대화(선택지), 영업 시작, 영업 버거 판, 영업 몰림, 일시정지, 정산 1쪽, 정산 2쪽(성장), 마감 후, 주간 평가, 주급, 주말, 브리핑, 브리핑 사건(비), 내 정보, 내 정보 크루, 매점, 영업 중 사건 창(프라이어 고장), 대화(이야기), 다인 장면 선택지, 다인 장면(아버지·라이더), 추억 크루 탭, 추억 함께 탭, 다시보기, 대화 기록, 설정 아주 크게+높은 대비, 설정 기본값 되돌리기, 슬롯(저장 있음, 고정 시각).

## 고정한 것

| 흔들리는 것 | 고정 방법 |
|---|---|
| 게임 난수 | `?seed=7` |
| 장면 애니메이션 | `?manual=1`: 루프 없이 `window.game.step()` 만. 애니메이션 시간은 스텝 수(sceneT) |
| 벽시계 (슬롯의 저장 시각, 시작 화면의 크루, 늦게 온 그림이 나타나는 정도 `imgFade`) | Playwright `page.clock.install` + `pauseAt`: Date 와 performance.now 를 멈춘 가짜 시계로. 찍기 전에 `runFor(2000)` 으로 나타남(0.18초)을 끝낸다 |
| 글꼴 | `document.fonts.ready` 를 기다린 뒤 그린다 |
| 그림 도착 | `__gb.imageStats()` 의 ready = slots 를 기다린 뒤 24스텝 더 돌려 그린다 |
| 저장 | 빈 localStorage 에서 시작 |
| 시간대·언어 | Asia/Seoul, ko-KR |

게임 코드에 시험용 시간 창구를 따로 만들지 않았다. 처음에는 `setFixedTime`(Date 만 고정)으로 찍었다가 두 번째 실행에서 5장이 달랐다
(출근 전·영업 시작·대화·다인 선택지·추억). 원인은 `src/assets/images.ts` 의 `imgFade` 가 performance.now(벽시계)로 그림을 서서히 보이게 하는 것이었고,
performance.now 까지 멈추는 `clock.install` 로 바꾸자 사라졌다.

## 흔들림 확인 (같은 컨테이너에서 두 번)

| 실행 | 결과 |
|---|---|
| `VISUAL_DUMP=…/run1 npm run test:visual -- --no-build` | 통과 |
| `VISUAL_DUMP=…/run2 npm run test:visual -- --no-build` | 통과 |
| run1 과 run2 의 PNG 33장 `cmp` | 33장 모두 바이트까지 같다 (다른 화소 0) |
| run1 과 기준 이미지 `cmp` | 33장 모두 바이트까지 같다 |

## 허용 오차와, 그것이 실제로 잡는지

`threshold: 0.02` (화소 하나의 YIQ 색 차이), `maxDiffPixelRatio: 0.002` (화면당 다른 화소 0.2%, 1037화소).

| 일부러 바꾼 것 (시험 뒤 되돌림, cmp 로 확인) | threshold 0.1 | threshold 0.02 |
|---|---|---|
| `src/render/tokens.ts` brandD `#e5a400` → `#e5a401` (파랑 1단계) | 통과 (못 잡음) | 시험 안 함 |
| `src/render/tokens.ts` brand `#ffc62e` → `#ffb62e` (초록 16단계) | 통과 (못 잡음) | **실패: 33장 가운데 23장이 다름** (다른 화소 3810 ~ 246626, 화면의 0.7% ~ 48%) |

그래서 문턱을 0.02 로 낮췄다. 0.2%(화소 수) 여유는 CI 의 크로미움 판(Playwright 1.64.1 이 받는 1248)과 이 컨테이너의 판(1243)이 다른 데서 오는 글자 가장자리 차이 몫이다.

## 확인 못 한 것

- **CI 에서 기준 이미지가 그대로 맞는지 확인 못 함.** 기준은 이 컨테이너의 크로미움 1243 과 이 컨테이너의 글꼴(대체 글꼴 포함)로 찍었다. CI(ubuntu-latest + `playwright install --with-deps chromium`, 1248)에서 글꼴 대체나 안티에일리어싱이 0.2% 넘게 다르면 실패한다. 그때는 CI 가 올린 diff 를 보고, 화면이 맞으면 CI 와 같은 판에서 기준을 다시 찍는다.
- 받은 그림이 든 빌드의 시각 회귀는 하지 않는다 (공개 저장소에 남길 수 없다). 받은 그림 쪽 화면은 tools/qa/shots.mjs 로 찍어 scratchpad 에서만 본다.
