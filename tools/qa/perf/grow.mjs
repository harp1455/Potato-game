// 그리지 않고 72,000스텝(게임 시간 20분): 12,000스텝마다 JS 힙과 window.game.events 길이, 상태에서 큰 항목.
//   node tools/qa/perf/grow.mjs <주소>
import { chromium } from '@playwright/test';
const BASE = process.argv[2];
if (!BASE) { console.error('usage: node tools/qa/perf/grow.mjs <url>'); process.exit(2); }
const b = await chromium.launch({ executablePath: process.env.PAGE_SHOT_BROWSER });
const c = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1 }); const p = await c.newPage();
await p.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
await p.goto(BASE + '?manual=1&debug=1&seed=7');
await p.waitForFunction(() => window.game && typeof window.game.step === 'function'); await p.waitForTimeout(1500);
const cdp = await c.newCDPSession(p); await cdp.send('HeapProfiler.enable');
for (let k = 0; k < 6; k++) {
  const r = await p.evaluate(() => {
    const play = ['KeyB', 'KeyQ', 'KeyW', 'KeyR', 'KeyT', 'KeyQ', 'Digit1', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyW', 'KeyE', 'KeyW', 'KeyR', 'KeyY', 'KeyQ', 'Digit2', 'KeyX', 'KeyF', 'Space', 'Space', 'Space', 'KeyX', 'Digit3', 'Digit4', 'KeyH', 'KeyZ', 'KeyU', 'KeyS', 'KeyG'];
    window.__n = window.__n || 0;
    for (let i = 0; i < 2000; i++) { const sc = window.game.scene; const n = ++window.__n; window.game.press(sc === 'event' ? (n % 2 ? 'Space' : 'Digit2') : sc === 'play' ? play[n % play.length] : sc === 'pick' || sc === 'after' ? 'Digit1' : sc === 'tutor' ? 'Escape' : 'Enter'); window.game.step(6, false); }
    const st = window.game.state, sizes = {};
    for (const key in st) { try { sizes[key] = JSON.stringify(st[key]).length; } catch (e) { sizes[key] = -1; } }
    const top = Object.entries(sizes).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const sv = {}; for (const key in st.save) sv[key] = JSON.stringify(st.save[key]).length;
    return { events: window.game.events.length, eventsBytes: JSON.stringify(window.game.events).length, top, save: Object.entries(sv).sort((a, b) => b[1] - a[1]).slice(0, 5), ls: Object.keys(localStorage).map(k => [k, localStorage[k].length]) };
  });
  await cdp.send('HeapProfiler.collectGarbage'); const h = await cdp.send('Runtime.getHeapUsage');
  console.log((k + 1) * 12000, (h.usedSize / 1048576).toFixed(2), JSON.stringify(r));
}
await b.close();
