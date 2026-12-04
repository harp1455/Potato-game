// Android 런처 아이콘과 시작 화면(스플래시) PNG 를 코드로 그린다. Capacitor 템플릿 기본 그림(Capacitor 로고)을 대신한다.
//   PAGE_SHOT_BROWSER=/opt/pw-browsers/chromium node tools/release/make-icons.mjs
// 그림은 게임 안의 버니(src/render/figures.ts 의 drawBunny)와 같은 모양·색을 크림색 바탕(COLOR.paper) 위에 그린다.
// 받은 그림(assets-private/)은 쓰지 않는다: 이 PNG 들은 공개 저장소에 커밋된다 (assets/provenance.yaml 의 android res 항목).
// 쓰는 곳: android/app/src/main/res/mipmap-*/ic_launcher{,_round,_foreground}.png, drawable*/splash.png
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RES = 'android/app/src/main/res';
const PAPER = '#fff7e8';
const DENS = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const SPLASH = {
  'drawable': [480, 320],
  'drawable-port-mdpi': [320, 480], 'drawable-port-hdpi': [480, 800], 'drawable-port-xhdpi': [720, 1280], 'drawable-port-xxhdpi': [960, 1600], 'drawable-port-xxxhdpi': [1280, 1920],
  'drawable-land-mdpi': [480, 320], 'drawable-land-hdpi': [800, 480], 'drawable-land-xhdpi': [1280, 720], 'drawable-land-xxhdpi': [1600, 960], 'drawable-land-xxxhdpi': [1920, 1280],
};

// 페이지 안에서 도는 그리기 코드. 버니 좌표는 drawBunny 와 같다 (상자 [-44,-64]..[44,32], 가운데 (0,-16)).
function pageDraw({ jobs, paper }) {
  const FIG = { bun: '#f2a53f', bunD: '#dc8730', bunL: '#ffc873', bunE: '#c4732a', bunIn: '#ffe3a8', seed: '#fff1d2', ink: '#1d2a3c' };
  const out = {};
  for (const j of jobs) {
    const cv = document.createElement('canvas'); cv.width = j.w; cv.height = j.h;
    const g = cv.getContext('2d');
    const fs = (fill, edge, lw) => { if (fill) { g.fillStyle = fill; g.fill(); } if (edge) { g.strokeStyle = edge; g.lineWidth = lw || 2; g.lineJoin = 'round'; g.stroke(); } };
    const ell = (x, y, rx, ry, fill, edge, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); fs(fill, edge); };
    const rr = (x, y, w, h, r, fill, edge) => { g.beginPath(); g.roundRect(x, y, w, h, r); fs(fill, edge); };
    if (j.bg) {
      g.fillStyle = paper;
      if (j.round) { g.beginPath(); g.arc(j.w / 2, j.h / 2, j.w / 2, 0, Math.PI * 2); g.fill(); } else g.fillRect(0, 0, j.w, j.h);
    }
    g.save(); g.translate(j.cx, j.cy); g.scale(j.s, j.s); g.translate(0, 16);
    for (const q of [-1, 1]) { g.save(); g.translate(q * 14, -21); g.rotate(q * 0.15); ell(0, -16, 8.8, 23, '#fff7e8', '#dcc096'); ell(0, -14, 4.2, 15, '#ffb0c2'); g.restore(); }
    const dome = () => { g.beginPath(); g.moveTo(-40, 10); g.quadraticCurveTo(-40, 14.5, -35.5, 14.5); g.lineTo(35.5, 14.5); g.quadraticCurveTo(40, 14.5, 40, 10); g.bezierCurveTo(40, -17, 24, -27, 0, -27); g.bezierCurveTo(-24, -27, -40, -17, -40, 10); g.closePath(); };
    dome(); fs(FIG.bunD);
    g.save(); dome(); g.clip(); ell(-2, -8, 62, 19, FIG.bun); ell(-16, -19.5, 12, 3.4, FIG.bunL, null, -0.26); g.restore();
    for (const [sx, sy, r] of [[-25, -11, -0.5], [5, -20, 0.2], [26, -10, 0.5]]) ell(sx, sy, 3, 1.6, FIG.seed, null, r);
    dome(); fs(null, FIG.bunE);
    rr(-39.5, 15.5, 79, 12.5, [3, 3, 7, 7], FIG.bunL, FIG.bunE); rr(-37.5, 16.5, 75, 3, 1.5, FIG.bunIn);
    ell(-22, 5, 5.4, 3.3, '#ff9db1'); ell(22, 5, 5.4, 3.3, '#ff9db1');
    ell(-12, -2, 3.7, 4.9, FIG.ink); ell(12, -2, 3.7, 4.9, FIG.ink); ell(-10.8, -3.8, 1.4, 1.4, '#ffffff'); ell(13.2, -3.8, 1.4, 1.4, '#ffffff');
    g.beginPath(); g.moveTo(-5.4, 3.6); g.quadraticCurveTo(-2.7, 8, 0, 4.4); g.quadraticCurveTo(2.7, 8, 5.4, 3.6); g.strokeStyle = FIG.ink; g.lineWidth = 2.4; g.lineCap = g.lineJoin = 'round'; g.stroke();
    g.restore();
    out[j.file] = cv.toDataURL('image/png').split(',')[1];
  }
  return out;
}

// 버니 상자는 88x96 (가운데 기준 위아래 48). 아이콘 안쪽 여백을 두고 맞춘다.
const jobs = [];
for (const [d, k] of Object.entries(DENS)) {
  const L = Math.round(48 * k), F = Math.round(108 * k);
  // 옛 아이콘(사각, 둥근): 모서리까지 크림색, 버니는 폭의 70%
  jobs.push({ file: `mipmap-${d}/ic_launcher.png`, w: L, h: L, cx: L / 2, cy: L / 2, s: (L * 0.7) / 96, bg: true });
  jobs.push({ file: `mipmap-${d}/ic_launcher_round.png`, w: L, h: L, cx: L / 2, cy: L / 2, s: (L * 0.62) / 96, bg: true, round: true });
  // 적응형 아이콘 앞면: 108dp 중 가운데 66dp 가 안전 영역. 버니를 그 안(약 60dp)에 넣고 바탕은 투명(뒷면 색은 values/ic_launcher_background.xml)
  jobs.push({ file: `mipmap-${d}/ic_launcher_foreground.png`, w: F, h: F, cx: F / 2, cy: F / 2, s: (F * 60 / 108) / 96, bg: false });
}
for (const [dir, [w, h]] of Object.entries(SPLASH)) jobs.push({ file: `${dir}/splash.png`, w, h, cx: w / 2, cy: h / 2, s: Math.min(w, h) * 0.32 / 96, bg: true });

const b = await chromium.launch(process.env.PAGE_SHOT_BROWSER ? { executablePath: process.env.PAGE_SHOT_BROWSER } : {});
const page = await b.newPage();
const out = await page.evaluate(pageDraw, { jobs, paper: PAPER });
await b.close();
for (const [f, data] of Object.entries(out)) writeFileSync(join(RES, f), Buffer.from(data, 'base64'));
writeFileSync(join(RES, 'values/ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <!-- 적응형 아이콘 뒷면: 게임 화면 바탕과 같은 크림색 (src/render/tokens.ts COLOR.paper). tools/release/make-icons.mjs 가 쓴다 -->\n    <color name="ic_launcher_background">${PAPER.toUpperCase()}</color>\n</resources>\n`);
console.log(`make-icons: PNG ${Object.keys(out).length}개 (${RES})`);
