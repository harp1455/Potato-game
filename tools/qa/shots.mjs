// 화면 전부를 한 번에 찍는다 (UI 점검용). 받은 그림이 있는 빌드와 없는 빌드(build:public) 어느 쪽 주소든 된다.
//   node tools/qa/shots.mjs <주소> <출력 폴더> [화면 이름 일부...]
//   예: npm run build:public && npx vite preview --outDir dist-public --port 4321 &
//       node tools/qa/shots.mjs http://127.0.0.1:4321/index.html production/qa/evidence/ui-phase2
// 주의: 받은 그림이 있는 빌드로 찍은 것은 저장소에 남기지 않는다 (production/qa/evidence 에는 공개 빌드로 찍은 것만).
// 장면은 window.game(누르기, 스텝)과 window.__gb(?debug=1: 상태, 장면 목록)로 띄운다. 게임 코드는 건드리지 않는다.
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const [url, out, ...only] = process.argv.slice(2);
if (!url || !out) { console.error('사용: node tools/qa/shots.mjs <주소> <출력 폴더> [화면 이름 일부...]'); process.exit(2); }
mkdirSync(out, { recursive: true });
const SIZES = [['540x960', 540, 960], ['432x960', 432, 960]]; // 9:16 과 9:20
const b = await chromium.launch(process.env.PAGE_SHOT_BROWSER ? { executablePath: process.env.PAGE_SHOT_BROWSER } : {});
const report = {};

// 화면마다: 이름과 그 화면을 띄우는 브라우저 안 코드. 위에서 아래로 이어서 돈다 (앞 화면의 상태를 이어받는다).
const steps = (n) => `window.game.step(${n}, false);`;
const act = (id) => `__gb.scenes[__gb.G.scene].act(${JSON.stringify(id)});`;
const vnSkip = (max = 400) => `{ let k = 0; while (__gb.G.scene === 'event' && k++ < ${max}) { const v = __gb.G.state.vn, n = v.nodes[v.i]; if (n && n.c) window.game.press('Digit1'); else window.game.press('Space'); window.game.step(8, false); } }`;
const vnAdvance = (n) => `for (let k = 0; k < ${n}; k++) { window.game.press('Space'); window.game.step(8, false); window.game.press('Space'); window.game.step(30, false); }`;
const vnToChoice = `{ let k = 0; while (__gb.G.scene === 'event' && k++ < 300) { const v = __gb.G.state.vn, n = v.nodes[v.i]; if (n && n.c) break; window.game.press('Space'); window.game.step(8, false); } window.game.step(40, false); }`;
const SHOTS = [
  ['title', ''],
  ['slots', act('slots') + steps(30)],
  ['settings', act('back') + steps(40) + act('settings') + steps(40)],
  ['intro', `window.game.press('Escape'); ${steps(40)} if (__gb.G.scene !== 'title') { __gb.G.scene = 'title'; ${steps(40)} } ${act('start')} ${steps(50)} ${vnAdvance(2)}`],
  ['tutor', `${vnSkip()} ${steps(30)} if (__gb.G.scene === 'tutor') { ${steps(120)} }`],
  ['pick', `{ let k = 0; while (__gb.G.scene !== 'pick' && k++ < 200) { window.game.press(__gb.G.scene === 'tutor' ? 'Escape' : 'Space'); window.game.step(10, false); if (__gb.G.scene === 'tutor') { window.game.press('Enter'); window.game.step(10, false); } } } ${steps(60)}`],
  ['before', act('p1') + steps(50) + vnAdvance(1)],
  ['play', `${vnSkip()} ${steps(60 * 30)}`],
  ['play-burger', `window.game.press('KeyB'); ${steps(8)} window.game.press('KeyQ'); ${steps(8)} window.game.press('KeyW'); ${steps(40)}`],
  ['play-cone', `window.game.press('KeyX'); ${steps(8)} { const G = __gb.G; G.state.save.day = 3; __gb.startDay('minjun'); G.scene = 'play'; } ${steps(60 * 20)} window.game.press('KeyF'); ${steps(30)} window.game.press('Space'); ${steps(30)}`],
  ['play-peak', `window.game.press('KeyX'); ${steps(8)} { let k = 0; const d = __gb.G.state.d; while (d.time < __gb.tune.peak1Start + 3 && k++ < 9000) window.game.step(1, false); } ${steps(20)}`],
  ['pause', `window.game.press('KeyP'); ${steps(30)}`],
  ['settle', `window.game.press('KeyP'); ${steps(4)} { let k = 0; while (__gb.G.scene === 'play' && k++ < 30000) window.game.step(1, false); } ${steps(200)}`],
  ['after', `{ const sv = __gb.G.state.save; for (const id in sv.aff) sv.aff[id] = Math.max(sv.aff[id], 12); } window.game.press('Enter'); ${steps(8)} window.game.press('Enter'); ${steps(60)}`],
  ['after-invite', `if (__gb.G.state.after && __gb.G.state.after.request) { ${act('no')} } ${act('invite')} ${steps(40)} { const a = __gb.G.state.after; if (a.mode === 'who') __gb.scenes.after.act('w_' + a.present[0]); } ${steps(40)}`],
  ['date', `{ const a = __gb.G.state.after; __gb.scenes.after.act('k1'); } ${steps(50)} if (__gb.G.scene === 'event') { ${vnAdvance(2)} }`],
  ['event', `if (__gb.G.scene === 'event') { ${vnSkip()} } ${steps(30)} { const G = __gb.G; let k = 0; while (G.scene !== 'after' && k++ < 60000) { const sc = G.scene; window.game.press(sc === 'event' ? (k % 2 ? 'Space' : 'Digit1') : sc === 'pick' ? 'Digit1' : sc === 'play' ? 'KeyQ' : 'Enter'); window.game.step(sc === 'play' ? 60 : 8, false); } G.state.after.mode = 'main'; const i = __gb.G.state.after.present ? 0 : 0; __gb.scenes.after.act('ev' + i); } ${steps(50)} ${vnAdvance(2)}`],
  ['choice', vnToChoice],
  ['results', `{ const G = __gb.G; ${vnSkip()} const sv = G.state.save; sv.grades = ['A', 'B', 'S', 'A', 'B']; sv.sales = 312000; sv.total = 312000; sv.count.minjun = 3; sv.count.seongdo = 2; sv.day = __gb.tune.weekDays + 1; for (const id of ['minjun', 'gwancheol']) sv.aff[id] = 40; G.scene = 'results'; } ${steps(140)}`],
  ['weekend', `window.game.press('Enter'); ${steps(60)}`],
  ['weekend-date', `if (__gb.G.scene === 'weekend') { window.game.press('Digit1'); ${steps(50)} ${vnAdvance(2)} }`],
];

for (const [tag, vw, vh] of SIZES) {
  const p = await b.newPage({ viewport: { width: vw, height: vh } });
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  await p.addInitScript(() => { try { localStorage.clear(); } catch (e) { /* 무시 */ } });
  await p.goto(url + (url.includes('?') ? '&' : '?') + 'manual=1&seed=7&debug=1');
  await p.waitForFunction(() => window.game && typeof window.game.step === 'function' && window.__gb, null, { timeout: 20000 });
  await p.waitForTimeout(2000);
  const seen = [];
  let i = 0;
  for (const [name, js] of SHOTS) {
    i++;
    try { if (js) await p.evaluate(js); } catch (e) { errs.push(name + ': ' + String(e).slice(0, 300)); }
    // 그림은 처음 찾을 때 받는다: 한 번 그려 찾게 하고, 도착을 기다렸다가 다시 그린다 (페이드가 끝나도록 몇 스텝 더)
    await p.evaluate(() => window.game.step(1, true)); await p.waitForTimeout(900);
    await p.evaluate(() => { for (let k = 0; k < 24; k++) window.game.step(1, k === 23); }); await p.waitForTimeout(250);
    await p.evaluate(() => window.game.step(1, true));
    const scene = await p.evaluate(() => window.game.scene);
    seen.push(name + ':' + scene);
    if (only.length && !only.some(o => name.includes(o))) continue;
    await p.screenshot({ path: `${out}/${tag}_${String(i).padStart(2, '0')}_${name}.png` });
  }
  report[tag] = { seen, errs: errs.slice(0, 8) };
  await p.close();
}
await b.close();
writeFileSync(`${out}/shots.json`, JSON.stringify(report, null, 1) + '\n');
console.log(JSON.stringify(report));
