// npm 의존성의 라이선스 목록을 docs/assets/THIRD-PARTY.md 로 만든다.
//   node tools/release/third-party.mjs           다시 만든다
//   node tools/release/third-party.mjs --check   지금 파일이 package-lock.json 과 맞는지만 본다 (CI)
// 앱에 들어가는 것(dependencies 와 그 의존성)과 빌드·시험에만 쓰는 것(devDependencies)을 나눈다. 라이선스는 node_modules 의 package.json 에서 읽는다.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = 'docs/assets/THIRD-PARTY.md';
const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
const pk = lock.packages;
const rows = [];
for (const key of Object.keys(pk).sort()) {
  if (!key.startsWith('node_modules/')) continue;
  const e = pk[key];
  const name = key.slice(key.lastIndexOf('node_modules/') + 13);
  let licence = e.license;
  const pj = join(key, 'package.json');
  if (!licence && existsSync(pj)) { const j = JSON.parse(readFileSync(pj, 'utf8')); licence = typeof j.license === 'string' ? j.license : j.license?.type; }
  rows.push({ name, version: e.version, licence: licence || '(적혀 있지 않음)', ships: !e.dev, optional: !!e.optional, nested: key.split('node_modules/').length > 2 });
}
const ship = rows.filter(r => r.ships), dev = rows.filter(r => !r.ships);
const count = (list) => Object.entries(list.reduce((m, r) => ((m[r.licence] = (m[r.licence] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).map(([l, n]) => `${l} ${n}`).join(', ');
const table = (list) => ['| 패키지 | 버전 | 라이선스 |', '|---|---|---|', ...list.map(r => `| \`${r.name}\`${r.optional ? ' (선택)' : ''} | ${r.version} | ${r.licence} |`)].join('\n');
const md = `# 제3자 소프트웨어 (npm 의존성)

> 이 파일은 \`node tools/release/third-party.mjs\` (\`npm run licenses\`) 가 \`package-lock.json\` 과 \`node_modules\` 에서 만든다. 손으로 고치지 않는다.
> 폰트·그림·소리의 출처는 \`assets/provenance.yaml\`, 정책은 \`docs/assets/ASSET-POLICY.md\`.

## 앱에 들어가는 것 (dependencies) — ${ship.length}개

웹 번들과 Android 앱에 실제로 실린다. 배포할 때 아래 라이선스 고지를 지킨다 (MIT: 저작권·허가 문구 포함).

${table(ship)}

라이선스별: ${count(ship) || '없음'}

Android 껍데기는 Capacitor(\`@capacitor/android\`, MIT)와 Gradle 이 받는 AndroidX 라이브러리(Apache-2.0)를 함께 싣는다. AndroidX 목록은 npm 밖이라 여기에 없다.

## 빌드·시험에만 쓰는 것 (devDependencies) — ${dev.length}개

앱에 실리지 않는다.

${table(dev)}

라이선스별: ${count(dev)}
`;
if (process.argv.includes('--check')) {
  const cur = existsSync(OUT) ? readFileSync(OUT, 'utf8') : '';
  if (cur !== md) { console.log(`FAIL ${OUT} 이 package-lock.json 과 다르다: npm run licenses`); process.exit(1); }
  console.log(`${OUT}: 최신 (앱 ${ship.length}, 개발 ${dev.length})`); process.exit(0);
}
writeFileSync(OUT, md);
console.log(`${OUT}: 앱 ${ship.length}개, 개발 ${dev.length}개`);
