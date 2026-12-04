// 배포 빌드에 점검용 창구가 남지 않았는지 번들을 직접 뒤진다.
//   node tools/release/check-release.mjs [폴더=dist-release]
// 찾는 것: window.game 을 거는 코드, window.__gb / __gbAudio, 주소 옵션(?debug ?manual ?seed ?scene ?tune ?render ?figcache)을 읽는 코드,
// 시험이 넣는 시계·오디오(GAME_CLOCK, GAME_AUDIO), 개발용 튜닝 패널. 하나라도 있으면 실패(종료 코드 1).
// 결과는 관찰만 적는다: 어느 파일에서 무엇이 몇 번 나왔는지.
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const dir = process.argv[2] || 'dist-release';
if (!existsSync(join(dir, 'index.html'))) {
  console.error(`check-release: ${dir}/index.html 이 없습니다. 먼저 npm run build:release`);
  process.exit(2);
}

/** 금지된 흔적. re 가 번들 글자에 걸리면 실패. */
export const FORBIDDEN = [
  { what: 'window.__gb (점검 창구)', re: /__gb\b|__gbAudio/ },
  { what: 'window.game 설치', re: /\.game\s*=|\[["'`]game["'`]\]\s*=/ },
  { what: 'GAME_CLOCK / GAME_AUDIO 주입', re: /GAME_CLOCK|GAME_AUDIO/ },
  { what: '주소 옵션 읽기 (?debug ?manual ?seed ?scene ?tune ?render ?figcache)', re: /\.(get|has)\(\s*["'`](debug|manual|seed|scene|tune|render|figcache)["'`]\s*\)/ },
  { what: 'location.search 읽기', re: /location\.search/ },
  { what: '개발용 튜닝 패널 (src/dev/tune.ts)', re: /data\/config\.json 을 고쳐|tune-panel|__tune/ },
];

function walk(d) {
  const out = [];
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (/\.(js|mjs|html)$/.test(n)) out.push(p);
  }
  return out;
}

const files = walk(dir);
let bad = 0, bytes = 0;
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  bytes += Buffer.byteLength(src);
  for (const rule of FORBIDDEN) {
    const m = src.match(new RegExp(rule.re.source, 'g'));
    if (m) {
      bad++;
      const i = src.search(rule.re);
      console.log(`FAIL ${relative(dir, f)}: ${rule.what} — ${m.length}번, 예: …${src.slice(Math.max(0, i - 40), i + 40).replace(/\s+/g, ' ')}…`);
    }
  }
}
console.log(`check-release: ${dir} 의 js/html ${files.length}개 (${(bytes / 1024).toFixed(0)} KB) 를 ${FORBIDDEN.length}가지 흔적으로 검사, 걸린 것 ${bad}건`);
process.exit(bad ? 1 : 0);
