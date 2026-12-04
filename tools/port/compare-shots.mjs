// 프로토타입과 새 빌드의 화면을 같은 시드·같은 스텝에서 찍어 견준다(?manual=1). 캔버스 픽셀이 같으면 same.
//   node tools/port/compare-shots.mjs <프로토타입 주소> <새 빌드 주소> <출력 폴더>
import { chromium } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
const [a, b, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const br = await chromium.launch(process.env.PAGE_SHOT_BROWSER ? { executablePath: process.env.PAGE_SHOT_BROWSER } : {});
// [이름, 주소 뒤에 붙일 것, 누를 키들(스텝 사이)]
const CASES = [
  ['title', 'scene=title', []], ['pick', 'scene=pick', []], ['play', 'scene=play', ['KeyB', 'KeyQ', 'KeyW', 'KeyA', 'KeyS']], ['figures', 'scene=figures', []],
  ['flow', '', ['Enter', 'Space', 'Space', 'Space', 'Space', 'Digit1', 'Space', 'Space', 'Escape', 'Escape', 'Digit1', 'Space', 'Digit2', 'Space', 'Space', 'Space']],
];
let bad = 0;
for (const [name, q, keys] of CASES) {
  const shots = [];
  for (const [tag, url] of [['proto', a], ['new', b]]) {
    const p = await br.newPage({ viewport: { width: 540, height: 960 } });
    const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
    await p.addInitScript(() => { try { localStorage.clear(); } catch (e) { /* 무시 */ } });
    await p.goto(`${url}?manual=1&seed=7${q ? '&' + q : ''}`);
    await p.waitForFunction(() => window.game && typeof window.game.step === 'function');
    await p.waitForTimeout(1500);
    const scenes = await p.evaluate(keys => { const seen = []; window.game.step(40); for (const k of keys) { window.game.press(k); window.game.step(45); seen.push(window.game.scene); } window.game.step(30); return seen; }, keys);
    const png = await p.locator('#game').screenshot({ path: `${out}/${name}-${tag}.png` });
    shots.push({ hash: createHash('sha1').update(png).digest('hex').slice(0, 12), scene: await p.evaluate(() => window.game.scene), errs, scenes: scenes.join('>') });
    await p.close();
  }
  const same = shots[0].hash === shots[1].hash; if (!same) bad++;
  console.log(name, same ? 'same' : 'DIFFERENT', shots[0].scene, shots[1].scene, shots[0].scenes === shots[1].scenes ? '' : 'scene path differs', JSON.stringify(shots.map(s => s.errs)));
}
await br.close();
process.exit(bad ? 1 : 0);
