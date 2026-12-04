// 시작할 때 받는 이미지 수와 바이트 (시작 화면이 뜨고 4초 동안), 그때 풀어 쥔 그림의 크기.
//   node tools/qa/perf/startup.mjs <주소>
// 조건(2단계 측정과 같게): 받은 일러스트가 든 빌드(npm run build)를 vite preview 로 띄우고, PAGE_SHOT_BROWSER 의 크로미움 헤드리스,
// 화면 412×915 CSS px · 기기 배율 2.625, 시드 7, 입력은 tools/qa/replay.mjs 와 같은 규칙. GPU 가 없는 곳에서는 래스터가 CPU 값이다.
import { chromium } from '@playwright/test';
const BASE = process.argv[2];
if (!BASE) { console.error('usage: node tools/qa/perf/startup.mjs <url>'); process.exit(2); }
const b = await chromium.launch({ executablePath: process.env.PAGE_SHOT_BROWSER });
const c = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625 }); const p = await c.newPage();
const got = [];
p.on('response', async r => { try { const u = r.url(); const body = await r.body(); got.push([u.slice(u.lastIndexOf('/') + 1), r.request().resourceType(), body.length]); } catch (e) { /* */ } });
await p.goto(BASE + '?seed=7&debug=1');
await p.waitForFunction(() => window.game && typeof window.game.step === 'function');
await p.waitForTimeout(4000);
const by = {};
for (const [, t, n] of got) { const k = by[t] || (by[t] = { n: 0, bytes: 0 }); k.n++; k.bytes += n; }
const imgs = await p.evaluate(() => { const m = window.__gb.imgs; let n = 0, done = 0, px = 0; for (const k in m) { n++; if (m[k].complete && m[k].naturalWidth) { done++; px += m[k].naturalWidth * m[k].naturalHeight; } } return { slots: n, decodedOk: done, decodedMB: +(px * 4 / 1048576).toFixed(1) }; });
console.log(JSON.stringify({ by, imgs }));
await b.close();
