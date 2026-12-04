// 화면비 점검: 여러 화면 크기에서 시작 · 대화 · 파트너 고르기 · 영업 화면을 찍고, 무대 배치와 탭 좌표를 확인한다.
//   node tools/qa/aspect.mjs <주소> <출력 폴더> [화면 이름 …]
//   예: npm run build:public && npx vite preview --port 4302 --outDir dist-public
//       node tools/qa/aspect.mjs http://127.0.0.1:4302/index.html production/qa/evidence/aspect
// 저장소에 남길 스크린샷은 받은 일러스트가 없는 공개 빌드(dist-public)로만 찍는다.
// 주소에 ?debug=1 을 붙여 연다: window.__gb.stageRect() 가 무대의 자리(CSS px)를 알려 준다.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const [url, out, ...only] = process.argv.slice(2);
if (!url || !out) { console.error('usage: node tools/qa/aspect.mjs <url> <out dir> [name …]'); process.exit(2); }
mkdirSync(out, { recursive: true });
// 이름, 가로, 세로, 기기 배율, 안전 영역 [위, 오른쪽, 아래, 왼쪽]
const SCREENS = [
  ['9x16', 360, 640, 2, null],
  ['9x19.5', 360, 780, 3, null],
  ['9x19.5-notch', 360, 780, 3, [44, 0, 34, 0]],
  ['9x21', 360, 840, 3, null],
  ['3x4-tablet', 768, 1024, 2, null],
  ['landscape', 844, 390, 3, null],
  ['landscape-notch', 844, 390, 3, [0, 47, 21, 47]],
].filter(s => !only.length || only.includes(s[0]));
const b = await chromium.launch(process.env.PAGE_SHOT_BROWSER ? { executablePath: process.env.PAGE_SHOT_BROWSER } : {});
const report = [];
for (const [name, vw, vh, dpr, inset] of SCREENS) {
  const c = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: dpr, hasTouch: true });
  const p = await c.newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  let insetOk = null;
  if (inset) {
    const cdp = await c.newCDPSession(p);
    try { await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: inset[0], right: inset[1], bottom: inset[2], left: inset[3] } }); insetOk = true; } catch (e) { insetOk = false; }
  }
  await p.addInitScript(() => { try { localStorage.clear(); } catch (e) { /* 무시 */ } });
  await p.goto(url + '?manual=1&seed=7&debug=1');
  await p.waitForFunction(() => window.game && typeof window.game.step === 'function' && window.__gb, null, { timeout: 20000 });
  await p.waitForTimeout(1200);
  const settle = async () => { await p.evaluate(() => window.game.step(40, true)); await p.waitForTimeout(500); await p.evaluate(() => window.game.step(1, true)); };
  const shot = async (tag) => { await settle(); await p.screenshot({ path: `${out}/${name}_${tag}.png` }); };
  const info = () => p.evaluate(() => {
    const g = window.__gb, cv = document.getElementById('game'), r = g.stageRect(), v = g.view;
    return { scene: g.G.scene, stage: r, canvas: [cv.width, cv.height], css: [innerWidth, innerHeight], r: v.r, bleed: v.bleed, zones: g.G.zones.filter(z => z.scene === g.G.scene).map(z => ({ id: z.id, x: z.x, y: z.y, w: z.w, h: z.h })) };
  });
  // 무대 좌표의 점을 실제 화면에서 누른다 (무대의 자리로 바꿔서)
  const tapAt = async (i, lx, ly) => { await p.touchscreen.tap(i.stage.x + lx / 720 * i.stage.w, i.stage.y + ly / 1280 * i.stage.h); await p.evaluate(() => window.game.step(2, true)); };
  await shot('title');
  let i = await info();
  const row = { name, css: i.css, canvas: i.canvas, stage: [i.stage.x, i.stage.y, i.stage.w, i.stage.h].map(v => +v.toFixed(2)), backingScale: +i.r.toFixed(4), bleed: i.bleed, insetOverride: insetOk };
  // 무대가 안전 영역 안에 있는가, 9:16 인가
  const ins = inset || [0, 0, 0, 0], e = 0.51;
  row.insideSafe = i.stage.x >= ins[3] - e && i.stage.y >= ins[0] - e && i.stage.x + i.stage.w <= vw - ins[1] + e && i.stage.y + i.stage.h <= vh - ins[2] + e;
  row.ratio = +(i.stage.w / i.stage.h).toFixed(4);
  // 탭 좌표: '저장 슬롯' 버튼의 네 모서리 안쪽(무대 3칸, 작은 화면에서는 화면 1.5px)은 열리고, 한 칸 더 바깥은 안 열린다
  const z = i.zones.find(q => q.id === 'slots');
  const d = Math.max(3, 1.5 * 720 / i.stage.w), o = d + 1; // 화면 1.5px 보다 작지 않게 (탭 좌표는 CSS px 단위로 반올림된다)
  const taps = { inside: 0, insideOk: 0, outside: 0, outsideOk: 0 };
  if (z) {
    for (const [lx, ly] of [[z.x - o, z.y + z.h / 2], [z.x + z.w / 2, z.y - o], [z.x + z.w / 2, z.y + z.h + o]]) {
      await tapAt(i, lx, ly); const j = await info(); taps.outside++;
      if (j.zones.some(q => q.id === 'start')) taps.outsideOk++; else { const bk = j.zones.find(q => q.id === 'back'); if (bk) await tapAt(j, bk.x + bk.w / 2, bk.y + bk.h / 2); await settle(); }
      i = await info();
    }
    for (const [lx, ly] of [[z.x + d, z.y + d], [z.x + z.w - d, z.y + d], [z.x + d, z.y + z.h - d], [z.x + z.w - d, z.y + z.h - d]]) {
      await tapAt(i, lx, ly); await settle(); let j = await info(); taps.inside++;
      const bk = j.zones.find(q => q.id === 'back');
      if (bk) { taps.insideOk++; if (taps.inside === 1) await p.screenshot({ path: `${out}/${name}_slots.png` }); await tapAt(j, bk.x + bk.w / 2, bk.y + bk.h / 2); await settle(); }
      i = await info();
    }
  }
  row.taps = taps;
  // 재생과 같은 입력으로 다음 장면들까지: 장면마다 처음 한 번 찍는다
  const play = ['KeyB', 'KeyQ', 'KeyW', 'KeyR', 'KeyT', 'KeyQ', 'Digit1', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyW', 'KeyE', 'KeyW', 'KeyR', 'KeyY', 'KeyQ', 'Digit2', 'KeyX', 'KeyF', 'Space', 'Space', 'Space', 'KeyX', 'Digit3', 'Digit4', 'KeyH', 'KeyZ', 'KeyU', 'KeyS', 'KeyG'];
  const seen = new Set(['title']); let n = 0, steps = 0;
  const want = ['event', 'pick', 'play', 'settle', 'after'];
  while (steps < 14000 && want.some(w => !seen.has(w))) {
    const sc = await p.evaluate(() => window.game.scene); n++;
    if (!seen.has(sc)) {
      seen.add(sc);
      if (sc === 'play') { await p.evaluate(() => window.game.step(240, false)); steps += 240; }
      if (sc === 'event') { // 장면 전환 가림막이 띠까지 덮는지: 전환 도중 한 장
        await p.evaluate(() => window.game.step(6, true)); await p.screenshot({ path: `${out}/${name}_wipe.png` });
      }
      await shot(sc);
      if (sc === 'play') { // 일시정지: 화면 가림이 띠까지 덮는지
        await p.evaluate(() => { window.game.press('KeyP'); window.game.step(2, false); });
        if (await p.evaluate(() => window.game.scene) === 'pause') { await shot('pause'); await p.evaluate(() => { window.game.press('KeyP'); window.game.step(2, false); }); }
      }
    }
    const key = sc === 'event' ? (n % 2 ? 'Space' : 'Digit2') : sc === 'play' ? play[n % play.length] : sc === 'pick' || sc === 'after' ? 'Digit1' : sc === 'tutor' ? 'Escape' : 'Enter';
    await p.evaluate((k) => { window.game.press(k); window.game.step(6, false); }, key); steps += 6;
  }
  row.scenes = [...seen]; row.errors = errs.slice(0, 5);
  report.push(row);
  await c.close();
}
await b.close();
console.log(JSON.stringify(report, null, 1));
