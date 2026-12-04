// 버전은 package.json 의 version 한 곳에서 정한다.
//   node tools/release/sync-version.mjs           지금 버전과 Android versionCode/versionName 을 보여 주고, 맞물림을 검사한다
//   node tools/release/sync-version.mjs 0.6.0     package.json(과 package-lock.json)의 버전을 바꾼다
// Android 는 android/app/build.gradle 이 빌드할 때 package.json 을 직접 읽는다 (versionCode = 주*10000 + 부*100 + 수).
// 웹은 vite.config.ts 가 __GB_VERSION__ 으로 넣는다. 그래서 따로 적어 둘 곳이 없고, 이 스크립트는 그 연결이 끊기지 않았는지 본다.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

import { versionCode } from './version.mjs';

const pkgPath = 'package.json';
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
const next = process.argv[2];
if (next) {
  const code = versionCode(next), old = versionCode(pkg.version);
  if (code <= old) { console.error(`versionCode 가 줄거나 같다: ${pkg.version}(${old}) -> ${next}(${code}). 스토어는 더 큰 값만 받는다`); process.exit(1); }
  pkg.version = next;
  writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
  if (existsSync('package-lock.json')) {
    const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
    lock.version = next; if (lock.packages && lock.packages['']) lock.packages[''].version = next;
    writeFileSync('package-lock.json', JSON.stringify(lock, null, 2) + '\n');
  }
  console.log(`package.json: ${next}`);
}
const v = pkg.version, problems = [];
const gradle = existsSync('android/app/build.gradle') ? readFileSync('android/app/build.gradle', 'utf8') : '';
if (!gradle) problems.push('android/app/build.gradle 이 없다');
else {
  if (!/JsonSlurper\(\)\.parse\(rootProject\.file\('\.\.\/package\.json'\)\)/.test(gradle)) problems.push('build.gradle 이 package.json 을 읽지 않는다');
  if (!/versionCode gbVersionCode/.test(gradle) || !/versionName gbVersion\b/.test(gradle)) problems.push('build.gradle 의 versionCode/versionName 이 package.json 값이 아니다');
}
if (!/__GB_VERSION__:\s*JSON\.stringify\(version\)/.test(readFileSync('vite.config.ts', 'utf8'))) problems.push('vite.config.ts 가 __GB_VERSION__ 을 넣지 않는다');
console.log(`version ${v} -> Android versionName ${v}, versionCode ${versionCode(v)} (디버그: ${v}-debug)`);
for (const p of problems) console.log('FAIL ' + p);
process.exit(problems.length ? 1 : 0);
