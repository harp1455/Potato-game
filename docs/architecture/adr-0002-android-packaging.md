# ADR-0002: 안드로이드 패키징 — Capacitor 로 옮긴다

## Status

Proposed. 이 컨테이너에서 Capacitor 프로젝트를 만들어 디버그 APK, 릴리스 APK, 릴리스 AAB 까지 빌드했다. **기기나 에뮬레이터에서 설치해 실행해 보지는 못했다**(`/dev/kvm` 과 에뮬레이터가 없다). 실기기에서 한 번 켜 본 뒤 Accepted 로 바꾼다.

### 5단계 구현 (2026-12-04)

- 저장소에 `capacitor.config.ts` 와 `android/` 를 넣었다. Capacitor 9.0.0 은 2026-11-30 에 나와 2주가 안 됐으므로 **8.6.2**(core, cli, android: 2026-11-12)와 `@capacitor/app` 8.1.2 로 고정했다. 상태 표시줄은 별도 플러그인 대신 Capacitor 8 내장 `SystemBars`(화면 끝까지, 막대 숨김)로 한다.
- 앱 id `com.goldenbun.game`(디버그는 `.debug`), 세로 고정, 버전은 `package.json` 에서(`versionCode` 500 = 0.5.0).
- 배포 웹 빌드 `vite build --mode release`(`__GB_RELEASE__`)가 점검 창구를 빼고 `tools/release/check-release.mjs` 가 검사한다. 위 2절의 `--mode store` 는 `release` 라는 이름이 됐다.
- 뒤로 가기·백그라운드 저장: `src/platform/native.ts`.
- 이 컨테이너에서 `npm run android:debug`, `npm run android:release`(시험 키)로 디버그 APK, 배포 APK·AAB 를 만들고 `apksigner verify`·`jarsigner -verify` 를 통과했다. 실기기 실행은 여전히 못 했다 → 상태는 Proposed 유지.
- 방법과 체크리스트: `docs/release/RELEASE.md`. 에셋 공개 범위: `docs/assets/ASSET-POLICY.md`.

## Date

2026-12-04

## Summary

지금의 APK 는 aapt2 + javac + d8 를 손으로 이은 스크립트로 만든다. 가볍고 빠르지만 AAB 를 못 만들고, 대상 API 가 34 에 묶여 있고, 프로토타입 폴더를 그대로 복사하며, 서명 키와 비밀번호가 임시 폴더와 스크립트 안에 있다. Capacitor 9 는 이 컨테이너에서 실제로 빌드됐다(Maven Central 의 429 응답 때문에 여러 번 다시 돌려야 했다). 스토어 배포에 필요한 것(AAB, 대상 API 36, 앱 수명 주기 연동)을 주므로 Capacitor 로 옮기고, 손으로 만든 스크립트는 실기기 확인이 끝날 때까지만 남긴다.

## Context

### 사용자의 요구

- "Capacitor 등 적합한 기술을 검토하여 Android APK/AAB 빌드 환경 구축."
- "개발용 디버그 기능과 실제 배포 빌드 분리."
- "앱 종료, 백그라운드 전환, 강제 종료에 대한 안정성 확보."
- "다양한 모바일 화면비, Safe Area, 고주사율 및 터치 환경 대응."
- "에셋의 라이선스, 출처, 메타데이터 및 공개 범위 관리."

### 지금 방식 (스크립트와 소스에서 확인)

스크립트: `/tmp/claude-0/-home-user-Potato-game/46ae8e9a-5c24-5331-bbc9-476b9d08367d/scratchpad/build_apk.sh`. SDK 는 같은 폴더의 `android/sdk`(platforms;android-34, build-tools;34.0.0). Gradle 을 쓰지 않는다.

- 하는 일: `prototypes/golden-bun` 의 파일과 받은 일러스트를 `assets/www` 로 복사 → `aapt2 link` → 미리 만들어 둔 `classes.dex` 를 zip 에 추가 → `zipalign` → `apksigner sign`.
- 결과물: `GoldenBun-0.1.0-beta.apk` 5.88 MB. 패키지 `com.goldenbun.beta`, minSdk 24, targetSdk 34.
- 껍데기: `MainActivity.java` 50줄. 전체 화면 WebView, 화면 꺼짐 방지, `onPause`/`onResume` 을 WebView 에 전달, `file:///android_asset/www/index.html` 을 연다.

문제:

1. **프로토타입을 복사한다.** 새 Vite 빌드(`dist/`)가 아니라 `prototypes/golden-bun` 을 넣는다. 정식 `src/` 의 수정이 APK 에 들어가지 않는다.
2. **`file://` 로 연다.** 폴더 빌드(`dist/`)는 ES 모듈을 파일로 나눠 불러서 `file://` 에서는 막힌다. 이 방식을 계속 쓰려면 한 파일 빌드(`dist-single/`, 일러스트 포함 8.1 MB 를 HTML 한 장에 넣은 것)를 넣어야 한다.
3. **AAB 를 못 만든다.** Play 스토어는 새 앱에 AAB 를 요구한다. `bundletool` 과 모듈 구조를 손으로 맞추는 일은 Gradle 을 다시 만드는 것과 같다.
4. **대상 API 34.** Play 는 최근 API 수준을 요구한다(2025년 8월부터 35 이상). 지금 SDK 로는 올릴 수 없다.
5. **서명 키가 임시 폴더에 있고 비밀번호가 스크립트에 평문으로 있다**(`--ks-pass pass:goldenbun-beta`). 임시 폴더가 지워지면 같은 키로 업데이트를 낼 수 없다.
6. **수명 주기와 뒤로 가기 처리가 없다.** 뒤로 가기 버튼은 앱을 바로 닫는다. 웹 쪽은 `visibilitychange`/`pagehide` 에서 `flushSave()` 를 부르지만(`src/main.ts:145-147`), 껍데기가 그 사건이 확실히 나도록 보장하는 것은 `web.onPause()` 뿐이다.
7. **Safe Area 처리가 없다.** 시스템 막대를 숨기는 옛 플래그(`setSystemUiVisibility`)에 기대고, 노치·펀치홀 영역은 다루지 않는다.
8. **버전·디버그/릴리스 구분이 없다.** `versionCode` 가 1 로 고정이고 빌드 종류가 하나다.

좋은 점도 있다: 의존성이 SDK 두 묶음뿐이고, 빌드가 몇 초고, 네트워크가 필요 없고, APK 가 작다.

### Capacitor 를 이 컨테이너에서 직접 시도한 결과

임시 폴더: `/tmp/claude-0/-home-user-Potato-game/46ae8e9a-5c24-5331-bbc9-476b9d08367d/scratchpad/cap-trial/`. 저장소에는 아무것도 넣지 않았다. 웹 자산은 받은 일러스트를 포함한 `vite build` 결과(99개 파일, 6.2 MB)를 썼다.

| 단계 | 결과 |
|---|---|
| npm 레지스트리 | 닿는다. `@capacitor/core` 9.0.0, `@capacitor/android` 9.0.0, `@capacitor/app` 9.0.2, `@capacitor/haptics` 9.0.0, `@capacitor/status-bar` 9.0.2 설치. `@capacitor/cli` 는 `latest` 가 8.6.3 으로 잡혔다(코어와 주 버전이 다르다. 이 조합으로 아래가 전부 돌았지만 정식 도입 때는 버전을 맞춰 고정한다) |
| `npx cap init`, `npx cap add android` | 성공. 플러그인 3개 인식 |
| 생성된 프로젝트의 요구 | compileSdk 36, targetSdk 36, minSdk 24, AGP 8.13.0, Gradle 8.14.3 |
| Gradle | `/opt/gradle` 에 8.14.3 이 이미 있다(래퍼가 요구하는 것과 같은 버전). 래퍼 배포판 주소도 200 으로 닿는다(224 MB). JDK 는 21 |
| 안드로이드 SDK | 기존 SDK(34)로는 부족하다. 라이선스 파일만 복사한 새 SDK 폴더를 주니 AGP 가 `platforms;android-36` 과 `build-tools;35.0.0` 을 `dl.google.com` 에서 스스로 받았다(315 MB) |
| Maven 저장소 | Google Maven 과 Gradle 플러그인 포털은 닿는다. **Maven Central 은 간헐적으로 429 를 낸다** |
| `gradle assembleDebug` | 여섯 번째 실행에서 `BUILD SUCCESSFUL`. `app-debug.apk` 10.0 MB, `apksigner verify` 통과(디버그 인증서), `assets/public/` 에 웹 파일 99개 |
| `gradle bundleRelease assembleRelease` (임시 키로 서명) | 첫 시도에 `BUILD SUCCESSFUL in 1m 3s`. `app-release.apk` 9.0 MB(`apksigner verify` 통과), `app-release.aab` 8.9 MB(`jarsigner -verify`: `jar verified.`) |
| 디스크 | Gradle 캐시 941 MB, SDK 315 MB, `node_modules` 77 MB, 프로젝트 빌드 폴더 144 MB. 여유 57 GB |
| 설치·실행 | **하지 못했다.** `/dev/kvm` 이 없어 에뮬레이터를 못 띄운다. 플러그인 동작, Safe Area, WebView 안에서의 실제 화면은 확인하지 못했다 |

막힌 곳의 오류 문구(첫 시도, 49초 만에 실패):

```
> Could not GET 'https://repo.maven.apache.org/maven2/io/netty/netty-codec/4.1.110.Final/netty-codec-4.1.110.Final.pom'. Received status code 429 from server: Too Many Requests
```

같은 주소를 `curl` 로 세 번 받으면 429, 429, 200 으로 나왔다. 받은 것은 Gradle 캐시에 남으므로 다시 돌릴 때마다 진행된다. `--max-workers=1` 로 동시 요청을 줄여 다시 돌렸다: 실행별로: 429 가 11건(실패), 1건(10분 48초 뒤 실패), 셸 제한 시간에 끊김(이때 `app-debug.apk` 는 이미 나와 있었다), `--offline` 으로 돌려 캐시에 없는 파일 때문에 실패, 429 가 7건(실패), 그리고 0건으로 성공(13초). 캐시가 찬 뒤의 릴리스 빌드는 한 번에 됐다. 캐시가 비어 있는 새 환경에서는 같은 일이 다시 생길 수 있다.

### 비교

| | 손으로 만든 스크립트 | Capacitor 9 |
|---|---|---|
| 결과물 | APK 만 | APK, AAB |
| 대상 API | 34 (SDK 를 더 받아야 올라감) | 36 |
| APK 크기 | 5.88 MB (프로토타입 자산) | 릴리스 9.0 MB, 디버그 10.0 MB (정식 빌드 자산 6.2 MB 포함) |
| 빌드 시간 | 몇 초 | 캐시가 찬 뒤 13초~1분. 처음에는 내려받기 약 1.3 GB |
| 필요한 것 | SDK 두 묶음, JDK | Gradle, AGP, SDK 36, Maven 저장소 접근, npm 패키지 6개 |
| 페이지 주소 | `file://` (모듈 빌드 불가) | `https://localhost` (폴더 빌드 그대로) |
| 수명 주기·뒤로 가기 | 직접 자바로 작성 | `@capacitor/app` (pause, resume, backButton) |
| 햅틱 | 없음 | `@capacitor/haptics` |
| 상태 표시줄·Safe Area | 옛 전체 화면 플래그 | `@capacitor/status-bar` + CSS `env(safe-area-inset-*)`. 대상 API 36 은 화면 끝까지 그리기가 강제된다 |
| 디버그/릴리스 | 구분 없음 | Gradle buildTypes |
| iOS | 없음 | 같은 웹 빌드로 추가 가능 (맥 필요, 시도하지 않음) |
| 저장소에 드는 것 | 스크립트 1개 + 자바 1개 | `android/` 약 160개 파일 6.8 MB (빌드 폴더 제외) |

## Decision

**Capacitor 로 옮긴다.** 손으로 만든 스크립트는 Capacitor 빌드가 실기기에서 확인될 때까지 베타 사이드로드용으로만 남기고, 그 뒤 없앤다.

이유:

1. 스토어 배포의 필수 조건(AAB, 최근 대상 API)을 지금 방식으로는 채울 수 없고, 채우려면 Gradle 이 하는 일을 손으로 다시 만들어야 한다.
2. 정식 Vite 빌드를 그대로 넣을 수 있다. `file://` 제약 때문에 한 파일 빌드를 따로 유지할 필요가 없다.
3. 사용자가 요구한 수명 주기 안정성, 햅틱, Safe Area 가 플러그인과 표준 설정으로 들어온다.
4. 이 컨테이너에서 끝까지 빌드되는 것을 확인했다. 막는 것은 Maven Central 의 간헐적 429 뿐이고 다시 돌리면 지나간다.

이 결정이 ADR-0001(Canvas 2D 유지)과 부딪히는 곳은 없다. 둘 다 WebView 안의 같은 웹 빌드를 쓴다.

## 권장 경로

### 1. 프로젝트 배치

- 저장소 루트에 `capacitor.config.ts`(`webDir: 'dist'`)와 `android/` 를 둔다. `android/` 는 커밋한다(Capacitor 의 권장 방식이고, 매니페스트와 아이콘이 여기서 관리된다).
- `package.json` 에 Capacitor 패키지를 **정확한 버전으로** 고정한다. CLI 와 코어의 주 버전을 맞춘다.
- 스크립트: `npm run build` → `npx cap sync android` → `android/` 에서 Gradle. `npm run android:debug`, `npm run android:release` 로 묶는다.
- `index.html:5` 의 viewport 에 `viewport-fit=cover` 가 없다. Safe Area 값을 읽으려면 넣어야 한다. 캔버스 맞춤(`src/core/screen.ts` 의 `fit()`)이 안전 영역 안쪽을 기준으로 잡도록 고치는 일이 따라온다.

### 2. 디버그와 릴리스 분리

웹 쪽:

- 지금은 릴리스 빌드에서도 주소에 `?debug=1` 을 붙이면 `window.__gb` 가 생기고(`src/main.ts:129`), `window.game` 창구와 `?manual=1`, `?scene=`, `?seed=` 는 항상 살아 있다(`src/main.ts:117`, `src/hook.ts`). 스토어용 빌드에서는 빌드 시점 상수(예: Vite 의 `--mode store` 와 `define`)로 이것들을 코드에서 빼야 한다. 테스트가 쓰는 빌드(`dist-single`)에는 남긴다.
- 튜닝 패널(`src/dev/tune.ts`)은 이미 개발 서버에서만 불린다.

안드로이드 쪽:

- `debug`: `applicationIdSuffix ".debug"`, 이름 뒤에 표시, WebView 원격 디버깅 켬. 릴리스 앱과 같은 기기에 나란히 설치된다.
- `release`: WebView 원격 디버깅 끔(`capacitor.config.ts` 의 `android.webContentsDebuggingEnabled: false`), 서명 설정 필수. 생성된 `app/build.gradle:21` 은 `minifyEnabled false` 인데, 네이티브 코드가 거의 없어 그대로 둬도 된다.
- `versionCode` 는 `package.json` 의 버전에서 계산하거나 CI 의 빌드 번호를 쓴다. 지금 `package.json` 은 `0.0.0` 이고 시작 화면은 `v0.1.0 beta` 라고 적혀 있다(`src/scenes/title.ts`). 한 곳에서 나오게 맞춘다.

### 3. 서명 키 관리

- 릴리스 키는 저장소에 넣지 않는다. 생성된 `android/.gitignore:57-58` 의 `*.jks`, `*.keystore` 줄은 주석 처리돼 있다. 주석을 푼다.
- `android/app/build.gradle` 의 `signingConfigs.release` 는 환경 변수나 git 이 무시하는 `android/keystore.properties` 에서 경로와 비밀번호를 읽는다. 값이 없으면 릴리스 빌드가 실패하게 둔다(서명 안 된 결과물이 조용히 나오지 않게).
- CI 에서는 키 파일을 base64 로 바꿔 GitHub Actions 시크릿에 두고 빌드 때 풀어 쓴다.
- Play 스토어에 올릴 때는 Play 앱 서명을 쓴다. 우리가 쥐는 것은 업로드 키이고, 잃어버려도 교체할 수 있다. 스토어 밖으로 APK 를 직접 나눠 줄 때는 그 키가 유일한 키이므로 저장소 밖 두 군데 이상에 보관한다.
- 지금 베타 키(`beta.keystore`, 비밀번호가 스크립트에 평문)는 릴리스에 쓰지 않는다.

**사용자가 정해야 할 것:** 패키지 이름(`com.goldenbun.beta` 를 이어 갈지, 새 이름으로 갈지)과 베타 사용자의 저장 데이터. 페이지 주소가 `file://` 에서 `https://localhost` 로 바뀌면 WebView 의 저장소가 달라져서, 같은 패키지·같은 키로 덮어 설치해도 베타의 저장은 보이지 않는다. 프로토타입에는 저장 내보내기가 없으므로 옮길 방법이 없다. 베타 저장을 포기하고 알릴지, 옛 저장소를 읽어 옮기는 네이티브 코드를 따로 쓸지 결정이 필요하다.

### 4. 받은 일러스트를 저장소 밖에 두는 방법

- 지금 구조를 유지한다: 일러스트는 `assets-private/`(git 무시, `.gitignore:183`)에 있고 `import.meta.glob` 이 있으면 넣고 없으면 뺀다. 그 폴더가 없어도 빌드와 실행이 된다.
- Capacitor 는 `npx cap sync` 때 `dist/` 를 `android/app/src/main/assets/public/` 으로 복사한다. 이 폴더는 생성된 `android/.gitignore:96` 이 이미 무시한다. 일러스트가 `android/` 를 통해 커밋될 길은 없다. `dist/` 도 무시된다(`.gitignore:47`).
- 빌드를 둘로 나눈다.
  - **공개 빌드**(CI, 풀 리퀘스트): `assets-private/` 없이. 코드로 그린 그림과 기본 배경으로 디버그 APK 를 만들고 CI 산출물로 올려도 된다.
  - **일러스트 포함 빌드**(베타·릴리스): 일러스트가 있는 개발자 기기에서, 또는 CI 가 시크릿으로 보호된 비공개 저장소에서 일러스트 묶음을 받아 풀고 빌드한다. 저장소가 공개라면 이 빌드의 APK·AAB 를 공개 CI 산출물이나 GitHub Releases 에 올리지 않는다. 결과물 안에 일러스트가 그대로 들어 있다.
- 안전장치 두 개를 CI 에 넣는다: `git ls-files assets-private` 의 결과가 비어 있어야 하고, 공개 빌드의 `dist/` 에 `assets-private` 에서 온 파일(스탠딩, 치비)이 없어야 한다.
- 앱을 받은 사람은 APK 를 풀어 일러스트를 꺼낼 수 있다. 일러스트의 사용 허락이 "앱에 넣어 배포"를 포함하는지는 에셋 출처 기록에서 따로 확인해야 한다. 이 문서의 범위 밖이다.

### 5. 수명 주기, 햅틱, Safe Area

- `@capacitor/app` 의 `pause` 에서 `flushSave()` 를 부르고, `backButton` 은 장면에 따라 일시정지·뒤로·종료 확인으로 잇는다. 웹 표준 사건(`visibilitychange`, `pagehide`)은 지금처럼 같이 둔다.
- 영업 도중 앱이 죽으면 그날의 진행은 지금도 저장되지 않는다(`src/save/save.ts` 의 `flushSave` 주석: 저장은 하루가 끝날 때). 이것은 패키징이 아니라 저장 쪽 결정이다.
- 햅틱은 `src/audio/sfx.ts` 옆에 얇은 창구를 두고, 브라우저에서는 아무 일도 하지 않게 한다. 설정에서 끌 수 있어야 한다.
- 대상 API 36 은 화면 끝까지 그리기가 강제되므로 Safe Area 처리는 선택이 아니다. WebView 에서 `env(safe-area-inset-*)` 값이 기기마다 제대로 나오는지는 실기기에서 확인해야 한다.

### 6. 순서

1. `capacitor.config.ts`, `android/`, npm 스크립트를 저장소에 넣고 공개 빌드로 디버그 APK 를 만든다.
2. 실기기에 설치해 시작 화면, 영업, 대화, 저장 후 재실행, 백그라운드 전환을 확인하고 스크린샷을 `production/qa/evidence/` 에 남긴다. 이때 ADR-0001 의 프레임 측정도 같이 한다.
3. 수명 주기·뒤로 가기·Safe Area 를 잇는다.
4. 릴리스 서명 설정과 스토어용 웹 빌드 모드를 넣는다.
5. CI 에 공개 디버그 APK 빌드를 추가한다. Gradle 캐시를 쓰고, Maven Central 의 429 에 대비해 다시 시도하게 한다.
6. 손으로 만든 스크립트를 없앤다.

## Alternatives Considered

### 손으로 만든 스크립트를 계속 쓴다

거절. AAB 와 대상 API 요구를 채울 수 없다. 사이드로드 전용 베타로만 쓴다면 충분하지만, 그 경우에도 프로토타입이 아니라 `dist-single/` 을 넣도록 고쳐야 한다.

### Capacitor 없이 Gradle 프로젝트만 직접 만든다 (WebView + `WebViewAssetLoader`)

가능하다. 의존성이 줄고 구조를 전부 우리가 쥔다. 하지만 수명 주기·햅틱·상태 표시줄 다리를 직접 써야 하고 iOS 로 가는 길이 없다. Capacitor 가 주는 네이티브 코드는 작고 릴리스 APK 가 9.0 MB 라 얻는 것이 적다.

### TWA (Trusted Web Activity), PWA 만

거절. 게임을 웹에 올려 두고 브라우저로 여는 방식이라 일러스트가 공개 주소에 놓이고 오프라인 보장이 약하다.

## Consequences

- 좋은 점: AAB, 최신 대상 API, 정식 빌드 그대로 탑재, 디버그/릴리스 분리, 플러그인으로 수명 주기·햅틱.
- 나쁜 점: 저장소에 `android/` 약 160개 파일이 생긴다. 빌드에 Gradle 과 약 1.3 GB 의 내려받기가 필요하다. Capacitor 주 버전이 오를 때마다 따라가야 한다. APK 가 5.9 MB 에서 9 MB 로 커진다.
- 위험: 실기기에서 아직 켜 보지 않았다. 새 환경에서는 Maven Central 의 429 로 첫 빌드가 여러 번 실패할 수 있다. 베타 저장이 이어지지 않는다(위의 결정 필요 항목).

## Engine Compatibility

- 웹 빌드: Vite 8.3.4, `base: './'`. Capacitor 는 `dist/` 를 `https://localhost` 로 내준다.
- 안드로이드: minSdk 24, compileSdk·targetSdk 36, AGP 8.13.0, Gradle 8.14.3, JDK 21. 이 조합으로 빌드됐다.
- 확인하지 않은 것: Capacitor CLI 9.x 와의 조합, iOS, 실제 WebView 에서의 실행.

## ADR Dependencies

- ADR-0001(렌더러): WebView 안에서 Canvas 2D 로 그린다는 전제를 공유한다.

## GDD Requirements Addressed

- 해당하는 GDD 와 TR 번호가 아직 없다. 근거는 2026-12-04 사용자 요청의 6번 항목(모바일 배포 및 QA)과 2번 항목(앱 종료·백그라운드 전환 안정성)이다.

## Validation Criteria

- 공개 빌드와 일러스트 포함 빌드가 각각 `npm run android:debug` 한 줄로 만들어진다.
- 실기기에서: 설치, 실행, 하루 영업 후 종료·재실행 때 저장이 남음, 백그라운드 전환 후 복귀, 뒤로 가기 동작, 노치 기기에서 UI 가 가려지지 않음. 각 항목의 스크린샷이 `production/qa/evidence/` 에 남는다.
- 릴리스 AAB 가 릴리스 키로 서명되고, 스토어용 웹 빌드에 `window.__gb` 와 `?debug` 경로가 없다.
- `git ls-files` 에 일러스트와 키 파일이 없다.

## Related

- `docs/architecture/adr-0001-renderer.md`
- 시도 기록: `/tmp/claude-0/-home-user-Potato-game/46ae8e9a-5c24-5331-bbc9-476b9d08367d/scratchpad/cap-trial/` 의 `assemble-debug*.log`, `release-1.log` (임시 폴더라 지워질 수 있다)
