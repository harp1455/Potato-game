// PROTOTYPE - NOT FOR PRODUCTION
// Question: 파트너 크루와 함께 피크타임을 넘기는 영업 루프가 3일 동안 재미있는가?
// Date: 2026-11-25
// 고정 간격 루프, 장면 전환과 화면 효과의 연결, 불러오는 중 표시, 점검용 창구, 시작
'use strict';
// ---- 불러오는 중: 시작 화면에서 그림과 폰트가 다 올 때까지 버튼 자리에 막대를 보여 준다 ----------
// boot.done 이 false 인 동안 시작 화면은 버튼 대신 drawLoading() 을 그린다. tune.loadWait 초가 지나면 덜 왔어도 진행한다.
const boot = { done: false, t: 0, frac: 0, fonts: 0, fontsGot: 0, drawn: false };
function bootFrac() { // 지금까지 온 그림과 폰트의 비율 0~1 (받다가 실패한 것도 온 것으로 센다)
  let n = boot.fonts, got = boot.fontsGot;
  for (const k in imgs) { n++; if (imgs[k].complete) got++; }
  return n ? got / n : 1;
}
// drawLoading(cx, y, w): 진행 막대(높이 14) + "불러오는 중…". (cx, y) = 막대의 가운데 위. 시작 화면이 버튼 자리에 부른다
function drawLoading(cx = 360, y = 940, w = 360) {
  boot.drawn = true;
  uiBar(cx - w / 2, y, w, 14, boot.frac, UI.cherry);
  text('불러오는 중…', cx, y + 46, 22, UI.ink2, 'center');
}

// ---- Loop: fixed step, frame time clamped ---------------------------------------------
let lastScene = null, heldT = 0;
function step() {
  if (pressed('KeyM')) { setMuted(!muted); hit.delete('KeyM'); }
  const loading = scene === 'title' && !boot.done;
  if (loading) { // 다 불러올 때까지는 아무것도 눌리지 않는다
    taps.length = 0; hit.clear();
    boot.t += STEP; const f = bootFrac(); boot.frac += (f - boot.frac) * Math.min(1, STEP * 12);
    if ((f >= 1 && boot.t >= tune.loadMin) || boot.t >= tune.loadWait) { boot.done = true; boot.frac = 1; }
  }
  const sc = scenes[scene];
  while (taps.length) { // 탭은 마지막으로 그린 화면의 영역으로 판정
    const p = taps.shift();
    for (let i = zones.length - 1; i >= 0; i--) {
      const z = zones[i];
      if (z.scene === scene && p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h) { press[z.id] = 0.16; scenes[scene].act(z.id); break; }
    }
  }
  for (const code in sc.keys) if (scene === sc.name && pressed(code)) { press[sc.keys[code]] = 0.16; scenes[scene].act(sc.keys[code]); }
  scenes[scene].update(STEP); hit.clear();
  updateFx(STEP);
  if (scene !== lastScene) { // 장면이 바뀌었다: 가림막이 새 장면 위를 닦아내며 빠져나간다. 일시정지를 오갈 때는 효과 없이 바로
    const toPause = lastScene === 'play' && scene === 'pause', fromPause = lastScene === 'pause' && scene === 'play';
    if (toPause) heldT = state.sceneT;
    if (!toPause && !fromPause) sceneWipe('brand');
    state.sceneT = fromPause ? heldT : 0; // 일시정지에서 돌아오면 영업 화면의 등장 연출을 다시 틀지 않는다
    lastScene = scene;
  } else if (!loading) state.sceneT += STEP; // 불러오는 동안에는 시작 화면의 등장 연출이 기다린다
}
for (const k in scenes) scenes[k].name = k;
let last, acc = 0, ALPHA = 1;
function tick() {
  const now = clock.now();
  acc += Math.min(now - last, 0.25); last = now;
  while (acc >= STEP) { step(); acc -= STEP; }
  ALPHA = acc / STEP;
  drawFrame();
}
function drawFrame() {
  if (!JUA && document.fonts && document.fonts.check('20px Jua')) JUA = true;
  zones = []; zoneRects = {};
  const loading = scene === 'title' && !boot.done, sh = shakeOffset();
  if (sh) { ctx.save(); ctx.translate(sh[0], sh[1]); } // 화면 흔들림: 장면과 입자가 같이 흔들린다
  boot.drawn = false;
  scenes[scene].draw();
  if (loading) {
    if (!boot.drawn) { uiCard(138, 842, 444, 244); drawLoading(360, 936, 300); } // 시작 화면이 따로 그리지 않았으면 버튼 자리를 카드로 덮는다
    zones = []; zoneRects = {};
  }
  drawFx();
  if (sh) ctx.restore();
  drawOverlay(); // 번쩍, 띠 알림, 장면 전환 가림막 (흔들리지 않는다)
  nameInput.style.display = scene === 'title' && !loading ? 'block' : 'none';
}
function frame() { tick(); requestAnimationFrame(frame); }
function timer() { if (document.visibilityState === 'visible' && clock.now() - last > 0.1) tick(); }

// ---- What a check can read and drive (?manual=1 stops the loop; players never see it) ----
window.game = {
  get scene() { return scene; },
  get state() { return state; },
  press(code) { hit.add(code); },
  hold(code, on) { on ? down.add(code) : down.delete(code); },
  get events() { return events; },
  step(n = 1, draw = true, alpha = 1) {
    for (let i = 0; i < n; i++) step();
    if (draw) { ALPHA = alpha; drawFrame(); }
  },
};

if (document.fonts && document.fonts.load) { // 전용 폰트를 미리 불러 둔다
  for (const [f, sample] of [['20px Jua', '가'], ['20px "GB Title"', '골든번']]) { boot.fonts++; const got = () => { boot.fontsGot++; }; document.fonts.load(f, sample).then(got, got); }
}
if (window.ART) { // 스탠딩과 CG를 시작할 때 미리 불러 둔다
  for (const id in ART.crew) for (const k in ART.crew[id]) getImg(ART.crew[id][k]);
  for (const k in ART.cg) getImg(ART.cg[k]);
  for (const k in (ART.chibi || {})) getImg(ART.chibi[k]);
  for (const k in (ART.img || {})) getImg(ART.img[k]);
  for (const k in (ART.bg || {})) getImg(ART.bg[k]);
}
reset();
scene = params.get('scene') || 'title';
lastScene = scene;
if (params.get('manual') === '1' || params.get('scene')) { boot.done = true; boot.frac = 1; } // 점검용으로 열면 기다리지 않는다
last = clock.now();
if (params.get('manual') === '1') drawFrame();
else { requestAnimationFrame(frame); setInterval(timer, 50); }
