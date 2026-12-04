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

| 파일 | 글꼴 | 라이선스 | 비고 |
|---|---|---|---|
| `assets/fonts/Jua-Regular.woff2` | 배달의민족 주아 (Jua) | SIL OFL 1.1 (`assets/fonts/OFL.txt`) | 본문·버튼 |
| `assets/fonts/BlackHanSans-title.woff2` | 검은고딕 (Black Han Sans), 제목 글자만 남긴 부분 글꼴 | SIL OFL 1.1 (`assets/fonts/OFL-BlackHanSans.txt`) | 제목 |

- `src/core/env.ts` 의 글꼴 목록에 있는 Pretendard, SUIT, Noto Sans KR 등은 **기기에 있으면 쓰는 대체 글꼴**이라 번들에 들어가지 않는다.
- OFL 조건: 글꼴 파일만 따로 팔지 않는다, 라이선스 전문을 같이 둔다, 고친 글꼴(부분 글꼴)은 원래 예약 이름을 쓰지 않는다 — 부분 글꼴은 CSS 에서 `GB Title` 이라는 이름으로 부른다.
- 소리: 파일이 없다. 효과음과 배경음은 Web Audio 로 코드가 만든다(`src/audio/`).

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
