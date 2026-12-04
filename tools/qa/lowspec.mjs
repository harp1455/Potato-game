// 저사양 흉내 측정 (npm run qa:lowspec). CI 에서 돌리지 않는다.
//   npm run build && npm run qa:lowspec [-- --dir dist --port 4621]
// 폴더 빌드(dist/: 그림을 따로 받는 실제 웹 배포 모양)를 python3 -m http.server 로 띄우고(PID 로 끈다), CDP 로
//   CPU 1배 · 4배 · 6배 느리게 × 네트워크 (제한 없음 · 빠른 3G · 느린 3G) 에서
//   (1) 첫 화면까지: 첫 그림(first-contentful-paint), 불러오기 막대가 끝나 시작 화면이 눌리는 때(__gb.boot.done)
//   (2) 영업 중(실제 루프, ?manual 아님) 10초: 프레임 간격 p50/p95/최대, 긴 작업, 게임 시간이 벽시계를 따라가는가(고정 스텝 누적 상한 0.25초)
//   (3) 메모리: JS 힙(CDP), 풀어 놓은 그림 MB
// 를 잰다. 결과: production/qa/evidence/qa-phase5/lowspec.md (--out 으로 바꿀 수 있다).
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const args = process.argv.slice(2), opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const DIR = resolve(opt('--dir', 'dist')), PORT = Number(opt('--port', 4621)), OUT = opt('--out', 'production/qa/evidence/qa-phase5/lowspec.md');
if (PORT < 4621 || PORT > 4629) { console.error('포트는 4621~4629'); process.exit(2); }
if (!existsSync(DIR + '/index.html')) { console.error(`${DIR}/index.html 이 없다: npm run build 먼저`); process.exit(2); }
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', DIR], { stdio: 'ignore' });
const stop = () => { try { process.kill(srv.pid, 'SIGTERM'); } catch (e) { /* 이미 끝남 */ } };
process.on('exit', stop);
await new Promise(r => setTimeout(r, 800));
const URL0 = `http://127.0.0.1:${PORT}/index.html`;

const NETS = {
  '제한 없음': null,
  '빠른 3G': { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 },
  '느린 3G': { offline: false, latency: 400, downloadThroughput: (400 * 1024) / 8, uploadThroughput: (400 * 1024) / 8 },
};
const CASES = [[1, '제한 없음'], [4, '제한 없음'], [4, '빠른 3G'], [6, '빠른 3G'], [6, '느린 3G']];
const b = await chromium.launch(process.env.PAGE_SHOT_BROWSER ? { executablePath: process.env.PAGE_SHOT_BROWSER } : {});
const pct = (a, q) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return Math.round(s[Math.min(s.length - 1, Math.floor(q * s.length))] * 10) / 10; };
const rows = [];
for (const [cpu, net] of CASES) {
  const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, hasTouch: true, isMobile: true }); // Pixel 7 크기
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (NETS[net]) await cdp.send('Network.emulateNetworkConditions', NETS[net]);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await cdp.send('HeapProfiler.enable');
  const errors = []; p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  await p.addInitScript(() => {
    try { localStorage.clear(); } catch (e) { /* 막힌 저장소 */ }
    const w = window; w.__lt = []; w.__bootAt = null;
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) w.__lt.push(e.duration); }).observe({ type: 'longtask', buffered: true }); } catch (e) { /* 없음 */ }
    const chk = () => { if (w.__gb && w.__gb.boot && w.__gb.boot.done) { w.__bootAt = performance.now(); return; } requestAnimationFrame(chk); };
    requestAnimationFrame(chk);
  });
  const t0 = Date.now();
  await p.goto(URL0 + '?debug=1&seed=7', { waitUntil: 'commit' });
  await p.waitForFunction(() => window.__bootAt !== null, null, { timeout: 120000 }).catch(() => null);
  const boot = await p.evaluate(() => { const fcp = performance.getEntriesByName('first-contentful-paint')[0]; return { fcp: fcp ? Math.round(fcp.startTime) : null, bootAt: window.__bootAt ? Math.round(window.__bootAt) : null, frac: window.__gb ? window.__gb.boot.frac : null }; });
  const wallBoot = Date.now() - t0;
  const bytes = await p.evaluate(() => performance.getEntriesByType('resource').reduce((a, e) => a + (e.transferSize || 0), 0) + (performance.getEntriesByType('navigation')[0]?.transferSize || 0));
  // 영업으로: 새 저장을 맞추고 실제 루프로 하루를 연다 (tools/qa/shots.mjs 와 같은 창구)
  await p.evaluate(() => { const gb = window.__gb, G = gb.G; const sv = gb.newSave('감자', 7); sv.week = 3; sv.day = 2; sv.flags.tut_done = true; G.state.save = sv; sv.today = null; gb.ensurePlan(); gb.forceIncident(null); const xp = gb.beginShift('seongdo'); gb.startDay('seongdo', xp); G.scene = 'play'; });
  await p.waitForTimeout(1500); // 영업 화면 그림을 받는 동안
  const play = await p.evaluate(() => new Promise(res => {
    const w = window, d0 = w.__gb.G.state.d.time, t0 = performance.now(), gaps = []; let last = t0, n = 0;
    w.__lt.length = 0;
    const keys = ['KeyA', 'KeyB', 'KeyQ', 'KeyW', 'KeyX', 'Digit1', 'KeyD', 'KeyS'];
    const iv = setInterval(() => { window.game.press(keys[n++ % keys.length]); }, 150); // 사람 손: 0.15초에 한 번
    const f = now => { gaps.push(now - last); last = now; if (now - t0 < 10000) requestAnimationFrame(f); else { clearInterval(iv); res({ gaps: gaps.slice(1), wall: (now - t0) / 1000, game: w.__gb.G.state.d.time - d0, scene: w.__gb.G.scene, lt: w.__lt.slice(), frames: w.__gb.frame.n }); } };
    requestAnimationFrame(f);
  }));
  await cdp.send('HeapProfiler.collectGarbage');
  const heap = Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576 * 10) / 10;
  const img = await p.evaluate(() => window.__gb.imageStats());
  rows.push({ cpu, net, fcp: boot.fcp, bootAt: boot.bootAt, wallBoot, kb: Math.round(bytes / 1024), gapP50: pct(play.gaps, 0.5), gapP95: pct(play.gaps, 0.95), gapMax: pct(play.gaps, 1), over250: play.gaps.filter(g => g > 250).length, frames: play.gaps.length, follow: Math.round((play.game / play.wall) * 1000) / 1000, wall: Math.round(play.wall * 100) / 100, game: Math.round(play.game * 100) / 100, lt: play.lt.length, ltMax: play.lt.length ? Math.round(Math.max(...play.lt)) : 0, heap, imgMB: img.decodedMB, scene: play.scene, errors: errors.length });
  console.log(JSON.stringify(rows[rows.length - 1]));
  await ctx.close();
}
await b.close();
stop();

const today = new Date().toISOString().slice(0, 10);
let md = `# 5단계 저사양 흉내 측정 (${today})\n\n`;
md += `명령: \`npm run build && npm run qa:lowspec\` (tools/qa/lowspec.mjs). 빌드: ${DIR.split('/').pop()}/ (폴더 빌드, 그림은 필요할 때 따로 받는다), 서버: python3 -m http.server ${PORT}, 캐시 끔.\n`;
md += `화면: Pixel 7 크기(412x915, 배율 2.625, 터치). CPU 는 CDP Emulation.setCPUThrottlingRate, 네트워크는 Network.emulateNetworkConditions (빠른 3G: 1.6Mbps·150ms, 느린 3G: 400kbps·400ms).\n`;
md += `이 컨테이너의 헤드리스 크로미움(GPU 없음, 소프트웨어 그리기) 위에서 잰 값이다. 실제 저가 폰과 같지 않다: 경향을 보는 값이고, 실기기 확인은 test-plan-phase5.md 의 수동 항목.\n\n`;
md += `## 첫 화면까지\n\n| CPU | 네트워크 | 받은 양 (KB) | 첫 그림 FCP (ms) | 시작 화면이 눌리는 때 (ms) | 벽시계 (ms) |\n|---|---|---|---|---|---|\n`;
for (const r of rows) md += `| ${r.cpu}배 | ${r.net} | ${r.kb} | ${r.fcp ?? '-'} | ${r.bootAt ?? '닿지 않음'} | ${r.wallBoot} |\n`;
md += `\n'시작 화면이 눌리는 때' = 불러오기 막대가 끝난 때(boot.done). 글꼴과 시작 화면 그림을 기다리되 tune.loadWait(4초)가 지나면 기다리지 않고 연다.\n\n`;
md += `## 영업 중 10초 (실제 루프)\n\n| CPU | 네트워크 | 프레임 수 | 프레임 간격 p50 / p95 / 최대 (ms) | 250ms 넘는 간격 | 게임 시간 / 벽시계 | 긴 작업 (수, 최대 ms) | JS 힙 (MB) | 그림 (MB) | 오류 |\n|---|---|---|---|---|---|---|---|---|---|\n`;
for (const r of rows) md += `| ${r.cpu}배 | ${r.net} | ${r.frames} | ${r.gapP50} / ${r.gapP95} / ${r.gapMax} | ${r.over250} | ${r.game}초 / ${r.wall}초 = ${r.follow} | ${r.lt}, ${r.ltMax} | ${r.heap} | ${r.imgMB} | ${r.errors} |\n`;
md += `\n'게임 시간 / 벽시계' 가 1 이면 고정 스텝(1/60초)이 벽시계를 따라간다. 프레임 하나가 0.25초를 넘으면 그 넘는 몫은 버리므로(src/main.ts tick 의 상한) 1 보다 작아진다.\n`;
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, md);
console.log('썼다: ' + OUT);
