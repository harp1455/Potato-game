# 릴리스 가이드 — 빌드, 서명, 스토어 전 점검, 버전

스토어 업로드, 태그, 배포는 **사용자가 직접** 한다. 이 문서는 그 전까지 만드는 방법과 확인할 것을 적는다.
정책 배경: `docs/architecture/adr-0002-android-packaging.md`, 에셋 공개 범위: `docs/assets/ASSET-POLICY.md`.

## 빌드 종류

| 명령 | 결과 | 점검 창구 | 받은 그림 | 쓰는 곳 |
|---|---|---|---|---|
| `npm run build` | `dist/` | 있음 | 있음 | 시험·재생(`tools/qa/replay.mjs`), 개발 확인 |
| `npm run build:single` | `dist-single/index.html` | 있음 | 있음 | Playwright(`test:e2e`) |
| `npm run build:release` | `dist-release/` | **없음** | 있음 | 플레이 링크(배포용 웹). 끝에 `check-release` 가 번들을 검사한다 |
| `npm run build:public` | `dist-public/` | 있음 | **없음** | 공개 저장소에 남기는 스크린샷 증거 |
| `npm run android:debug` | 디버그 APK | 있음 | 있음 | 기기 시험 (`com.goldenbun.game.debug`, 이름 "골든번 디버그") |
| `npm run android:release` | 서명된 APK + AAB | **없음** | 있음 | 스토어 (`com.goldenbun.game`) |

"점검 창구"는 `window.game`, `window.__gb`, `window.__gbAudio`, 주소 옵션 `?debug ?manual ?seed ?scene ?tune ?render ?figcache`, 시험이 넣는 `GAME_CLOCK`·`GAME_AUDIO` 다.
배포 빌드(`vite build --mode release`)에서는 `__GB_RELEASE__` 가 true 라서 이 코드가 죽은 코드로 빠지고, `vite.config.ts` 의 `dropAddressOptions` 가 `src/` 의 `params.get('x')`·`params.has('x')` 를 `null`·`false` 로 바꾼다.
`tools/release/check-release.mjs` 가 번들에서 흔적을 찾으면 실패한다 (`npm run check:release`, CI).

공개 그림만으로 Android 앱을 만들려면 `GB_PUBLIC=1 npm run android:debug`.

## Android 빌드

필요한 것: JDK 21, Android SDK(`platforms;android-36`, `build-tools` 35 이상), Gradle 8.14.3(래퍼가 받거나 설치된 것), npm 의존성.

```sh
export ANDROID_HOME=/path/to/android-sdk
export GB_GRADLE=/opt/gradle/bin/gradle      # 없으면 android/gradlew (Gradle 을 내려받는다)
export GRADLE_USER_HOME=/path/to/gradle-home # 받은 의존성 캐시를 다시 쓰려면
export GB_OUT_DIR=/path/outside/repo         # 결과물을 둘 곳 (기본: android/app/build/outputs/golden-bun, git 무시)
npm run android:debug
npm run android:release                      # 서명 설정 필요 (아래)
npm run android:release -- --max-workers=1   # 뒤 인자는 Gradle 로 간다
```

스크립트(`tools/release/android.mjs`)가 하는 일: 타입 검사 → 웹 빌드를 `dist-android/` 에 → (배포면) `check-release` → 버전 검사 → `npx cap sync android` → Gradle (`assembleDebug` 또는 `bundleRelease assembleRelease`) → 결과물을 `golden-bun-<버전>-<종류>.apk/.aab` 로 복사 → `apksigner verify`, `aapt2 dump badging`, `jarsigner -verify`.

처음 빌드는 Google Maven·Maven Central 에서 의존성을 받는다. Maven Central 이 429(Too Many Requests)를 내면 다시 돌린다(받은 것은 캐시에 남는다).

`android/` 는 커밋한다. `android/app/src/main/assets/`(cap sync 결과, 받은 그림 포함), `build/`, `local.properties`, `capacitor-cordova-android-plugins/`, 키 파일은 git 이 무시한다. 새로 받은 저장소에서는 `npx cap sync android` 를 먼저 돌려야 Gradle 이 돈다(스크립트가 한다).

앱 설정: `capacitor.config.ts` (앱 id `com.goldenbun.game`, 이름 골든번, 웹뷰 원격 디버깅은 디버그에서만, `SystemBars` 로 화면 끝까지·막대 숨김), `android/app/src/main/AndroidManifest.xml` (세로 고정), `android/app/build.gradle` (버전, 서명, 디버그 접미사).
뒤로 가기·백그라운드 저장: `src/platform/native.ts` — 시작 화면 첫 화면에서는 앱을 뒤로 보내고(그 전에 저장), 그 밖에서는 Escape 와 같다(일시정지, 이전 화면). 백그라운드로 가면 저장을 쓰고, 영업 중이면 일시정지한다.

## 서명 키

**키 파일과 비밀번호는 저장소에 절대 넣지 않는다.** `.gitignore` 가 `*.keystore`, `*.jks`, `keystore.properties` 를 막고, `check:assets` 가 추적된 키를 찾으면 실패한다.

만들기 (한 번):

```sh
keytool -genkeypair -v -keystore ~/keys/goldenbun-upload.keystore -alias goldenbun \
  -keyalg RSA -keysize 4096 -validity 10000
```

알려 주는 방법 (둘 중 하나):

1. 환경 변수 `GB_KEYSTORE`(경로), `GB_KEYSTORE_PASSWORD`, `GB_KEY_ALIAS`, `GB_KEY_PASSWORD`
2. 설정 파일 — `GB_KEYSTORE_PROPS=/경로/keystore.properties`, 또는 `android/keystore.properties`(git 무시):
   ```properties
   storeFile=/home/me/keys/goldenbun-upload.keystore
   storePassword=...
   keyAlias=goldenbun
   keyPassword=...
   ```

설정이 없으면 `bundleRelease`·`assembleRelease` 는 "배포 서명 설정이 없습니다" 로 멈춘다(서명 안 된 결과물이 조용히 나오지 않는다).

보관:

- Play 스토어는 **Play 앱 서명**을 쓴다. 우리가 쥐는 것은 업로드 키라 잃어버리면 Play Console 에서 교체를 요청할 수 있다.
- 스토어 밖으로 APK 를 직접 나눠 줄 때는 그 키가 유일한 키다. 잃으면 같은 앱으로 업데이트를 낼 수 없다. 저장소 밖 두 군데 이상(암호 관리자 + 오프라인 백업)에 둔다.
- 이 컨테이너에서 시험으로 만든 키(작업 임시 폴더의 `p5/keys/`)는 **시험용**이다. 스토어에 쓰지 않는다. 임시 폴더는 지워질 수 있다.
- CI 에서 서명하려면 키를 base64 로 바꿔 GitHub Actions 시크릿에 두고 빌드 때 풀어 쓴다. 지금 CI 는 서명 빌드를 하지 않는다.

## 버전 올리기

버전은 `package.json` 의 `version` 한 곳에서 정한다.

```sh
npm run version:sync -- 0.6.0   # package.json, package-lock.json 을 바꾼다. 작아지거나 같으면 거절
npm run version:sync            # 지금 값과 Android versionCode 를 보여 주고 연결을 검사
```

- Android `versionName` = `version` (디버그는 `-debug` 가 붙는다), `versionCode` = 주×10000 + 부×100 + 수 (0.5.0 → 500). `android/app/build.gradle` 이 빌드할 때 `package.json` 을 읽는다.
- 웹 번들에는 `__GB_VERSION__` 으로 들어간다.
- 부·수 자리는 99 까지, 꼬리(-rc.1, -beta)는 받지 않는다: 꼬리를 버리면 0.5.0-rc.1 과 0.5.0 이 같은 versionCode 가 된다. 시험판은 수 자리를 올린다. `version.mjs` 와 `build.gradle` 둘 다 어기면 멈춘다. 스토어는 versionCode 가 커진 것만 받는다.

## 스토어에 올리기 전 체크리스트

사용자가 직접 확인하고 올린다. 이 목록의 항목은 스크립트가 통과시켜 주지 않는다.

- [ ] `src/save/memories.ts` 의 `MEM_REVIEW_DEFAULT` 를 `false` 로 바꿨다 (출시 전 검수 모드: 추억에서 안 본 장면까지 열린다). `npm run android:release` 는 true 면 멈춘다
- [ ] `assets-private/` 에 받은 그림·글꼴·배경음(`music/`)이 다 있다 (`npm run check:assets` 실패 0). 새 환경이면 플레이 링크 아티팩트의 `assets/` 에서 되찾는다 (`docs/release/HANDOFF.md`)
- [ ] 스토어 설명과 이용약관에 OpenTracks 배경음 조건 문구가 있다: "이 게임의 음악 파일을 추출하거나 게임 밖에서 사용·재배포하는 것을 금지합니다." (게임 안에는 설정 화면 맨 아래에 있다)
- [ ] `npm run build`, `npm run typecheck`, `npm run test:unit`, `npm run test:e2e`, `npm run check:content`, `npm run check:assets`, `npm run build:release` 가 통과
- [ ] 재생 두 번이 같다 (`node tools/qa/replay.mjs <주소> out.tsv 40000` 두 번 → `cmp`)
- [ ] `npm run version:sync -- <새 버전>` 으로 버전을 올렸다 (직전 업로드보다 versionCode 가 크다)
- [ ] 진짜 업로드 키로 `npm run android:release`. `apksigner verify --print-certs` 의 인증서가 업로드 키다 (디버그·시험 키 아님)
- [ ] `aapt2 dump badging`: package `com.goldenbun.game`, targetSdk 가 Play 의 현재 요구 이상, 이름 "골든번"
- [ ] **실기기**에서 배포 APK 설치 → 시작, 영업, 대화, 저장 후 종료·재실행, 백그라운드 전환 후 복귀, 뒤로 가기, 노치 기기 Safe Area
- [ ] 앱 아이콘·스플래시를 확인했다. 지금은 코드로 그린 버니(`tools/release/make-icons.mjs` 가 `android/app/src/main/res/` 에 쓴다, Capacitor 기본 로고 아님). 다른 그림으로 바꾸려면 사용자가 정한다: 받은 그림으로 만들면 저장소에 커밋할 수 없으니 빌드 때 `assets-private/` 에서 만들어 넣는 단계가 따로 필요하다
- [ ] Android Studio 나 `gradlew bundleRelease` 로 배포 빌드를 직접 만들지 않았다. 늘 `npm run android:release` (배포 웹 빌드 + 원격 디버깅 끔). `android/app/build.gradle` 이 배포 빌드에서 `capacitor.config.json` 의 `webContentsDebuggingEnabled=false` 와 웹 자산에 `__gb` 가 없는지 확인하고 아니면 멈춘다
- [ ] 커밋 직전에 `git add` 한 뒤 `npm run check:assets` 를 한 번 더 돌렸다 (추적 전 파일도 보지만, 무시 규칙에 걸린 파일은 보지 않는다)
- [ ] 받은 그림의 사용 허락이 "앱에 넣어 배포"를 포함하는지 확인했다 (`docs/assets/ASSET-POLICY.md`)
- [ ] `docs/assets/THIRD-PARTY.md` 가 최신이다 (`npm run licenses`), 앱 안 또는 스토어 설명에 오픈소스 고지를 넣을지 정했다
- [ ] 결과물(APK, AAB)을 저장소·공개 CI 산출물·GitHub Releases 에 올리지 않았다 (받은 그림이 들어 있다)
- [ ] 스토어 등록 정보: 개인정보처리방침(저장은 기기 안 localStorage 뿐, 네트워크 전송 없음), 연령 등급 설문, 스크린샷(`build:public` 이 아닌 실제 앱 캡처는 저장소 밖에 보관)
