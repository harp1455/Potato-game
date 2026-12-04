// 실시간 루프: requestAnimationFrame 간격을 장면별로 모은다 (시작 화면부터 45초, CPU 감속 없음과 4배).
//   node tools/qa/perf/live.mjs <주소>
// 조건(2단계 측정과 같게): 받은 일러스트가 든 빌드(npm run build)를 vite preview 로 띄우고, PAGE_SHOT_BROWSER 의 크로미움 헤드리스,
// 화면 412×915 CSS px · 기기 배율 2.625, 시드 7, 입력은 tools/qa/replay.mjs 와 같은 규칙. GPU 가 없는 곳에서는 래스터가 CPU 값이다.
import { chromium } from '@playwright/test';
const BASE = process.argv[2];
if (!BASE) { console.error('usage: node tools/qa/perf/live.mjs <url>'); process.exit(2); }
const b = await chromium.launch({ executablePath: process.env.PAGE_SHOT_BROWSER });
for (const rate of [1, 4]) {
  const c = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625 }); const p = await c.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  const cdp = await c.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  await p.addInitScript(() => {
    try { localStorage.clear(); } catch (e) {}
    const L = window.__live = { d: [], last: 0, long: [] };
    const f = (t) => { if (L.last) L.d.push([t - L.last, window.game && window.game.scene]); L.last = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) L.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ entryTypes: ['longtask'] }); } catch (e) {}
    const play = ['KeyB', 'KeyQ', 'KeyW', 'KeyR', 'KeyT', 'KeyQ', 'Digit1', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyW', 'KeyE', 'KeyW', 'KeyR', 'KeyY', 'KeyQ', 'Digit2', 'KeyX', 'KeyF', 'Space', 'Space', 'Space', 'KeyX', 'Digit3', 'Digit4', 'KeyH', 'KeyZ', 'KeyU', 'KeyS', 'KeyG'];
    let n = 0; setInterval(() => { const g = window.game; if (!g || !g.step) return; const sc = g.scene; n++; g.press(sc === 'event' ? (n % 2 ? 'Space' : 'Digit2') : sc === 'play' ? play[n % play.length] : sc === 'pick' || sc === 'after' ? 'Digit1' : sc === 'tutor' ? 'Escape' : 'Enter'); }, 100);
  });
  await p.goto(BASE + '?debug=1&seed=7');
  await p.waitForTimeout(45000);
  const r = await p.evaluate(() => {
    const L = window.__live, by = {};
    for (const [d, sc] of L.d) { const s = by[sc] || (by[sc] = []); s.push(d); }
    const out = {};
    for (const k in by) { const d = by[k].sort((a, b) => a - b), s = d.reduce((a, b) => a + b, 0); out[k] = { frames: d.length, fps: +(1000 * d.length / s).toFixed(1), p50: +d[d.length >> 1].toFixed(1), p95: +d[Math.floor(d.length * 0.95)].toFixed(1), p99: +d[Math.floor(d.length * 0.99)].toFixed(1), max: +d[d.length - 1].toFixed(1), over20: d.filter(x => x > 20).length, over34: d.filter(x => x > 34).length, over100: d.filter(x => x > 100).length }; }
    let gl = ''; try { const g = document.createElement('canvas').getContext('webgl'); const e = g.getExtension('WEBGL_debug_renderer_info'); gl = g.getParameter(e.UNMASKED_RENDERER_WEBGL); } catch (e) { gl = 'none'; }
    return { out, long: L.long.length, longMax: Math.max(0, ...L.long.map(x => x[1])), longTop: L.long.sort((a, b) => b[1] - a[1]).slice(0, 8), gl };
  });
  console.log('rate', rate, JSON.stringify(r), errs);
  await c.close();
}
await b.close();
