// 주사율 흉내: requestAnimationFrame 간격을 바꿔(16.7 ms = 60 Hz, 8.3 ms = 120 Hz) 시작 화면에서 5초 동안 게임 속도와 그리기 횟수를 잰다.
//   node tools/qa/perf/hz.mjs <주소> <간격 ms>      (간격 0 = 브라우저의 rAF 그대로)
// 헤드리스는 60 Hz 라서 120 Hz 는 타이머로 흉내 낸다: 실제 120 Hz 화면의 값은 아니다.
import { chromium } from '@playwright/test';
const [url, ms] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.PAGE_SHOT_BROWSER });
const p = await (await b.newContext({ viewport: { width: 540, height: 960 } })).newPage();
await p.addInitScript((ms) => { if (ms > 0) { window.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), ms); } }, +ms);
await p.goto(url + '?debug=1&seed=7');
await p.waitForFunction(() => window.__gb && window.__gb.boot.done);
const r = await p.evaluate(async () => {
  const g = window.__gb.G; let draws = 0; const cx = document.getElementById('game').getContext('2d'); const f = cx.fillRect.bind(cx); let frameMark = -1;
  const orig = window.__gb.scenes.title.draw; window.__gb.scenes.title.draw = function () { draws++; return orig.apply(this, arguments); };
  const t0 = g.state.t, w0 = performance.now(); await new Promise(r => setTimeout(r, 5000));
  return { gameSec: g.state.t - t0, wallSec: (performance.now() - w0) / 1000, draws };
});
console.log(ms, JSON.stringify({ ...r, ratio: +(r.gameSec / r.wallSec).toFixed(4), drawsPerSec: +(r.draws / r.wallSec).toFixed(1) }));
await b.close();
