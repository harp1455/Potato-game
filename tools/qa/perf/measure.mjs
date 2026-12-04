// 렌더링 계측: 장면별 drawFrame 시간(평균/p95, CPU 4배 감속 포함), 프레임당 그리기 호출 수, 20분 힙 · 화면 밖 캔버스 수.
//   node tools/qa/perf/measure.mjs <주소> <결과.json> [all|scenes|live|heap] [힙 스텝 수=72000]
//   예: node tools/qa/perf/measure.mjs http://127.0.0.1:4301/index.html out/scenes.json scenes
// 조건(2단계 측정과 같게): 받은 일러스트가 든 빌드(npm run build)를 vite preview 로 띄우고, PAGE_SHOT_BROWSER 의 크로미움 헤드리스,
// 화면 412×915 CSS px · 기기 배율 2.625, 시드 7, 입력은 tools/qa/replay.mjs 와 같은 규칙. GPU 가 없는 곳에서는 래스터가 CPU 값이다.
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
const BASE = process.argv[2];
if (!BASE) { console.error('usage: node tools/qa/perf/measure.mjs <url> <out.json> [all|scenes|live|heap] [steps]'); process.exit(2); }
const OUT = process.argv[3];
const MODE = process.argv[4] || 'all';
const b = await chromium.launch({ executablePath: process.env.PAGE_SHOT_BROWSER, args: ['--js-flags=--expose-gc', '--enable-precise-memory-info'] });
const result = {};

const DPR = Number(process.env.PERF_DPR) || 2.625; // PERF_DPR=3.5 처럼 주면 그 기기 배율로 잰다 (해상도 상한의 효과를 볼 때)
async function open(query, vp = { width: 412, height: 915 }, dpr = DPR, warm = false) {
  const c = await b.newContext({ viewport: vp, deviceScaleFactor: dpr });
  const p = await c.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.addInitScript(() => { try { localStorage.clear(); } catch (e) { /* */ } });
  await p.goto(BASE + '?' + query);
  await p.waitForFunction(() => window.game && typeof window.game.step === 'function', null, { timeout: 20000 });
  // 장면 시간을 잴 때는 그림을 전부 받아 둔다: 스텝을 쉬지 않고 돌리는 측정 루프 안에서는 그림이 도착할 틈이 없다 (고치기 전에는 시작할 때 전부 받았다)
  if (warm) await p.evaluate(() => { const g = window.__gb; if (g && g.prefetch) { const all = []; for (const id in g.ART.crew) all.push(...Object.values(g.ART.crew[id])); all.push(...Object.values(g.ART.chibi), ...Object.values(g.ART.bg), ...Object.values(g.ART.cg)); g.prefetch(all); } });
  await p.waitForTimeout(2500); // 이미지와 글꼴
  const cdp = await c.newCDPSession(p);
  return { c, p, cdp, errs };
}

// 페이지 안에 넣는 도구: 재생과 같은 입력 규칙으로 장면까지 가고, 그 장면에서 프레임을 잰다
const inPage = () => {
  const play = ['KeyB', 'KeyQ', 'KeyW', 'KeyR', 'KeyT', 'KeyQ', 'Digit1', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyW', 'KeyE', 'KeyW', 'KeyR', 'KeyY', 'KeyQ', 'Digit2', 'KeyX', 'KeyF', 'Space', 'Space', 'Space', 'KeyX', 'Digit3', 'Digit4', 'KeyH', 'KeyZ', 'KeyU', 'KeyS', 'KeyG'];
  const M = window.__m = { n: 0, steps: 0 };
  M.key = () => { const sc = window.game.scene; M.n++; return sc === 'event' ? (M.n % 2 ? 'Space' : 'Digit2') : sc === 'play' ? play[M.n % play.length] : sc === 'pick' || sc === 'after' ? 'Digit1' : sc === 'tutor' ? 'Escape' : 'Enter'; };
  // 재생 한 단위: 키 하나 + 6스텝
  M.unit = (draw) => { window.game.press(M.key()); for (let i = 0; i < 6; i++) { window.game.step(1, draw); M.steps++; } };
  // 목표 장면에 들어가 hold 스텝만큼 머물 때까지
  M.goto = (target, hold, max = 60000) => { let inS = 0; while (M.steps < max) { if (window.game.scene === target) { inS += 6; if (inS >= hold) return true; } else inS = 0; if (target === 'title') { window.game.step(6, false); M.steps += 6; } else M.unit(false); } return false; };
  // 프레임 재기: 한 스텝 진행(재지 않음) → drawFrame(잼). flush 면 1픽셀을 읽어 래스터까지 끝낸다
  M.time = (target, frames, flush, slowKeys) => {
    const cv = document.getElementById('game'), g = cv.getContext('2d'), ts = []; let k = 0, guard = 0;
    while (ts.length < frames && guard++ < frames * 40) {
      if (target !== 'title' && k++ % (slowKeys || 6) === 0) window.game.press(M.key());
      window.game.step(1, false); M.steps++;
      if (window.game.scene !== target) continue;
      const t0 = performance.now(); window.__gb.drawFrame(); if (flush) g.getImageData(0, 0, 1, 1); ts.push(performance.now() - t0);
    }
    ts.sort((a, b) => a - b); const sum = ts.reduce((a, b) => a + b, 0);
    return { n: ts.length, mean: +(sum / ts.length).toFixed(3), p50: +ts[ts.length >> 1].toFixed(3), p95: +ts[Math.floor(ts.length * 0.95)].toFixed(3), max: +ts[ts.length - 1].toFixed(3) };
  };
  // 호출 수 세기
  M.count = (target, frames, slowKeys, timed) => {
    const P = CanvasRenderingContext2D.prototype, names = ['fillText', 'strokeText', 'measureText', 'drawImage', 'fill', 'stroke', 'fillRect', 'strokeRect', 'clearRect', 'beginPath', 'save', 'restore', 'clip', 'roundRect', 'arc', 'ellipse', 'bezierCurveTo', 'quadraticCurveTo', 'lineTo', 'moveTo', 'setTransform', 'translate', 'scale', 'rotate', 'createLinearGradient', 'createRadialGradient', 'getTransform'];
    const cnt = {}, tm = {}, orig = {};
    for (const n of names) { cnt[n] = 0; tm[n] = 0; orig[n] = P[n]; const f = orig[n]; P[n] = timed ? function (...a) { cnt[n]++; const t0 = performance.now(); const r = f.apply(this, a); tm[n] += performance.now() - t0; return r; } : function (...a) { cnt[n]++; return f.apply(this, a); }; }
    const fd = Object.getOwnPropertyDescriptor(P, 'font'); let fontSets = 0, fontChanges = 0, lastFont = '';
    Object.defineProperty(P, 'font', { get() { return fd.get.call(this); }, set(v) { fontSets++; if (v !== lastFont) { fontChanges++; lastFont = v; } fd.set.call(this, v); }, configurable: true });
    const ce = document.createElement.bind(document); let canvases = 0;
    document.createElement = (t, ...r) => { if (String(t).toLowerCase() === 'canvas') canvases++; return ce(t, ...r); };
    const ds = window.__gb.drawStats, ds0 = ds ? { f: ds.fontSets, m: ds.measures } : null; // 게임이 스스로 센 값: 캔버스에 실제로 닿은 횟수 (게임 안의 캐시가 걸러 낸 것은 빠진다)
    let n = 0, k = 0, guard = 0, total = 0;
    while (n < frames && guard++ < frames * 40) {
      if (target !== 'title' && k++ % (slowKeys || 6) === 0) window.game.press(M.key());
      window.game.step(1, false); M.steps++;
      if (window.game.scene !== target) continue;
      const t0 = performance.now(); window.__gb.drawFrame(); total += performance.now() - t0; n++;
    }
    for (const x of names) P[x] = orig[x]; Object.defineProperty(P, 'font', fd); document.createElement = ce;
    const per = {}; for (const x of names) if (cnt[x]) per[x] = +(cnt[x] / n).toFixed(1);
    const tper = {}; if (timed) for (const x of names) if (tm[x] / n > 0.003) tper[x] = +(tm[x] / n).toFixed(3);
    const all = names.filter(x => !['measureText', 'getTransform'].includes(x)).reduce((a, x) => a + cnt[x], 0);
    const real = ds0 ? { fontSets: +((ds.fontSets - ds0.f) / n).toFixed(1), measureText: +((ds.measures - ds0.m) / n).toFixed(2) } : null;
    return { frames: n, callsPerFrame: +(all / n).toFixed(0), real, fontSets: +(fontSets / n).toFixed(1), fontChanges: +(fontChanges / n).toFixed(1), newCanvases: canvases, per, msPerFrameInstrumented: +(total / n).toFixed(3), tper };
  };
};

async function sceneRun(target, hold, slowKeys) {
  const out = {};
  for (const rate of [1, 4]) {
    const { c, p, cdp, errs } = await open('manual=1&debug=1&seed=7', undefined, undefined, true);
    await p.evaluate(inPage);
    out.canvas = await p.evaluate(() => { const cv = document.getElementById('game'); return cv.width + 'x' + cv.height; });
    const ok = await p.evaluate(([t, h]) => window.__m.goto(t, h), [target, hold]);
    if (!ok) { out.error = 'scene not reached'; await c.close(); return out; }
    await p.evaluate(([t, s]) => window.__m.time(t, 120, false, s), [target, slowKeys]); // 예열
    await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    const r = { record: await p.evaluate(([t, s]) => window.__m.time(t, 300, false, s), [target, slowKeys]), flushed: await p.evaluate(([t, s]) => window.__m.time(t, 300, true, s), [target, slowKeys]) };
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    if (rate === 1) {
      r.counts = await p.evaluate(([t, s]) => window.__m.count(t, 300, s, false), [target, slowKeys]);
      r.timed = await p.evaluate(([t, s]) => window.__m.count(t, 300, s, true), [target, slowKeys]);
      if (OUT && process.env.PERF_SHOTS === '1') await p.screenshot({ path: OUT.replace(/\.json$/, '') + '-' + target + '.png' }); // 받은 그림이 찍힌다: 저장소 밖에만 둘 것
    }
    out['x' + rate] = r; out.errors = errs;
    await c.close();
  }
  return out;
}

if (MODE === 'all' || MODE === 'scenes') {
  result.title = await sceneRun('title', 180);
  result.play = await sceneRun('play', 900);
  result.event = await sceneRun('event', 60, 45);
  console.log(JSON.stringify(result, null, 1));
}

// 실시간 루프: rAF 간격 (영업 화면, 입력을 흘려 넣는다)
if (MODE === 'all' || MODE === 'live') {
  result.live = {};
  for (const rate of [1, 4]) {
    const { c, p, cdp, errs } = await open('debug=1&seed=7&scene=play');
    await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    await p.evaluate(() => {
      const play = ['KeyB', 'KeyQ', 'KeyW', 'KeyR', 'KeyT', 'KeyQ', 'Digit1', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyW', 'KeyE', 'KeyW', 'KeyR', 'KeyY', 'KeyQ', 'Digit2', 'KeyX', 'KeyF', 'Space', 'KeyX', 'Digit3', 'Digit4', 'KeyH', 'KeyZ', 'KeyU', 'KeyS', 'KeyG'];
      let n = 0; setInterval(() => { if (window.game.scene === 'play') window.game.press(play[n++ % play.length]); }, 100);
      const L = window.__live = { d: [], last: 0 };
      const f = (t) => { if (L.last) L.d.push(t - L.last); L.last = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
    });
    await p.waitForTimeout(4000);
    await p.evaluate(() => { window.__live.d.length = 0; });
    await p.waitForTimeout(15000);
    result.live['x' + rate] = await p.evaluate(() => { const d = window.__live.d.slice().sort((a, b) => a - b), s = d.reduce((a, b) => a + b, 0); return { scene: window.game.scene, frames: d.length, meanMs: +(s / d.length).toFixed(2), fps: +(1000 * d.length / s).toFixed(1), p95: +d[Math.floor(d.length * 0.95)].toFixed(1), max: +d[d.length - 1].toFixed(1), over20: d.filter(x => x > 20).length, over34: d.filter(x => x > 34).length }; });
    result.live['x' + rate].errors = errs;
    await c.close();
  }
  console.log(JSON.stringify(result.live, null, 1));
}

// 10분(36,000스텝) + 10분 더: 스텝마다 그리며 힙을 잰다
if (MODE === 'all' || MODE === 'heap') {
  const { c, p, cdp, errs } = await open('manual=1&debug=1&seed=7');
  await p.evaluate(inPage);
  await p.evaluate(() => { const ce = document.createElement.bind(document); window.__cv = []; document.createElement = (t, ...r) => { const e = ce(t, ...r); if (String(t).toLowerCase() === 'canvas') window.__cv.push(new WeakRef(e)); return e; }; });
  await cdp.send('HeapProfiler.enable'); await cdp.send('Performance.enable');
  const rows = [], TOTAL = Number(process.argv[5]) || 72000, CH = 3000;
  const sample = async (steps, sceneShare) => {
    await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage');
    const h = await cdp.send('Runtime.getHeapUsage');
    const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
    const cv = await p.evaluate(() => ({ made: window.__cv.length, alive: window.__cv.filter(w => w.deref()).length, px: window.__cv.reduce((a, w) => { const e = w.deref(); return a + (e ? e.width * e.height : 0); }, 0), imgs: Object.keys(window.__gb.imgs).length, decodedMB: window.__gb.imageStats ? window.__gb.imageStats().decodedMB : -1 }));
    rows.push({ steps, usedMB: +(h.usedSize / 1048576).toFixed(2), totalMB: +(h.totalSize / 1048576).toFixed(2), nodes: m.Nodes, listeners: m.JSEventListeners, canvasesMade: cv.made, alive: cv.alive, canvasPxM: +(cv.px / 1e6).toFixed(2), imgs: cv.imgs, decodedMB: cv.decodedMB, scene: await p.evaluate(() => window.game.scene), share: sceneShare });
  };
  await sample(0, {});
  for (let s = 0; s < TOTAL; s += CH) {
    const share = await p.evaluate((CH) => { const sh = {}; for (let i = 0; i < CH / 6; i++) { const sc = window.game.scene; sh[sc] = (sh[sc] || 0) + 6; window.__m.unit(true); } return sh; }, CH);
    await sample(s + CH, share);
  }
  result.heap = { rows, errors: errs };
  console.log(rows.map(r => [r.steps, r.usedMB, r.totalMB, r.nodes, r.listeners, r.canvasesMade, r.alive, r.canvasPxM, r.imgs, r.decodedMB, r.scene, JSON.stringify(r.share)].join('\t')).join('\n'));
  await c.close();
}
await b.close();
if (OUT) writeFileSync(OUT, JSON.stringify(result, null, 1));
