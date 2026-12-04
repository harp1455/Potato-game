// 부팅과 고정 간격 루프, 점검용 창구(window.game)
// 평가 순서: 프로토타입의 스크립트 순서 그대로. 장면 모듈은 불러올 때 scenes 에 자기를 붙인다.
import './content/index';
import './config';
import './core/globals';
import './core/env';
import './core/rng';
import './core/screen';
import './assets/art';
import './assets/images';
import './render/art';
import './render/figures';
import './input/input';
import './audio/sfx';
import './render/fx';
import './save/save';
import './relationship/rel';
import './shop/calendar';
import './narrative/text';
import './shop/day';
import './render/vn-layout';
import './narrative/vn';
import './render/widgets';
import './scenes/registry';
import './core/boot';
import './render/loading';
import './scenes/misc';
import './scenes/title';
import './scenes/vn';
import './scenes/day';
import './scenes/result';
import './scenes/play';
import './scenes/tutor';
import { tune } from './config';
import { clock, install, params } from './hook';
import { CONFIG } from './config';
import { STORY } from './content/index';
import { rng } from './core/rng';
import { imgs } from './assets/images';
import { flushSave, loadSave, newSave, onSaveNotice, persist, refreshSlots, wipeSave } from './save/save';
import { titleShowsName } from './scenes/title';
import { relIdx, relOf } from './relationship/rel';
import { startDay } from './shop/day';
import type { Loose } from './core/types';
import type { GameHook } from './hook';
import { G } from './core/globals';
import { STEP, events } from './core/env';
import { ctx, nameInput } from './core/screen';
import { ART } from './assets/art';
import { getImg } from './assets/images';
import { UI, uiCard } from './render/art';
import { down, hit, press, pressed, taps } from './input/input';
import { muted, setMuted } from './audio/sfx';
import { banner, drawFx, drawOverlay, sceneWipe, shakeOffset, updateFx } from './render/fx';
import { reset, scenes } from './scenes/registry';
import { boot, bootFrac } from './core/boot';
import { drawLoading } from './render/loading';

// ---- Loop: fixed step, frame time clamped ---------------------------------------------
let lastScene: Loose = null, heldT = 0;
function step() {
  if (pressed('KeyM')) { setMuted(!muted); hit.delete('KeyM'); }
  const loading = G.scene === 'title' && !boot.done;
  if (loading) { // 다 불러올 때까지는 아무것도 눌리지 않는다
    taps.length = 0; hit.clear();
    boot.t += STEP; const f = bootFrac(); boot.frac += (f - boot.frac) * Math.min(1, STEP * 12);
    if ((f >= 1 && boot.t >= tune.loadMin) || boot.t >= tune.loadWait) { boot.done = true; boot.frac = 1; }
  }
  const sc = scenes[G.scene];
  while (taps.length) { // 탭은 마지막으로 그린 화면의 영역으로 판정
    const p = taps.shift()!;
    for (let i = G.zones.length - 1; i >= 0; i--) {
      const z = G.zones[i];
      if (z.scene === G.scene && p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h) { press[z.id] = 0.16; scenes[G.scene].act(z.id); break; }
    }
  }
  for (const code in sc.keys) if (G.scene === sc.name && pressed(code)) { press[sc.keys[code]] = 0.16; scenes[G.scene].act(sc.keys[code]); }
  scenes[G.scene].update(STEP); hit.clear();
  updateFx(STEP);
  if (G.scene !== lastScene) { // 장면이 바뀌었다: 가림막이 새 장면 위를 닦아내며 빠져나간다. 일시정지를 오갈 때는 효과 없이 바로
    const toPause = lastScene === 'play' && G.scene === 'pause', fromPause = lastScene === 'pause' && G.scene === 'play';
    if (toPause) heldT = G.state.sceneT;
    if (!toPause && !fromPause) sceneWipe('brand');
    G.state.sceneT = fromPause ? heldT : 0; // 일시정지에서 돌아오면 영업 화면의 등장 연출을 다시 틀지 않는다
    lastScene = G.scene;
  } else if (!loading) G.state.sceneT += STEP; // 불러오는 동안에는 시작 화면의 등장 연출이 기다린다
}
for (const k in scenes) scenes[k].name = k;
let last: Loose, acc = 0, ALPHA = 1;
function tick() {
  const now = clock.now();
  acc += Math.min(now - last, 0.25); last = now;
  while (acc >= STEP) { step(); acc -= STEP; }
  ALPHA = acc / STEP;
  drawFrame();
}
function drawFrame() {
  if (!G.JUA && document.fonts && document.fonts.check('20px Jua')) G.JUA = true;
  G.zones = []; G.zoneRects = {};
  const loading = G.scene === 'title' && !boot.done, sh = shakeOffset();
  if (sh) { ctx.save(); ctx.translate(sh[0], sh[1]); } // 화면 흔들림: 장면과 입자가 같이 흔들린다
  boot.drawn = false;
  scenes[G.scene].draw();
  if (loading) {
    if (!boot.drawn) { uiCard(138, 842, 444, 244); drawLoading(360, 936, 300); } // 시작 화면이 따로 그리지 않았으면 버튼 자리를 카드로 덮는다
    G.zones = []; G.zoneRects = {};
  }
  drawFx();
  if (sh) ctx.restore();
  drawOverlay(); // 번쩍, 띠 알림, 장면 전환 가림막 (흔들리지 않는다)
  nameInput.style.display = G.scene === 'title' && !loading && titleShowsName() ? 'block' : 'none';
}
function frame() { tick(); requestAnimationFrame(frame); }
function timer() { if (document.visibilityState === 'visible' && clock.now() - last > 0.1) tick(); }

// ---- What a check can read and drive (?manual=1 stops the loop; players never see it) ----
install({
  get scene() { return G.scene; },
  get state() { return G.state; },
  press(code: string) { hit.add(code); },
  hold(code: string, on: boolean) { if (on) down.add(code); else down.delete(code); },
  get events() { return events; },
  step(n = 1, draw = true, alpha = 1) {
    for (let i = 0; i < n; i++) step();
    if (draw) { ALPHA = alpha; drawFrame(); }
  },
} as GameHook);
// 개발·점검용: 모듈 안의 것들을 콘솔과 점검 스크립트에서 볼 수 있게 한다. 개발 서버이거나 주소에 ?debug=1 이 있을 때만.
if (import.meta.env.DEV || params.get('debug') === '1') {
  (window as Loose).__gb = { G, scenes, STORY, tune, CONFIG, ART, imgs, boot, reset, rng, step, drawFrame, startDay, newSave, loadSave, persist, wipeSave, relIdx, relOf };
}

if (document.fonts && document.fonts.load) { // 전용 폰트를 미리 불러 둔다
  for (const [f, sample] of [['20px Jua', '가'], ['20px "GB Title"', '골든번']]) { boot.fonts++; const got = () => { boot.fontsGot++; }; document.fonts.load(f, sample).then(got, got); }
}
if (ART) { // 스탠딩과 CG를 시작할 때 미리 불러 둔다
  for (const id in ART.crew) for (const k in ART.crew[id]) getImg(ART.crew[id][k]);
  for (const k in ART.cg) getImg(ART.cg[k]);
  for (const k in (ART.chibi || {})) getImg(ART.chibi[k]);
  for (const k in (ART.img || {})) getImg(ART.img[k]);
  for (const k in (ART.bg || {})) getImg(ART.bg[k]);
}
// 저장: 실패·복구 안내는 띠 알림으로. 백그라운드로 가거나 닫힐 때 못 쓴 저장이 있으면 다시 쓴다 (동기 쓰기라 pagehide 안에서 끝난다)
onSaveNotice(n => banner(n.title, n.sub, n.kind === 'fail' ? UI.cherry : UI.navy, 2.8));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSave(); });
addEventListener('pagehide', () => { flushSave(); });
document.addEventListener('freeze', () => { flushSave(); });
addEventListener('storage', refreshSlots); // 다른 탭이 저장을 바꿨다
reset();
G.scene = params.get('scene') || 'title';
lastScene = G.scene;
if (params.get('manual') === '1' || params.get('scene')) { boot.done = true; boot.frac = 1; } // 점검용으로 열면 기다리지 않는다
last = clock.now();
if (params.get('manual') === '1') drawFrame();
else { requestAnimationFrame(frame); setInterval(timer, 50); }
