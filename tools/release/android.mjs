// Android 앱 빌드 (Capacitor). docs/release/RELEASE.md
//   node tools/release/android.mjs debug     시험용 웹 빌드(창구 있음) -> 디버그 APK (디버그 인증서, id com.goldenbun.game.debug)
//   node tools/release/android.mjs release   배포 웹 빌드(--mode release, 창구 없음, check-release 통과) -> 서명된 APK 와 AAB
// 뒤에 붙인 인자는 Gradle 에 그대로 간다 (예: -- --offline --max-workers=1).
// 환경 변수:
//   ANDROID_HOME        Android SDK (platforms;android-36, build-tools 35 이상)
//   GB_GRADLE           Gradle 실행 파일 (기본: android/gradlew. 예: /opt/gradle/bin/gradle)
//   GRADLE_USER_HOME    Gradle 캐시 (받은 의존성을 다시 쓰려면)
//   GB_OUT_DIR          결과물을 복사할 폴더 (기본: android/app/build/outputs/golden-bun). 저장소 밖을 권한다
//   GB_KEYSTORE, GB_KEYSTORE_PASSWORD, GB_KEY_ALIAS, GB_KEY_PASSWORD 또는 GB_KEYSTORE_PROPS   배포 서명 (android/app/build.gradle)
// 받은 그림(assets-private/)이 있으면 들어간다. 공개 그림만으로 만들려면 GB_PUBLIC=1.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const kind = process.argv[2];
if (kind !== 'debug' && kind !== 'release') { console.error('사용법: node tools/release/android.mjs debug|release [-- gradle 인자]'); process.exit(2); }
const extra = process.argv.slice(3).filter(a => a !== '--');
const release = kind === 'release';
const version = JSON.parse(readFileSync('package.json', 'utf8')).version;
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';

function run(cmd, args, opts = {}) {
  console.log(`\n$ ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, { stdio: 'inherit', ...opts, env: { ...process.env, ...(opts.env || {}) } });
  if (r.status !== 0) { console.error(`실패 (종료 코드 ${r.status}): ${cmd} ${args.join(' ')}`); process.exit(r.status || 1); }
}

// 0. 스토어 배포본은 출시 전 검수 모드(추억에서 안 본 장면까지 열림)를 끈 채로만 만든다. 받은 배경음이 없으면 공개 곡으로 나가므로 알린다
if (release) {
  if (/export const MEM_REVIEW_DEFAULT = true/.test(readFileSync('src/save/memories.ts', 'utf8'))) { console.error('src/save/memories.ts 의 MEM_REVIEW_DEFAULT 가 true (출시 전 검수 모드). 출시하려면 false 로 바꾸고 커밋한 뒤 다시 실행'); process.exit(1); }
  if (!existsSync('assets-private/music')) console.warn('주의: assets-private/music/ 가 없다. 받은 배경음 대신 공개 곡(Kevin MacLeod)으로 빌드된다');
}

// 1. 웹 빌드 -> dist-android/
run(npx, ['tsc', '--noEmit']);
run(npx, ['vite', 'build', ...(release ? ['--mode', 'release'] : []), '--outDir', 'dist-android', '--emptyOutDir']);
if (release) run(process.execPath, ['tools/release/check-release.mjs', 'dist-android']);
run(process.execPath, ['tools/release/sync-version.mjs']);

// 2. cap sync: dist-android -> android/app/src/main/assets/public (git 무시), 플러그인 목록 갱신
run(npx, ['cap', 'sync', 'android'], { env: { GB_ANDROID_DEBUG: release ? '0' : '1' } });

// 3. Gradle
const gradle = process.env.GB_GRADLE || resolve('android', process.platform === 'win32' ? 'gradlew.bat' : 'gradlew');
const tasks = release ? ['bundleRelease', 'assembleRelease'] : ['assembleDebug'];
run(gradle, [...tasks, '--stacktrace', ...extra], { cwd: 'android' });

// 4. 결과물을 이름 붙여 복사하고 확인한다
const outDir = resolve(process.env.GB_OUT_DIR || 'android/app/build/outputs/golden-bun');
mkdirSync(outDir, { recursive: true });
const found = release
  ? [['android/app/build/outputs/apk/release/app-release.apk', `golden-bun-${version}-release.apk`], ['android/app/build/outputs/bundle/release/app-release.aab', `golden-bun-${version}-release.aab`]]
  : [['android/app/build/outputs/apk/debug/app-debug.apk', `golden-bun-${version}-debug.apk`]];
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
const bt = sdk && existsSync(join(sdk, 'build-tools')) ? readdirSync(join(sdk, 'build-tools')).sort().reverse().map(v => join(sdk, 'build-tools', v)).find(d => existsSync(join(d, 'apksigner'))) : null;
for (const [src, name] of found) {
  if (!existsSync(src)) { console.error(`결과물이 없다: ${src}`); process.exit(1); }
  const dst = join(outDir, name);
  copyFileSync(src, dst);
  console.log(`\n${dst}  ${(statSync(dst).size / 1048576).toFixed(2)} MB`);
  if (!bt) { console.log('  (ANDROID_HOME 의 build-tools 를 못 찾아 확인을 건너뜀)'); continue; }
  if (dst.endsWith('.apk')) {
    run(join(bt, 'apksigner'), ['verify', '--verbose', '--print-certs', dst]);
    const b = spawnSync(join(bt, 'aapt2'), ['dump', 'badging', dst], { encoding: 'utf8' });
    console.log(b.stdout.split('\n').filter(l => /^(package|sdkVersion|targetSdkVersion|minSdkVersion|application-label:|application:|launchable-activity|uses-permission)/.test(l)).join('\n'));
  } else {
    const j = spawnSync('jarsigner', ['-verify', dst], { encoding: 'utf8' });
    const verdict = (j.stdout || '').split('\n').find(l => /jar verified|unsigned|not signed/i.test(l)) || '(jarsigner 출력 없음)';
    console.log(`  jarsigner: ${verdict.trim()}`);
    if (j.status !== 0 || !/jar verified/.test(verdict)) { console.error('AAB 서명 확인 실패'); process.exit(1); }
  }
}
