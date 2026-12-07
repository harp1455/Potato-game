# 에셋 출처·라이선스·공개 범위 정책

골든번 저장소(`harp1455/Potato-game`)는 **공개**다. 그래서 파일마다 "어디서 왔나, 어떤 조건으로 쓰나, 어디까지 보여도 되나"를 적어 두고, 스크립트가 커밋과 빌드를 검사한다.

| 기록 | 내용 |
|---|---|
| `assets/provenance.yaml` | 파일(또는 폴더)마다 출처, 만든 도구, 라이선스, `scope`(공개 범위), `ships`(앱에 실리나) |
| `assets/private-art.json` | 받은 그림의 **이름·크기·sha256 만**. 그림 파일은 없다 |
| `docs/assets/THIRD-PARTY.md` | npm 의존성 라이선스 (스크립트가 만든다) |
| `tools/release/check-assets.mjs` | 위 기록과 git·빌드 결과를 대조한다 (`npm run check:assets`, CI) |

## 분류

### 1. 공개 저장소에 둬도 되는 것 (`scope: public`)

- **코드로 만든 그림** — `assets/bg/*.webp` 기본 배경 16장(PIL 스크립트), 게임이 캔버스에 직접 그리는 음식·손님·임시 인물(`src/render/`). `origin: code`.
- **글꼴** — 아래 "폰트" 항목. OFL 이라 같이 배포할 수 있고 라이선스 전문을 옆에 둔다.
- **앱 아이콘·스플래시** — `android/app/src/main/res/` 의 PNG 는 `tools/release/make-icons.mjs` 가 코드로 그린 버니(`origin: code`). xml 은 Capacitor 템플릿(MIT).
- **스크린샷 증거** — `production/qa/evidence/` 에 남기는 캡처는 `npm run build:public` 빌드로만 찍는다. 받은 그림이 찍힌 캡처는 저장소 밖(작업 임시 폴더)에만 둔다.

### 2. 받은 그림 (`scope: private`)

- 사용자가 준 스탠딩(`crew/`), 치비(`chibi/`), 배경(`bg/`). `assets-private/` 에만 있고 `.gitignore` 가 무시한다.
- 들어가는 곳: 플레이 링크용 웹 빌드(`npm run build`, `build:release`)와 Android 앱(`android:debug`, `android:release`). **공개 빌드(`build:public`)와 CI 에는 들어가지 않는다.**
- `npx cap sync` 가 복사하는 `android/app/src/main/assets/` 도 git 이 무시한다.
- 앱을 받은 사람은 APK 를 풀어 그림을 꺼낼 수 있다. "앱에 넣어 배포"까지 사용 허락이 있는지는 **사용자가 확인할 일**이다(이 문서가 정하지 않는다).
- 새 그림을 받으면: `assets-private/` 에 넣고 `art.json` 에 적은 뒤 `node tools/release/check-assets.mjs --record` 로 목록을 다시 적는다.

### 3. 생성·코드 그림

- AI 로 만든 그림은 지금 없다. 넣게 되면 `origin: ai`, `tool`, `model` 을 적는다. 디자인 원칙상 일러스트는 사용자가 준 것만 쓴다(`design/ui/design-system.md`).
- 코드로 그린 것은 `origin: code`, 만든 스크립트를 `tool` 에 적는다.

### 4. 폰트·소리

| 파일 | 글꼴 | 라이선스 | 쓰는 곳 · 공개 범위 |
|---|---|---|---|
| `assets/fonts/BagelFatOne-subset.woff2` | 베이글팻 (Bagel Fat One), 부분 글꼴 | SIL OFL 1.1 (`assets/fonts/OFL-BagelFatOne.txt`) | 로고, 굵은 36px 이상(화면 제목·큰 버튼) · public |
| `assets/fonts/PartialSansKR-subset.woff2` | 파셜산스 (Partial Sans KR), 부분 글꼴 | 제작자 자체 라이선스 (`assets/fonts/LICENSE-PartialSansKR.txt`) | 숫자(`uiNum`), 로고 영문 · public |
| `assets-private/fonts/LaundryGothic-{Regular,Bold}.woff` | 런드리고딕 (LaundryGothic) | (주)의식주컴퍼니 자체 라이선스 (같은 폴더의 `laundrygothic_font_license.pdf`) | 대사·본문·UI · **private** |

- 부분 글꼴은 KS X 1001 한글 2,350자 + 게임 문장에 쓰인 글자 + ASCII 를 담는다. 없는 글자(드문 이름 글자)는 글자 단위로 본문 글꼴로 내려간다.
- `src/core/env.ts` 의 글꼴 목록에 있는 Pretendard, SUIT, Noto Sans KR 등은 **기기에 있으면 쓰는 대체 글꼴**이라 번들에 들어가지 않는다. 공개 빌드(런드리고딕 없음)의 본문은 이것으로 그린다.
- OFL(베이글팻): 글꼴 파일만 따로 팔지 않는다, 라이선스 전문을 같이 둔다. 예약 글꼴 이름이 없지만 부분 글꼴은 CSS 에서 `GB Display` 로 부른다.
- 파셜산스: 모든 상업적 사용 가능, 글꼴 파일의 수정·복제·배포 가능, 글꼴 파일의 유료 판매와 반사회적 제작물 사용 금지. CSS 이름은 `GB Number`.
- 런드리고딕: 영리·비영리 사용과 앱·웹 탑재(임베딩, 디바이스 탑재)는 가능하지만 **글꼴 파일의 임의 수정·재배포·유료 판매는 금지**. 그래서 부분 글꼴로 줄이지 않고 배포처 웹폰트(.woff)를 그대로 쓰며, 공개 저장소에 올리지 않고 받은 그림과 같이 `assets-private/fonts/` 에서 앱·플레이 링크 빌드에만 넣는다(`src/assets/fonts.ts`). 해시는 `assets/private-art.json` 에 있어 공개 빌드에 섞이면 `check:assets` 가 막는다.
- 효과음: 파일이 없다. Web Audio 로 코드가 만든다(`src/audio/sfx.ts`).
- 배경음 (2026-12-07 교체): 사용자가 OpenTracks(구 DOVA-SYNDROME)에서 고른 다섯 곡 — 시작 화면, 튜토리얼, 영업(평소), 피크타임, 대화. 출처는 `src/audio/music.ts` 의 `MUSIC_PRIVATE`. OpenTracks 는 작곡가 참가 규약으로 AI 생성 곡을 금지한다.
  - 곡 파일은 `assets-private/music/` 에만 둔다(공개 저장소에 원본을 올리면 재배포가 된다). 공개 빌드·CI 는 아래 공개 곡을 튼다.
  - 게임에 넣는 조건(2026-12-01 시행): 음원을 꺼낼 수 있는 형태로 넣으려면 이용약관에 추출·게임 밖 사용 금지를 적고 지키게 해야 한다. 설정 화면 맨 아래 "음악"에 곡 출처와 그 문구(`MUSIC_TERMS`)가 있다. 스토어 출시 때는 스토어 설명·이용약관에도 같은 문구를 넣는다. 음악·리듬 게임이 아니므로 크레딧은 의무가 아니지만 표시한다.
- 공개 배경음: `assets/music/{title,shop,peak,talk}.mp3` — Kevin MacLeod(incompetech.com), **CC BY 4.0**. 받은 곡이 없는 빌드에서만 튼다. 출처 표시는 같은 자리(`musicCredit`). 곡 파일이 하나도 없으면 코드로 합성한 배경음을 튼다.

### 5. npm 의존성

- 앱에 실리는 것(`dependencies`)과 빌드·시험에만 쓰는 것(`devDependencies`)을 `docs/assets/THIRD-PARTY.md` 에 나눠 적는다. 의존성을 바꾸면 `npm run licenses`.
- 새 의존성은 버전을 정확히 고정한다(`--save-exact`). 레지스트리에 올라온 지 2주가 안 된 버전은 쓰지 않는다.
- Android 빌드가 Gradle 로 받는 AndroidX 라이브러리(Apache-2.0)는 npm 밖이라 목록에 없다.

## 검사 (`npm run check:assets`)

1. **(a) 커밋 검사** — git 이 추적하는 파일 중 받은 그림과 **같은 내용(sha256)** 이 있으면 실패. 받은 그림과 **같은 이름**인데 출처 목록에 없으면 실패(기본 배경 `assets/bg/*` 는 받은 배경과 이름이 같지만 출처 목록에 있어 통과). `assets-private/` 아래 파일, `*.keystore`, `*.jks`, `keystore.properties`, `*.apk`, `*.aab`, `google-services.json` 이 추적되면 실패.
2. **(b) 빌드 검사** — 있는 빌드 폴더(`dist`, `dist-release`, `dist-android`, `dist-public` …)의 그림·글꼴·소리가 출처 목록이나 받은 그림 목록에 없으면 실패. `assets/` 의 파일이 출처 목록에 없어도 실패.
3. **(c) 공개 빌드 검사** — `dist-public*` 에 받은 그림이 하나라도 있으면 실패, 없으면 통과라고 적는다.
4. `assets-private/` 가 있는 기기에서는 폴더, `art.json`, `assets/private-art.json` 이 서로 맞는지도 본다.

CI 에는 `assets-private/` 가 없으므로 (a)(b)(c) 는 해시 목록으로만 검사한다.
