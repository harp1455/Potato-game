# 이어서 작업하기 / 릴리스하기 — 현재 상태 (2026-12-21, v1.0.0)

새 세션이나 새 환경에서 이 파일부터 읽는다. 작업 기록은 아래 "2026-12-07 작업 기록".

## 지금 상태

- `main` 에 2026-12-07 작업이 전부 병합됐다 (PR #2 글꼴, #3 배경음, #4 플레이 피드백 2차).
- 플레이 링크(비공개 아티팩트): https://claude.ai/artifact/UX2ydEqtt9ySCLfLb6acHJ — `npm run build:release` 의 `dist-release/` 를 그대로 올린 것. 받은 그림·글꼴·배경음이 들어 있다.
- **v1.0.0** (2026-12-21): 검수 모드를 껐다 (`src/save/memories.ts` `MEM_REVIEW_DEFAULT = false`, 추억은 본 장면만 열린다). 플레이 링크에 1.0.0 을 올렸다. 태그 `v1.0.0`, GitHub Release 는 바이너리 없이 메모만.
- 남은 일 (사용자): 서명한 AAB (`npm run android:release`, 업로드 키와 Android SDK 가 있는 기기에서), 스토어 업로드, 스토어 설명에 OpenTracks 음원 추출 금지 문구.

## 새 환경에서 시작할 때: `assets-private/` 되찾기

저장소는 공개라 받은 파일은 `assets-private/` (gitignore)에만 있다. 새 컨테이너·새 PC 에는 없다.

| 폴더 | 내용 | 되찾는 곳 |
|---|---|---|
| `crew/`, `chibi/` | 크루 스탠딩·치비 67장 | 플레이 링크 아티팩트 `assets/<이름>-<해시>.webp` |
| `bg/` | 배경 16장 (alley, bar, cafe, car, cinema, counter, crewroom, eaves, freezer, grill, hall, home, park, river, rooftop, street) | 같은 아티팩트. 같은 이름이 둘이면 크기가 다른 쪽이 받은 그림 (공개 기본 배경은 `assets/bg/` 에 있으니 해시로 가린다) |
| `bg-extra/` | 아직 안 쓰는 배경 2장 (park_night, river_dusk) | 아티팩트에 없다. 사용자에게 다시 받는다 |
| `music/` | 배경음 5곡 (title, tutor, shop, peak, talk) | 플레이 링크 아티팩트 `assets/*.mp3` |
| `fonts/` | 런드리고딕 Regular/Bold woff + 라이선스 PDF | 아티팩트의 `LaundryGothic-*.woff`. 라이선스 PDF 는 사용자에게 |
| `art.json` | 표정 목록 (crew/face/chibi) | 비공개 아티팩트 https://claude.ai/artifact/AxFRMcfxRrBq7ydEXiJnz4 |

되찾은 뒤 `npm run check:assets` 가 실패 0 이면 `assets/private-art.json` 의 해시와 같다는 뜻이다.

## 릴리스

`docs/release/RELEASE.md` 의 체크리스트를 따른다. 이번에 더한 항목:
- `MEM_REVIEW_DEFAULT = false` (안 바꾸면 `npm run android:release` 가 멈춘다)
- 스토어 설명·이용약관에 OpenTracks 조건 문구: "이 게임의 음악 파일을 추출하거나 게임 밖에서 사용·재배포하는 것을 금지합니다."

플레이 링크만 갱신할 때: `npm run build:release` → `dist-release/index.html` 과 `dist-release/assets/*` 를 아티팩트에 올린다 (한 파일 빌드는 16MiB 를 넘는다).

## 검사 (모두 통과한 상태로 병합)

`npx tsc --noEmit -p .`, `npm run test:unit` (769), `npm run test:e2e` (39), `npm run test:visual`, `npm run check:content`, `npm run check:assets`, `npm run build:release`. CI(GitHub Actions `test`, `android-debug`)는 `assets-private/` 없이 공개 빌드로 돈다.

---

## 2026-12-07 작업 기록

### 글꼴 (PR #2)
- 제목·큰 버튼 베이글팻, 숫자 파셜산스, 본문 런드리고딕(받은 파일, 수정·재배포 금지라 `assets-private/fonts/`).
- 상단 막대 숫자가 칸 밖으로 나가던 문제 수정.

### 배경음 (PR #3 → #4 에서 교체)
- 코드로 합성하던 단조로운 배경음을 곡 파일로 바꿨다. 장면별로 시작 화면 / 튜토리얼 / 영업 / 피크타임 / 대화 곡이 따로 나오고, 피크타임이 시작·끝나면 0.8초 동안 바꿔 튼다.
- 처음 넣은 Kevin MacLeod 곡(CC BY)은 "예스럽다"는 피드백으로, 사용자가 OpenTracks 에서 고른 곡으로 교체:
  시작 "ステラと塔の物語"(しゃろう), 튜토리얼 "ほんわかぷっぷー"(もっぴーさうんど), 영업 "Night trip"(Make a field Music), 피크 "Dustbound Drive"(G-MIYA), 대화 "サンタは中央線でやってくる"(しゃろう).
- OpenTracks 곡은 `assets-private/music/` (공개 저장소에 원본을 올리면 재배포). 공개 빌드·CI 는 Kevin MacLeod 곡을 대신 튼다. 출처와 음원 추출 금지 문구는 설정 화면 맨 아래.

### 플레이 피드백 2차 (PR #4)
- **진급 난이도 상향**: 누적 근무 100/300/600/1000/1500점, 평가 평균 1.5/2.0/2.4/2.8/3.0, 숙련 합 5/12/22/32/40 (`data/progression.json`). 모의 실행 승진 주 1/3/6/10/16 → 2/6/12/20/32.
- **대화 반복 금지**: 일상·출근 전·주말·연애 길·다인 장면은 한 번 본 것을 다시 고르지 않는다. 다 떨어진 날은 짧은 지문, 같은 약속은 두 번째부터 한 줄 요약. 사건(비, 고장 등)은 게임 진행용이라 계속 반복된다.
- **배경 로딩**: 그림이 오는 동안 임시 그림 대신 어두운 바탕, 그 위로 그림이 떠오른다. 배경은 시작 화면에서 미리 받는다.
- **새 배경 6장**: rooftop, river(밤 한강), park(낮 공원 — 공원 장면 12개가 모두 쉬는 날 낮), car, cinema, crewroom(교체). 세로 화면에 맞춰 가운데를 잘랐다.
- **추억 검수 모드**: 출시 전까지 안 본 장면도 추억에서 열어 다시 본다. "안 본 장면" 표시가 붙고, 다시보기의 선택은 저장에 남지 않는다.

### 사용자 검수 대기 / 다음 후보
- 사용자가 추억 탭에서 이벤트 306개를 검수 중: 이상한 부분을 알려 주기로 함.
- 예비 배경 2장(밤 공원, 노을 한강)을 쓸 장면을 정하거나 새로 쓸지.
- 진급 기준이 실제 플레이 감각에 맞는지 (필요하면 `data/progression.json` 만 고친다).
- 대화 곡 "サンタは中央線でやってくる" 의 크리스마스 느낌이 괜찮은지 사용자 확인.

## 2026-12-13 작업 기록: 외부 검수(GPT 6.3 astra, v0.5.0) 반영

보고서의 지적을 코드와 대조해 맞는 것만 고쳤다. 새 기능 제안은 사용자 결정 대기.

### 고친 것
- **고백 보류 뒤 다시 답하기, 민준 약속 재제안, 기념일**: 12-07 의 "반복 금지"가 작성자가 일부러 다시 여는 장면까지 막고 있었다. 관계 상태가 여는 장면(`gate`: 답, 막힌 답의 귀띔, 갈등, 기념일)은 다시 작성된 규칙(`once`, `gapDays`, `holdDays`, 기념일 회차)만 따른다. 그 밖의 되풀이 장면은 줄이 달라지는 판 수(`vary`)까지만 나온다 (`src/narrative/arc.ts` 의 `variants`, `fresh`).
- **민준 고백 조건**: `diff(trust,heart)>=-6` 을 문에서 뺐다. 민준은 설렘이 신뢰보다 빨리 올라(나눔 2/3/5) 호감을 쌓을수록 문이 닫혔다. 그 차이는 답 장면의 대사 갈래에만 쓴다 (`data/bonds.json`, `design/gdd/romance-branches.md`).
- **다시보기**: 사귀는 중에도 고백 장면의 선택지가 다 나온다. A 보너스 대사가 붙는다. 추억 칸 부제의 `{name}` 이 채워진다.
- **마감 후 카드**: 실제로 열릴 장면과 같은 판단으로 표시한다 ("새로운 이야기" / "할 말이 있어 보여요" / "소소한 일상" / "같이 퇴근하기"). 조사 "민준과", "성도와".
- **시작 화면 단축키 안내**: 재료 키를 Q~U 로 (U 는 시즌 재료).
- 회귀 테스트: `tests/integration/romance-gates.spec.ts` (고치기 전 코드에서 실패를 확인).

### 반영하지 않은 제안 (사용자 결정 대기)
- 마감 카드에 "A 보너스" 표시, 1일차 튜토리얼 줄이기(콘은 2일차), 1일차 다인 장면 맛보기, "오늘의 근무 기록 복사", 연인 귀띔 대사, 단골 대사 다듬기, 민준 도입 연출, 약속을 안 잡았을 때의 귀띔.

## 2026-12-21 작업 기록: v0.5.0 공개 검수 반영과 1.0.0

- PR #6: 광식 `gwangsik_q` 가 막힌 답 뒤 6근무일마다 다시 열린다 (`gate:'blocked'`, `gapDays:6`, 거절 플래그면 안 열림). 여러 탭에서 같은 슬롯을 열면 먼저 저장한 탭만 쓰고 다른 탭은 저장을 멈추고 알린다 (`src/save/store.ts` 의 stamp, `save.ts` 의 `saveStale`). 단축키: M 은 음소거만, 내 정보 E, 한 번 더 K.
- 1.0.0: 검수 모드 끔, `npm run version:sync -- 1.0.0` (versionCode 10000).
- `assets-private/` 는 플레이 링크 아티팩트에서 sha 대조로 되찾았다 (bg-extra 2장은 아티팩트에 없어 못 찾음, 빌드에는 안 쓰임).
