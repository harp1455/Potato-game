# 골든번 5단계 시험 계획 (2026-12-04)

5단계 시험 체계: 단위 → 통합(E2E) → 시각 회귀 → 장기·저사양 수동 명령 → 실기기 사람 확인.
"자동" 칸은 명령이 통과·실패를 낸다. "사람" 칸은 기계로 대신할 수 없어 사람이 기기를 들고 확인하는 것이다. 사람 칸은 확인한 사람·기기·날짜를 적기 전까지 미확인이다.

## 1. 자동 (CI: .github/workflows/ci.yml, 푸시·PR 마다)

| 단계 | 명령 | 무엇을 | 어디 |
|---|---|---|---|
| 타입 | `npm run typecheck` | 게임 코드, 시험, 도구의 타입 | tsconfig.json, tsconfig.tools.json |
| 단위 | `npm run test:unit` | 규칙(경제, 관계 축, 조건식, 저장 봉투·체크섬·백업·이관, 설정, 스크롤, 대화 기록, 추억 해금, 사건 엔진 …) | tests/unit/ (Vitest) |
| 대본 | `npm run check:content` | 화면 문구·대본 형식, 금지어, 말씨 | tools/content/ |
| 빌드 | `npm run build`, `npm run build:public`, `npm run build:release` | 웹 빌드, 공개 빌드(받은 그림 없음), 배포 빌드(점검 창구 없음) | vite.config.ts |
| 배포 창구 | `build:release` 안의 `check-release` | 배포 번들에 window.game, __gb, ?debug 등이 남지 않았는가 | tools/release/check-release.mjs |
| 에셋 | `npm run check:assets`, `third-party.mjs --check`, `version:sync` | 받은 그림·키·APK 가 추적되지 않는가, 출처 목록, 라이선스 목록, 버전 연결 | tools/release/ |
| 통합 | `npm run test:e2e` | 부팅, 결정성, 새 게임→영업→정산, 성장·사건, 설정, 추억·다시보기·대화 기록, **저장 복구**, **터치·화면비** | tests/integration/ (Playwright, dist-single 을 디스크에서) |
| 시각 회귀 | `npm run test:visual` | 공개 빌드 핵심 화면 33장 기준 비교 (문턱 0.02, 화면당 0.2%) | tests/visual/, production/qa/evidence/qa-phase5/visual.md |
| Android | `android-debug` 잡 | 공개 그림만으로 디버그 APK (서명 키 없음). 실패해도 웹 잡을 막지 않는다(continue-on-error), 손으로도 돌린다(workflow_dispatch) | tools/release/android.mjs |

### 5단계에서 더한 자동 시험

- **저장 복구** `tests/integration/save-recovery.spec.ts` (6): 체크섬이 틀린 저장 → .bak 으로 복구 + "저장을 복구했어요" 띠 / 잘린 JSON(쓰기 도중 끊김) → 복구 / 체크섬을 다시 맞춘 범위 밖 값 → 백업으로, 백업 없으면 "불러올 수 없는 저장이에요" 와 새 게임 확인 창 / 내보내기 → 망가진 코드 거부 → 다른 슬롯에 가져오기 → 판의 내용 동일 → 이어 하기 / 영업 도중 페이지 닫힘 → 그날 아침 저장 / localStorage 꽉 참(QuotaExceededError 흉내) → "저장하지 못했어요 · 기기 저장 공간이 부족해요", 게임 계속, 풀린 뒤 백그라운드 전환 때 다시 씀.
  안내가 실제로 그려졌는지는 캔버스에 그린 글자(fillText)를 모아 본다.
- **터치·화면비** `tests/integration/touch.spec.ts` (7): Pixel 7·iPhone 14 흉내(hasTouch, isMobile)에서 손가락으로만 새 게임 → 난이도 → 대화(선택지 누름) → 파트너 → 영업(그릴, 버거 판 열고 닫기) → 일시정지 → 추억(끌어 넘기기, 관성) → 정산 → 대화 → '기록' 버튼을 눌렀다 밖으로 끌면 취소, 길게 눌렀다 떼면 열림 → 대화 기록 끌기(닫히지 않음) → 닫으면 대화로.
  화면비 5종(9:20 360x800, 9:16 405x720, 3:4 768x1024, 가로 915x412, 접는 폰 673x841)에서 시작·슬롯·설정·난이도·파트너·영업·일시정지의 그려진 모든 누름 영역의 가운데와 네 귀퉁이 안쪽을 눌러 그 자리의 맨 위 영역이 눌리는지.
- **시각 회귀** `tests/visual/visual.spec.ts`.

### 시험이 실제로 잡는지 (일부러 고장 내고 돌려 본 것, 시험 뒤 원래대로 되돌리고 cmp 로 확인)

| 고장 | 잡은 시험 |
|---|---|
| store.ts 가 백업을 읽지 않게 | 저장 복구 1·2·3 실패 (처음 판의 3번은 이 고장에도 통과해서, 백업의 판과 통째로 같은지 비교하도록 고쳤다) |
| save.ts 의 꽉 참 안내 문구를 다른 것으로 | 저장 복구 6 실패 |
| screen.ts toStage 의 y 에 +30 (터치 좌표 어긋남) | 화면비 5개 모두 실패 (처음 판은 가운데만 눌러서 못 잡았다: 귀퉁이를 더함) |
| tokens.ts 브랜드색 #ffc62e → #ffb62e | 시각 회귀 23장 실패 (문턱 0.1 에서는 못 잡아 0.02 로) |

## 2. 손으로 돌리는 명령 (오래 걸려 CI 에 넣지 않음)

| 명령 | 무엇을 | 결과 |
|---|---|---|
| `npm run build:single && npm run qa:long` | 24주 장기 플레이 3판(난이도 3), 크루 6 × 연애 길 3 = 18판, 사건 19종 지정 1판: 페이지 오류, 멈춤, 힙·그리기·스텝 시간 추이, 관계 단계·길·장면·사건 커버리지 | production/qa/evidence/qa-phase5/longplay.md, coverage.md |
| `npm run build && npm run qa:lowspec` | CPU 1·4·6배 느리게 × 네트워크(제한 없음·빠른 3G·느린 3G): 첫 화면까지, 영업 중 프레임 간격, 고정 스텝이 벽시계를 따라가는지, 메모리 | production/qa/evidence/qa-phase5/lowspec.md |
| `node tools/qa/replay.mjs http://127.0.0.1:<포트>/index.html <out.tsv> 40000` 두 번 → `cmp` | 결정성. 기준 production/qa/evidence/replay/phase4.tsv | 상태 해시가 바뀌면 새 기준과 이유를 남긴다 |
| `node tools/qa/shots.mjs <주소> <폴더>` | 화면 전부 찍기. 받은 그림 빌드로 찍은 것은 저장소 밖(scratchpad)에만 | |

언제: 출시 후보마다, 그리고 저장·관계·사건·그리기·불러오기를 건드린 변경 뒤.

## 3. 사람이 기기로 확인할 것 (자동으로 대신 못 함)

| 항목 | 왜 사람이 | 어떻게 | 통과 기준 |
|---|---|---|---|
| 실기기 터치감 | 에뮬레이션은 손가락 크기·누름 지연·오터치를 재현하지 못한다 | 저가 안드로이드 1대 + 최근 폰 1대로 새 게임 → 영업 3일 → 대화 → 추억 → 대화 기록 | 버튼을 다시 누를 일이 없다. 영업 중 그릴·튀김·음료·조립을 한 손으로 놓치지 않는다. 목록 끌기가 누름으로 잘못 먹지 않는다 |
| 120Hz 화면 | 헤드리스에서는 화면 주사율이 없다 | 120Hz 폰에서 영업 1일 | 움직임이 두 배로 빨라지지 않는다(고정 스텝), 끊김이 눈에 띄지 않는다 |
| 백그라운드 종료·복귀 | 운영체제가 앱을 죽이는 일은 흉내 낼 수 없다 | 영업 중 홈 → 다른 무거운 앱 여럿 → 복귀 / 설정에서 강제 종료 → 다시 열기 | 영업 중이면 일시정지로 돌아온다. 강제 종료 뒤에는 그날 아침부터 이어진다. 저장이 사라지지 않는다 |
| Android 뒤로 가기 | 실제 Capacitor 앱 안에서만 동작 | 시작 화면·슬롯·설정·추억·대화 기록·영업에서 뒤로 | 화면마다 한 단계씩 돌아가고, 시작 화면 첫 화면에서는 앱이 뒤로 간다 |
| 소리 귀로 듣기 | 소리의 크기·어울림·찢어짐은 귀로만 | 이어폰과 폰 스피커로 전체·효과음·배경 음량 0/50/100, 음소거, 백그라운드 복귀 | 찢어지는 소리, 갑자기 큰 소리가 없다. 백그라운드에서 소리가 나지 않는다 |
| 진동 | navigator.vibrate 가 있는 기기에서만 | 설정의 진동 켜고 끄기 | 끄면 울리지 않는다 |
| 글자 크게·높은 대비 | 실제 화면 밝기·크기에서 읽히는지 | 아주 크게 + 높은 대비로 대화·선택지·대화 기록 | 글이 잘리거나 겹치지 않는다 |
| 노치·둥근 모서리 | Safe Area 는 실기기마다 다르다 | 노치 폰, 펀치홀 폰에서 세로 | 버튼·글이 가려지지 않는다 |
| 발열·배터리 | 에뮬레이션 불가 | 영업 30분 연속 | 손에 뜨겁다 싶지 않다. 배터리 사용 기록 |

## 4. 결과를 어디에

- 자동: CI 로그, 실패 시 `test-results/` (Playwright diff 포함) 업로드.
- 수동 명령: production/qa/evidence/qa-phase5/.
- 사람 확인: 이 표에 날짜·기기·확인한 사람을 덧붙이고 스크린샷(공개 빌드)이나 메모를 production/qa/evidence/qa-phase5/ 에.

## 5단계 검증 지적 반영 (2026-12-04)

시각 회귀 기준 이미지(`tests/visual/__screenshots__/linux/`)를 `npm run test:visual -- --update-snapshots=all` 로 다시 찍었다. 바뀐 화면과 이유:

| 화면 | 이유 |
|---|---|
| 01-title | 버전 표기가 고정 글자 'v0.1.0 beta'(ink3)에서 package.json 버전 'v0.5.0'(ink2)으로 |
| 05, 07, 25, 26, 29 (대사 창) | 화자 이름표 바탕을 크루 색에서 흰 글자와 4.5:1 이 되게 어둡게 깎은 색으로 (`src/render/contrast.ts`) |
| 27-memories-crew, 28-memories-together | 썸네일 표정이 장면의 첫 표정으로, 함께 탭 두 명의 크기·위치, 칸 부제(첫 대사·카드 문구), 자물쇠 ink2, 아래 안내 ink2 |
| 30-backlog | 이름표 대비 (위와 같음) |
| 31-settings-xlarge-contrast | '아주 크게'에서 묶음·줄 이름이 커짐, 스위치 켜짐이 민트 + 체크, 대비 높이기의 ink3 #5f6879 |

다시 찍은 뒤 두 번 돌려(VISUAL_DUMP) 33장이 두 실행끼리, 그리고 기준 이미지와 바이트까지 같았다. 받은 그림 없이 공개 빌드(GB_PUBLIC=1)로만 찍었다.
같은 공개 빌드로 찍은 확인용 캡처: `production/qa/evidence/ui-phase5-fix/` (다시보기 선택지 안내, 추억 칸 구분, 아주 크게, 대비, 스위치, 앱 아이콘·스플래시).

재생: `node tools/qa/replay.mjs http://127.0.0.1:4651/index.html <out> 40000` 두 번, 1360줄이 서로 같고 `production/qa/evidence/replay/phase4.tsv` 와도 같다 (상태 해시 그대로라 phase5.tsv 는 두지 않았다). 화면 그리기와 도구만 바뀌었고 게임 상태는 건드리지 않았다.
