// 에셋 출처·공개 범위 검사 (docs/assets/ASSET-POLICY.md).
//   node tools/release/check-assets.mjs            검사 (a)(b)(c)
//   node tools/release/check-assets.mjs --record   assets-private/ 에서 받은 그림 목록(이름·크기·sha256)을 assets/private-art.json 에 다시 적는다
//
// assets/private-art.json 은 받은 그림의 "이름과 해시"만 담는다 (그림은 저장소에 없다). 저장소가 공개라도 해시로는 그림을 되살릴 수 없다.
// (a) git 이 추적하는 파일과 아직 추적하지 않지만 무시되지 않는 파일(git add 하면 올라갈 것) 중 받은 그림과 같은 해시가 있으면 실패.
//     서명 키(jks, keystore, p12, pfx), APK/AAB 가 거기 있으면 실패. 같은 이름은 출처 목록에 없을 때만 실패.
// (b) 빌드 폴더(dist, dist-release, dist-public, dist-android 중 있는 것)의 그림·글꼴·소리가 출처 목록(assets/provenance.yaml)이나
//     받은 그림 목록에 없으면 실패. 공개 빌드(dist-public*)에 받은 그림이 있으면 실패.
// (c) 공개 빌드에 받은 그림이 하나도 없으면 통과라고 적는다. 한 파일 빌드(dist-*-single)는 base64 로 넣은 파일을 모두 꺼내 해시로 대조한다.
// 출처 목록에 폴더째 적힌 곳(assets/bg/ 등)에 받은 그림 사본을 넣어도 출처로 치지 않는다 (provenanceTable).
// assets-private/ 가 있으면(개발자 기기) art.json 의 이름과 private-art.json 이 같은지도 본다. CI 에는 그 폴더가 없다.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';

const ROOT = process.cwd();
const MANIFEST = 'assets/private-art.json';
const PROVENANCE = 'assets/provenance.yaml';
import { MEDIA, SECRET, provenanceTable, scanInlined, shaOf } from './asset-scan.mjs';

const sha = (p) => shaOf(readFileSync(p));
function walk(d) {
  if (!existsSync(d)) return [];
  const out = [];
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) out.push(...walk(p)); else out.push(p);
  }
  return out;
}

/** provenance.yaml 의 "- path:" 항목들. 이 파일은 평평한 목록이라 줄 단위로 읽는다. */
export function readProvenance(text) {
  const out = [];
  let cur = null;
  for (const line of text.split('\n')) {
    const m = line.match(/^- path:\s*(\S+)/);
    if (m) { cur = { path: m[1] }; out.push(cur); continue; }
    const f = line.match(/^\s+(origin|scope|ships|licence|placeholder):\s*(.+?)\s*$/);
    if (cur && f) cur[f[1]] = f[2];
  }
  return out;
}

const fails = [], notes = [];
const fail = (s) => fails.push(s), note = (s) => notes.push(s);

// ---- 받은 그림 목록 ---------------------------------------------------------------------------
if (process.argv.includes('--record')) {
  if (!existsSync('assets-private')) { console.error('assets-private/ 가 없습니다'); process.exit(2); }
  const files = walk('assets-private').filter(p => MEDIA.test(p)).sort()
    .map(p => ({ path: relative('assets-private', p).replace(/\\/g, '/'), bytes: statSync(p).size, sha256: sha(p) }));
  const doc = { note: '받은 그림(assets-private/)의 이름과 해시만. 그림 파일은 저장소에 없다. 다시 적기: node tools/release/check-assets.mjs --record', count: files.length, files };
  writeFileSync(MANIFEST, JSON.stringify(doc, null, 1) + '\n');
  console.log(`${MANIFEST}: ${files.length}개 기록`);
  process.exit(0);
}
if (!existsSync(MANIFEST)) { console.error(`${MANIFEST} 가 없습니다 (assets-private/ 가 있는 기기에서 --record)`); process.exit(2); }
const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
const privHash = new Map(manifest.files.map(f => [f.sha256, f.path]));
const privName = new Set(manifest.files.map(f => basename(f.path)));

// assets-private/ 가 있으면 목록과 대조
if (existsSync('assets-private')) {
  const here = walk('assets-private').filter(p => MEDIA.test(p)).map(p => relative('assets-private', p).replace(/\\/g, '/'));
  const listed = new Set(manifest.files.map(f => f.path));
  const missing = here.filter(p => !listed.has(p)), gone = [...listed].filter(p => !here.includes(p));
  if (missing.length) fail(`assets-private/ 에 있는데 ${MANIFEST} 에 없는 그림 ${missing.length}개 (예: ${missing.slice(0, 3).join(', ')}). --record 로 다시 적고 provenance 를 확인`);
  if (gone.length) note(`${MANIFEST} 에 있는데 assets-private/ 에 없는 그림 ${gone.length}개 (예: ${gone.slice(0, 3).join(', ')})`);
  for (const f of manifest.files) if (existsSync(join('assets-private', f.path)) && sha(join('assets-private', f.path)) !== f.sha256) fail(`assets-private/${f.path}: 해시가 목록과 다르다 (--record)`);
  const artJson = join('assets-private', 'art.json');
  if (existsSync(artJson)) {
    const art = JSON.parse(readFileSync(artJson, 'utf8'));
    const refs = [];
    const collect = (v) => { if (typeof v === 'string' && MEDIA.test(v)) refs.push(v); else if (v && typeof v === 'object') for (const k in v) collect(v[k]); };
    collect(art);
    const unlisted = refs.filter(r => !listed.has(r));
    if (unlisted.length) fail(`art.json 이 가리키는데 목록에 없는 그림 ${unlisted.length}개 (예: ${unlisted.slice(0, 3).join(', ')})`);
    note(`art.json 이 가리키는 그림 ${refs.length}개, 목록 ${listed.size}개, 폴더 ${here.length}개`);
  }
} else note('assets-private/ 가 없다 (CI 등): 목록의 해시로만 검사');

// ---- 출처 목록 -------------------------------------------------------------------------------
const prov = readProvenance(readFileSync(PROVENANCE, 'utf8'));
const provEntries = []; // [해시, 출처 항목 경로]
for (const e of prov) {
  const p = e.path.replace(/\/$/, '');
  if (!existsSync(p)) { if (!e.path.startsWith('assets-private')) fail(`출처 목록의 ${e.path} 가 없다`); continue; }
  const files = statSync(p).isDirectory() ? walk(p) : [p];
  for (const f of files) if (MEDIA.test(f)) provEntries.push([sha(f), e.path]);
}
// 받은 그림과 같은 내용은 출처 목록의 공개 항목 밑에 있어도 출처로 치지 않는다
const provHash = provenanceTable(provEntries, privHash);
// assets/ 아래 그림·글꼴·소리는 전부 출처 목록에 있어야 한다
for (const f of walk('assets')) if (MEDIA.test(f) && !provHash.has(sha(f))) fail(`출처 목록(${PROVENANCE})에 없는 에셋: ${f}`);
const privEntry = prov.find(e => e.path.replace(/\/$/, '') === 'assets-private');
if (!privEntry) fail(`${PROVENANCE} 에 assets-private/ 항목(받은 그림, scope: private)이 없다`);
else if (privEntry.scope !== 'private') fail(`${PROVENANCE} 의 assets-private/ 항목은 scope: private 여야 한다`);

// ---- (a) git 이 추적하는 파일 + 추적 전이지만 무시되지 않는 파일 ------------------------------
const git = (args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 << 20 }).split('\0').filter(Boolean);
const trackedOnly = git(['ls-files', '-z']);
const untracked = git(['ls-files', '-z', '--others', '--exclude-standard']);
const tracked = [...trackedOnly, ...untracked];
let checkedMedia = 0, sameName = 0;
for (const p of tracked) {
  if (p.startsWith('assets-private/')) { fail(`(a) 추적됨: ${p} (assets-private/ 는 커밋하지 않는다)`); continue; }
  if (SECRET.test(p)) { fail(`(a) 추적됨: ${p} (서명 키·설정·APK/AAB 는 커밋하지 않는다)`); continue; }
  if (!MEDIA.test(p) || !existsSync(p)) continue;
  checkedMedia++;
  const h = sha(p);
  if (privHash.has(h)) { fail(`(a) 받은 그림(${privHash.get(h)})과 같은 내용: ${p}`); continue; }
  // 같은 이름: 출처 목록에 있는 공개 파일(받은 배경과 이름이 같은 기본 배경 assets/bg/*)은 의도된 것이라 적어만 둔다
  if (privName.has(basename(p))) { if (provHash.has(h)) sameName++; else fail(`(a) 받은 그림과 같은 이름이고 출처 목록에 없다: ${p}`); }
}
note(`(a) 추적 파일 ${trackedOnly.length}개 + 추적 전 파일 ${untracked.length}개 중 그림·글꼴·소리 ${checkedMedia}개를 받은 그림 ${privHash.size}개의 이름·해시와 대조 (이름만 같은 공개 파일 ${sameName}개: 출처 목록에 있어 통과)`);

// ---- (b)(c) 빌드 폴더 -------------------------------------------------------------------------
const builds = ['dist', 'dist-release', 'dist-android', 'dist-single', 'dist-public', 'dist-public-single'].filter(d => existsSync(join(d, 'index.html')));
for (const d of builds) {
  const pub = d.startsWith('dist-public');
  let media = 0, priv = 0;
  for (const f of walk(d)) {
    if (!MEDIA.test(f)) continue;
    media++;
    const h = sha(f);
    if (privHash.has(h)) { priv++; if (pub) fail(`(c) 공개 빌드 ${d} 에 받은 그림: ${relative(d, f)} (= ${privHash.get(h)})`); continue; }
    if (!provHash.has(h)) fail(`(b) ${d}: 출처 목록에 없는 파일이 빌드에 들어갔다: ${relative(d, f)}`);
  }
  // 한 파일 빌드(dist-single)는 그림을 base64 로 넣는다: 넣은 것을 모두 꺼내 해시로 대조한다 (이름은 보지 않는다)
  if (d.endsWith('single')) {
    const r = scanInlined(readFileSync(join(d, 'index.html'), 'utf8'), privHash, provHash);
    media += r.total; priv += r.priv.length;
    if (pub) for (const e of r.priv) fail(`(c) 공개 한 파일 빌드 ${d}/index.html 에 base64 로 넣은 받은 그림: ${e.path} (${e.mime}, ${e.bytes} B)`);
    for (const e of r.unknown) fail(`(b) ${d}/index.html: 출처 목록에 없는 파일이 base64 로 들어갔다 (${e.mime}, ${e.bytes} B, sha256 ${e.sha256.slice(0, 12)})`);
  }
  note(`${d}: 그림·글꼴·소리 ${media}개, 그중 받은 그림 ${priv}개${pub ? (priv ? '' : ' → (c) 공개 빌드에 받은 그림 없음') : ''}`);
}
if (!builds.length) note('빌드 폴더가 없다: (b)(c) 를 건너뜀');

for (const n of notes) console.log('  ' + n);
for (const f of fails) console.log('FAIL ' + f);
console.log(`check-assets: 실패 ${fails.length}건`);
process.exit(fails.length ? 1 : 0);
