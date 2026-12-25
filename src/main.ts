// 부팅과 고정 간격 루프, 점검용 창구(window.game)
// 평가 순서: 프로토타입의 스크립트 순서 그대로. 장면 모듈은 불러올 때 scenes 에 자기를 붙인다.
import './content/index';
import './config';
import './core/globals';
import './core/env';
import './core/rng';
import './core/screen';
import './core/backdrop';
import './assets/art';
import './assets/images';
import './assets/prefetch';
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
import './scenes/growth';
import './scenes/memories';
import './scenes/backlog';
import { startNative } from './platform/native';
import type { NativeHooks } from './platform/native';
import { startWebBack } from './platform/web-back';
import { memUI, openMemories } from './scenes/memories';
import { openBacklog } from './scenes/backlog';
import { memCatalog, memClear, memHas, memSetReview, memSize, noteScene } from './save/memories';
import { REPLAY, vnLog } from './narrative/vnlog';
import { beginShift, ensurePlan, forceIncident } from './shop/growth';
import { TT } from './shop/day';
import { goMorning, startHoesik, startVN, startWeekendEns } from './narrative/vn';
import { castOfEns, finishScene, nextHint, numbered, pickArc, pickEns, prepNodes, sceneOk, strainLine } from './narrative/arc';
import { dailyLine, lineState } from './relationship/lines';
import { setRoute } from './game/bond';
import { bondCfg, bsave, today as bToday } from './relationship/bonds';
import { tune } from './config';
import { clock, install, params } from './hook';
import { CONFIG } from './config';
import { STORY } from './content/index';
import { rng } from './core/rng';
import { imageStats, imgs, prefetch, sweepImages } from './assets/images';
import { prefetchLobby, watchPrefetch } from './assets/prefetch';
import { flushSave, loadSave, newSave, onSaveNotice, otherTabChanged, persist, saveStale, useSlot, wipeSave } from './save/save';
import { titleShowsName } from './scenes/title';
import { relIdx, relOf } from './relationship/rel';
import { startDay } from './shop/day';
import type { Loose } from './core/types';
import type { GameHook } from './hook';
import { G } from './core/globals';
import { H, STEP, W, events } from './core/env';
import { ctx, drawStats, frame, nameInput, stageRect, view } from './core/screen';
import { backdropBegin, backdropDraw, backdropStale } from './core/backdrop';
import { ART } from './assets/art';
import { registerBodyFont } from './assets/fonts';
import { UI, uiCard } from './render/art';
import { down, hit, press, pressed, taps, zonesBegin } from './input/input';
import { muted, setMuted } from './audio/sfx';
import { banner, drawFx, drawOverlay, overlayActive, sceneWipe, shakeOffset, updateFx } from './render/fx';
import { goBack, reset, scenes } from './scenes/registry';
import { boot, bootFrac } from './core/boot';
import { drawLoading } from './render/loading';

// ---- Loop: fixed step, frame time clamped ---------------------------------------------
let lastScene: Loose = null, heldT = 0, heldOver = 0;
function step() {
  if (pressed('KeyM')) { setMuted(!muted); hit.delete('KeyM'); } // M 은 어느 장면에서나 음소거라 장면 단축키로 쓰지 않는다 (내 정보 E, 한 번 더 K)
  const loading = G.scene === 'title' && !boot.done;
  if (loading) { // 다 불러올 때까지는 아무것도 눌리지 않는다
    taps.length = 0; hit.clear();
    boot.t += STEP; const f = bootFrac(); boot.frac += (f - boot.frac) * Math.min(1, STEP * 12);
    if ((f >= 1 && boot.t >= tune.loadMin) || boot.t >= tune.loadWait) { boot.done = true; boot.frac = 1; prefetchLobby(); } // 시작 화면이 뜬 뒤에 다음 화면의 얼굴을 받는다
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
    const toOver = !!scenes[G.scene].overlay, fromOver = !!(lastScene && scenes[lastScene] && scenes[lastScene].overlay); // 위에 뜨는 장면(대화 기록): 가림막 없이, 돌아가면 아래 장면의 연출을 이어서
    if (toPause) heldT = G.state.sceneT;
    if (toOver) heldOver = G.state.sceneT;
    if (!toPause && !fromPause && !toOver && !fromOver) sceneWipe('brand');
    G.state.sceneT = fromPause ? heldT : fromOver || toOver ? heldOver : 0; // 위에 뜨는 장면은 아래 장면의 시간을 이어 쓴다. 일시정지에서 돌아오면 영업 화면의 등장 연출을 다시 틀지 않는다
    lastScene = G.scene;
  } else if (!loading) G.state.sceneT += STEP; // 불러오는 동안에는 시작 화면의 등장 연출이 기다린다
  watchPrefetch(); // 새 대화 · 새 근무가 시작됐으면 그때 쓸 그림을 미리 받는다 (상태를 읽기만 한다)
}
for (const k in scenes) scenes[k].name = k;
let last: Loose, acc = 0;
// 그리기는 스텝이 한 번이라도 돈 프레임에만 한다. 보이는 것은 전부 스텝이 움직이므로(장면, 효과, 눌림), 스텝이 안 돈 프레임은 직전과 같은 그림이다.
// 120 Hz 화면에서는 프레임의 절반이 그렇다. 탭은 스텝이 받아 같은 프레임에 그려지므로 건너뛰어도 입력이 늦어지지 않는다.
// 스텝 없이 화면이 달라지는 경우(크기 바뀜, 글꼴 · 그림 도착)는 frame.dirty 가 다시 그리게 한다.
function tick() {
  const now = clock.now();
  let ran = false;
  acc += Math.min(now - last, 0.25); last = now;
  while (acc >= STEP) { step(); acc -= STEP; ran = true; }
  if (ran || frame.dirty) drawFrame();
}
let nameShown: boolean | null = null, bandsTouched = false;
function drawFrame() {
  frame.dirty = false; frame.n++;
  zonesBegin(); backdropBegin();
  const sc = scenes[G.scene], loading = G.scene === 'title' && !boot.done, sh = shakeOffset(), clip = view.bleed && !sc.bleed;
  if (clip) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, view.hc); ctx.clip(); } // 무대 밖으로는 그려지지 않게 (등장 연출, 흔들림, 입자). scene.bleed 가 true 인 장면은 view 범위까지 직접 그린다
  if (sh) { ctx.save(); ctx.translate(sh[0], sh[1]); } // 화면 흔들림: 장면과 입자가 같이 흔들린다
  boot.drawn = false;
  sc.draw();
  if (loading) {
    if (!boot.drawn) { uiCard(138, 842, 444, 244); drawLoading(360, 936, 300); } // 시작 화면이 따로 그리지 않았으면 버튼 자리를 카드로 덮는다
    zonesBegin();
  }
  drawFx();
  if (sh) ctx.restore();
  if (clip) ctx.restore();
  if (view.bleed) { // 무대 밖 띠: 장면이 알린 바탕으로. 번쩍 · 가림막이 지나간 뒤와 장면이 직접 그린 뒤에는 다시 채운다
    if (bandsTouched || sc.bleed) backdropStale();
    if (!sc.bleed) backdropDraw(UI.scrim);
    bandsTouched = overlayActive();
  }
  drawOverlay(); // 번쩍, 띠 알림, 장면 전환 가림막 (흔들리지 않는다. 띠까지 덮는다)
  const show = G.scene === 'title' && !loading && titleShowsName();
  if (show !== nameShown) { nameShown = show; nameInput.style.display = show ? 'block' : 'none'; } // 바뀔 때만 DOM 에 쓴다
  sweepImages();
}
function loop() { tick(); requestAnimationFrame(loop); }
function timer() { if (document.visibilityState === 'visible' && clock.now() - last > 0.1) tick(); }

// ---- What a check can read and drive (?manual=1 stops the loop; players never see it) ----
// 배포 빌드(__GB_RELEASE__)에서는 이 블록과 아래 __gb 가 통째로 빠진다 (tools/release/check-release.mjs 가 번들을 검사한다)
if (!__GB_RELEASE__) install({
  get scene() { return G.scene; },
  get state() { return G.state; },
  press(code: string) { hit.add(code); },
  hold(code: string, on: boolean) { if (on) down.add(code); else down.delete(code); },
  get events() { return events; },
  step(n = 1, draw = true) {
    for (let i = 0; i < n; i++) step();
    if (draw) drawFrame();
  },
} as GameHook);
// 개발·점검용: 모듈 안의 것들을 콘솔과 점검 스크립트에서 볼 수 있게 한다. 개발 서버이거나 주소에 ?debug=1 이 있을 때만.
if (!__GB_RELEASE__ && (import.meta.env.DEV || params.get('debug') === '1')) {
  (window as Loose).__gb = { G, scenes, goBack, STORY, tune, CONFIG, ART, imgs, imageStats, prefetch, drawStats, view, frame, stageRect, boot, reset, rng, step, drawFrame, startDay, newSave, loadSave, persist, wipeSave, useSlot, saveStale, relIdx, relOf, forceIncident, ensurePlan, beginShift, goMorning, TT,
    arc: { startVN, startHoesik, startWeekendEns, pickArc, pickEns, castOfEns, sceneOk, prepNodes, numbered, finishScene, nextHint, strainLine, dailyLine, lineState, setRoute: (crew: string, to: string) => setRoute(bsave(), crew, to as Parameters<typeof setRoute>[2], bToday(), bondCfg()) },
    p5: { openMemories, openBacklog, memCatalog, memClear, memSize, memHas, memSetReview, noteScene, REPLAY, vnLog, memUI } }; // 5단계: 추억·대화 기록을 띄워 찍고 시험하는 창구 // 4단계: 연애 길·다인 장면을 띄워 찍는 창구 (tools/qa/shots.mjs)
}

if (document.fonts && document.fonts.load) { // 전용 폰트를 미리 불러 둔다: 본문(받은 빌드에만), 제목·큰 버튼, 숫자
  const got = () => { boot.fontsGot++; };
  for (const p of registerBodyFont()) { boot.fonts++; p.then(got, got); }
  for (const [f, sample] of [['20px "GB Display"', '골든번'], ['20px "GB Number"', '0']]) { boot.fonts++; document.fonts.load(f, sample).then(got, got); }
}
// 그림은 시작할 때 전부 받지 않는다: 장면이 처음 찾을 때 받고(assets/images.ts), 다음에 쓸 것은 미리 받는다(assets/prefetch.ts).
// 시작 화면의 그림은 첫 프레임이 찾으므로, 불러오는 중 막대는 그것과 글꼴만 기다린다.
// 저장: 실패·복구 안내는 띠 알림으로. 백그라운드로 가거나 닫힐 때 못 쓴 저장이 있으면 다시 쓴다 (동기 쓰기라 pagehide 안에서 끝난다)
onSaveNotice(n => banner(n.title, n.sub, n.kind === 'recovered' ? UI.navy : UI.cherry, n.kind === 'conflict' ? 6 : 2.8));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSave(); });
addEventListener('pagehide', () => { flushSave(); });
document.addEventListener('freeze', () => { flushSave(); });
addEventListener('storage', e => otherTabChanged(e.key)); // 다른 탭이 저장을 바꿨다: 슬롯 요약을 다시 읽고, 지금 판의 슬롯이면 이 탭의 저장을 멈춘다
// Android 앱(Capacitor) 안에서만: 뒤로 가기 버튼, 백그라운드로 갈 때 저장. 브라우저에서는 아무 일도 하지 않는다
// 시작 화면의 첫 화면에서는 앱을 뒤로 보내고, 그 밖(슬롯 화면, 다른 장면)에서는 Escape 와 같다. 영업 중에 백그라운드로 가면 일시정지
const shell: NativeHooks = { back: () => (G.scene === 'title' && titleShowsName() ? 'leave' : 'key'), press: code => hit.add(code), flush: flushSave, pauseKey: () => (G.scene === 'play' ? 'KeyP' : null) };
if (!startNative(shell)) startWebBack(shell); // 브라우저: 뒤로 버튼·뒤로 쓸기를 게임 안의 뒤로로 (영업 중이면 일시정지). 시작 화면에서는 그대로 나간다
reset();
G.scene = params.get('scene') || 'title';
lastScene = G.scene;
if (params.get('manual') === '1' || params.get('scene')) { boot.done = true; boot.frac = 1; } // 점검용으로 열면 기다리지 않는다
last = clock.now();
if (params.get('manual') === '1') { drawFrame(); addEventListener('resize', () => { if (frame.dirty) drawFrame(); }); } // 루프가 없으니 크기가 바뀌면 여기서 다시 그린다
else { requestAnimationFrame(loop); setInterval(timer, 50); }
