import { STORY } from '../content/index';
import { tune } from '../config';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { H, W } from '../core/env';
import { backdrop } from '../core/backdrop';
import { ctx } from '../core/screen';
import { C, UI, at, clamp, easeBack, easeOut, ell, fillRect, line, luma, numWidth, poly, rgbA, rr, setFont, text, textO, uiBar, uiCard, uiIcon, uiNum, uiTag, wrap } from '../render/art';
import { drawBunny, drawCoin, drawCustomer, drawItem, drawStar, drawStore, fg, figAt, figStack } from '../render/figures';
import { zone, zoneMute } from '../input/input';
import { sfx } from '../audio/sfx';
import { banner, burst, flash, floatText, flyTo, fxClock, shake } from '../render/fx';
import { relIdx } from '../relationship/rel';
import { GRADE_COLOR, isOpen, shiftOf } from '../shop/calendar';
import { BURGERS, ITEMS, JOB_NAMES, TT, ingName, chooseIncident, coneDrop, conePos, demand, doHelp, goalNow, gradeOfDay, hintFor, inPeak, itemName, itemOpen, openPopup, rating, ready, recOf, runs, serve, serveAll, tapIngredient, tapStation, updateDay, useSpecialty } from '../shop/day';
import { GU, INCIDENTS, SHOP, fmt, incDef, incInfo, incSay } from '../shop/growth';
import { gearEffect } from '../game/economy';
import { gainAff } from '../game/bond';
import { bondCfg, bsave } from '../relationship/bonds';
import { uiScrim } from '../render/art';
import { popEnd, popIn } from '../render/widgets';
import { btn, drawChibiLive, drawPortrait, enter, enterEnd, motionK, popScale, relMark, rollNum, rollSet, staminaRow, uiBtn, uiIconBtn, uiPill } from '../render/widgets';
import { scenes } from './registry';
import { FS, LW, MOTION, R, SHADOW } from '../render/tokens';
// 장면: 영업 화면과 그 그림
scenes.play = {
  keys: { KeyB: 'open_burger', KeyF: 'open_cone', KeyA: 'grill', KeyS: 'fry', KeyD: 'drink', KeyQ: 'ing_bun', KeyW: 'ing_patty', KeyE: 'ing_cheese',
    KeyR: 'ing_pickle', KeyT: 'ing_gold', KeyY: 'ing_ketchup', KeyG: 'trash', KeyX: 'close', KeyV: 'peek', KeyH: 'help', KeyU: 'ing_special', KeyZ: 'chat0', KeyC: 'chat1', Space: 'conedrop',
    Digit1: 'slot0', Digit2: 'slot1', Digit3: 'slot2', Digit4: 'slot3', KeyP: 'pause', Escape: 'esc', KeyJ: 'spec', KeyN: 'undo', KeyK: 'again', KeyL: 'serveall' },
  act(id: string) {
    const d = G.state.d;
    if (id === 'pause' || (id === 'esc' && !d.popup)) { G.scene = 'pause'; return; }
    if (d.modal) { // 사건 창이 떠 있으면 1~3 은 선택지다 (손님이 아니다)
      const k = id.startsWith('slot') ? Number(id[4]) : id.startsWith('inc') ? Number(id[3]) : -1;
      if (k >= 0 && k < d.modal.choices.length) chooseIncident(d, k);
      return;
    }
    if (id === 'spec') { useSpecialty(d); return; }
    if (id === 'serveall') { serveAll(d); return; }
    if (id === 'undo' || id === 'again') { if (d.popup === 'burger') tapIngredient(d, id); return; }
    if (id === 'esc' || id === 'close') { d.popup = null; return; }
    if (id.startsWith('slot')) serve(d, Number(id[4]));
    else if (id === 'open_burger') openPopup(d, 'burger');
    else if (id === 'open_cone') openPopup(d, 'cone');
    else if (id === 'conedrop') { if (d.popup === 'cone') coneDrop(d); }
    else if (id === 'peek') { d.peek = tune.recipePeek; sfx.tap(); }
    else if (id === 'help') doHelp(d, false);
    else if (id === 'chat0' || id === 'chat1') {
      if (!d.chat || !d.partner) return;
      const [, aff, reply] = d.chat.a[Number(id[4])];
      gainAff(bsave(), d.partner, aff, 'chat', bondCfg()); d.bubble = { text: reply, t: 4, age: 0 }; d.chat = null;
      burst('heart', 62, 690, 3 + aff * 2, { g: -120, up: 140 }); floatText(`호감도 +${aff}`, 200, 640, C.pink); sfx.love();
    }
    else if (id === 'trash') tapIngredient(d, 'trash');
    else if (id.startsWith('ing_')) { if (d.popup !== 'burger') { d.popup = 'burger'; d.popT = 0; } tapIngredient(d, id.slice(4)); }
    else tapStation(d, id);
  },
  update(dt: number) { updateDay(G.state.d, dt); },
  draw() { drawPlay(); },
};

// ---- 연출용 기억과 피드백 (보이기만 한다: 규칙과 판정에는 닿지 않는다) ---------------------------
const SLOT_X = (i: Loose) => 96 + i * 176; // 주문 자리 네 곳의 가운데 x
function shelfPos(id: string) { const shown = ITEMS.filter(itemOpen), gap = Math.min(122, 566 / shown.length); return 140 + Math.max(0, shown.indexOf(id)) * gap; } // 완성 선반에서 그 메뉴의 자리
function playView(d: Loose) { // 그 근무 동안 화면이 기억하는 것: 직전 값과 비교해 효과를 낸다
  if (!d.view) {
    d.view = { wasPeak: inPeak(d), peakT: -9, pill: -9, lost: d.lost, perfects: d.perfects, shake: 0, helped: d.helped, shelf: { ...d.shelf }, had: [false, false, false, false],
      streak: 0, lastServe: -99, streakShow: null, stamp: null, angry: [], banner: false, needs: 0, needsT: -9 };
    rollSet('sales', d.income + d.tips); rollSet('rate', rating(d));
  }
  return d.view;
}
function playFeedback(d: Loose, V: Loose) {
  const peak = inPeak(d);
  if (peak !== V.wasPeak) { V.wasPeak = peak; V.peakT = fxClock; } // 위 표시줄의 색이 바뀌기 시작한다
  if (d.banner > 0 && !V.banner) banner('피크타임!', '', UI.cherry, 1.4, 462, 88); // 카운터 줄에만: 손님 얼굴과 주문표를 가리지 않는다
  V.banner = d.banner > 0;
  // 제공: 동전이 매출 칸으로 날아가고, 이어서 내면 '연속' 태그
  const fresh = d.ghosts.filter((gh: Loose) => !gh.seen);
  fresh.forEach((gh: Loose) => {
    gh.seen = true;
    if (gh.t > 0.2) return;
    if (!d.practice) for (let i = 0; i < tune.fxCoins; i++) flyTo('coin', gh.x + (i - (tune.fxCoins - 1) / 2) * 16, 430, 492, 36, { delay: 0.1 + i * 0.05, dur: 0.46, s: 1.1, done: () => { V.pill = fxClock; } });
    if (tune.serveRing > 0) burst('ring', gh.x, 300, 1, { c: UI.mint, r: tune.serveRing }); // 제공 성공: 그 자리에서 민트색 고리가 한 번 퍼진다
    V.streak = fxClock - V.lastServe <= tune.fxStreakGap ? V.streak + 1 : 1; V.lastServe = fxClock;
    if (V.streak >= tune.fxStreakMin) V.streakShow = { x: gh.x, n: V.streak, t0: fxClock };
  });
  // 클레임: 화면이 흔들리고 그 자리에 화남 표시. 폐기: 붉게 번쩍
  const lostUp = d.lost > V.lost;
  if (lostUp) {
    V.streak = 0; shake(6, 0.25);
    d.orders.forEach((o: Loose, i: Loose) => { if (!o && V.had[i] && !fresh.some((gh: Loose) => gh.x === SLOT_X(i))) { V.angry.push({ x: SLOT_X(i), t0: fxClock }); if (tune.serveRing > 0) burst('ring', SLOT_X(i), 300, 1, { c: UI.cherry, r: tune.serveRing }); } });
  } else if (d.shake > V.shake + 0.05) flash(UI.cherry, 0.15);
  V.lost = d.lost; V.shake = d.shake;
  d.orders.forEach((o: Loose, i: Loose) => { V.had[i] = !!o; });
  // 완벽 판정: 도장과 고리 (콘은 팝업 안의 결과 도장이 대신한다)
  if (d.perfects > V.perfects) {
    const cone = d.popup === 'cone', p = cone ? [360, 1010] : d.popup === 'burger' ? [370, 846] : [130, 1120];
    if (!cone) V.stamp = { x: p[0], y: p[1], t0: fxClock };
    burst('ring', p[0], p[1], 2, { c: UI.brand, r: 120 });
  }
  V.perfects = d.perfects;
  // 완성품이 선반으로 날아간다 (파트너의 도움으로 채워진 것은 빼고)
  if (d.helped === V.helped) for (const id of ITEMS) {
    if (d.shelf[id] <= V.shelf[id]) continue;
    const from = BURGERS.includes(id) ? (d.popup === 'burger' ? [132, 950] : null)
      : id === 'cone' ? (d.popup === 'cone' ? [360, 1110] : d.popup ? null : [590, 1130])
      : d.popup === 'burger' ? [id === 'fries' ? 370 : 462, 800] : d.popup ? null : [id === 'fries' ? 130 : 360, 1130];
    if (!from) continue;
    if (BURGERS.includes(id)) burst('ring', from[0], from[1], 2, { c: UI.brand, r: 110 });
    flyTo(id, from[0], from[1], shelfPos(id), 592, { dur: 0.42, s: 1.5 });
  }
  for (const id of ITEMS) V.shelf[id] = d.shelf[id];
  V.helped = d.helped;
}
function drawStamp(txt: Loose, x: number, y: number, color: Loose, age: Loose, dur: Loose) { // 내려찍히는 도장 한마디
  if (age < 0 || age >= dur) return;
  const k = 1 + 0.7 * (1 - easeOut(age / MOTION.fast)), a = clamp(age / MOTION.fast, 0, 1) * clamp((dur - age) / MOTION.fast, 0, 1), fg = luma(color) > 0.68 ? UI.ink : UI.white;
  setFont(FS.xl, true); const w = ctx.measureText(txt).width + 56;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(-0.07); ctx.scale(k, k);
  rr(-w / 2, -32, w, 64, R.md, color, null);
  ctx.globalAlpha = a * 0.4; ctx.beginPath(); ctx.roundRect(-w / 2 + 6, -26, w - 12, 52, R.sm); ctx.strokeStyle = fg; ctx.lineWidth = LW.base; ctx.stroke(); ctx.globalAlpha = a;
  text(txt, 0, 2, FS.xl, fg, 'center', true);
  ctx.restore();
}
function drawAnger(x: number, y: number, age: Loose) { // 떠난 손님 자리의 작은 화남 표시 (네 갈래)
  const k = easeBack(age / MOTION.base), a = clamp((0.9 - age) / MOTION.base, 0, 1);
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y - age * 18); ctx.scale(k, k); ctx.lineCap = 'round';
  for (const [c, w] of [[UI.white, 10], [UI.cherry, 5.5]] as [string, number][]) {
    ctx.strokeStyle = c; ctx.lineWidth = w;
    [[14, 14, 1], [-14, 14, 1.5], [-14, -14, 0], [14, -14, 0.5]].forEach(([dx, dy, a0]) => { ctx.beginPath(); ctx.arc(dx, dy, 10, a0 * Math.PI, (a0 + 0.5) * Math.PI); ctx.stroke(); });
  }
  ctx.restore();
}
function steam(x: number, y: number, t: Loose, c: Loose) { // 일하는 구역 위로 피어오르는 김 (작은 단색 원 셋)
  for (let i = 0; i < 3; i++) { const p = (t * 0.8 + i / 3) % 1; ctx.globalAlpha = (1 - p) * 0.9; ell(x + (i - 1) * 18 + Math.sin(p * 6 + i * 2) * 4, y - p * 30, 5 + p * 5, 5 + p * 5, c, null); }
  ctx.globalAlpha = 1;
}

// ---- 작업 구역 ------------------------------------------------------------------------------
function stationTile(id: string, x: number, y: number, w: number, h: number, label: string, color: Loose, icon: Loose, st: Loose) { // st: { status, prog, pc, theirs, locked, alert, busy, dark, hot }
  const t = G.state.t, off = st.theirs || st.locked;
  btn(id, x, y, w, h, st.locked ? UI.off : UI.card, null, () => {
    uiTag(x + 14, y + 32, label, st.locked ? UI.line : color, st.locked ? UI.ink2 : luma(color) > 0.68 ? UI.ink : UI.white, { size: FS.xs });
    if (st.locked && !st.down) uiIcon('lock', x + w - 32, y + 32, 24, UI.ink3);
    if (icon) { // 파트너가 맡은 구역도 그림은 같다: 누가 맡았는지는 아래 글자('민준 담당')와 진행 막대가 말한다 (치비는 카운터에 한 번만 선다)
      ctx.globalAlpha = st.locked ? 0.3 : st.dark ? 0.35 : 1; drawItem(icon, x + w / 2, y + 118, 1.05); ctx.globalAlpha = 1;
      if (st.busy) steam(x + w / 2, y + 74, t, UI.line);
      if (st.dark) steam(x + w / 2, y + 100, t, UI.ink3); // 탄 것: 흐린 그림 위로 짙은 연기
    }
    const bar2 = st.prog >= 0, lines = wrap(st.status, w - 24, FS.sm, true).slice(0, 2), ty = y + h - (bar2 ? 58 : 44);
    lines.forEach((l, j) => text(l, x + w / 2, ty + (j - (lines.length - 1) / 2) * 24, FS.sm, st.alert ? (st.hot ? UI.mintD : UI.cherryD) : st.dark || st.down ? UI.cherryD : st.locked ? UI.ink3 : st.theirs ? UI.ink2 : UI.ink, 'center', true));
    if (bar2) uiBar(x + 20, y + h - 36, w - 40, 12, st.prog, st.pc || UI.mint);
  }, { r: R.lg, stroke: UI.line, lw: LW.hair, shadow: off ? 0 : 6 });
  if (st.alert) { // 급한 것: 테두리가 깜빡인다
    ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 6));
    ctx.beginPath(); ctx.roundRect(x, y, w, h, R.lg); ctx.strokeStyle = st.hot ? UI.mint : UI.cherry; ctx.lineWidth = LW.bold; ctx.stroke(); ctx.globalAlpha = 1;
  }
}
function stationState(d: Loose, id: string) {
  const cr = STORY.crew[d.partner] || { name: '' }, job = { grill: 'patty', fry: 'fries', drink: 'drink', cone: 'cone' }[id], theirs = !!d.partner && runs(d, job), P = GU().play;
  if (id === 'cone' && !isOpen('cone')) return { status: `${tune.dayCone}일차 오픈`, prog: -1, locked: true };
  if (d.down && d.down.station === id) return d.down.t > 0 ? { status: fmt(P.repairing, { n: Math.ceil(d.down.t) }), prog: 1 - d.down.t / Math.max(1, d.down.max), pc: UI.cherry, locked: true, down: true } : { status: P.broken, prog: -1, locked: true, down: true };
  if (theirs) return { status: `${cr.name} 담당`, prog: d.ptask && d.ptask.id === job ? 1 - d.ptask.t / d.ptask.max : -1, theirs: true, busy: !!(d.ptask && d.ptask.id === job) };
  if (id === 'grill') return d.grill > 0 ? { status: '굽는 중…' + (d.queue && d.queue.grill ? ` +${d.queue.grill}` : ''), prog: 1 - d.grill / (tune.grillTime * d.slow), pc: UI.brand, busy: true } : { status: `패티 ${d.patty}장 · 굽기`, prog: -1 };
  if (id === 'fry') {
    const f = d.fry;
    if (f.s === 'cook') return { status: '튀기는 중…', prog: 1 - f.t / (tune.fryTime * d.slow), pc: UI.brand, busy: true };
    if (f.s === 'done') { const hot = tune.fryBurn - f.t <= TT(d).fryPerfect; return { status: hot ? '지금이 딱!' : '어서 건지세요!', prog: f.t / tune.fryBurn, pc: hot ? UI.mint : UI.cherry, alert: true, hot }; }
    if (f.s === 'burnt') return { status: '탔어요. 비우기', prog: -1, dark: true };
    return { status: '튀기기', prog: -1 };
  }
  if (id === 'drink') return d.drink > 0 ? { status: '따르는 중…' + (d.queue && d.queue.drink ? ` +${d.queue.drink}` : ''), prog: 1 - d.drink / (tune.drinkTime * d.slow), pc: UI.brand, busy: true } : { status: '따르기', prog: -1 };
  return { status: '뽑기', prog: -1 };
}
function chip(id: string, x: number, y: number, icon: Loose, st: Loose, badge: Loose) { // 조립대 안에서 쓰는 작은 구역 버튼
  const off = st.theirs || st.locked;
  btn(id, x, y, 84, 52, st.alert ? (st.hot ? UI.mintL : UI.cherryL) : off ? UI.off : UI.paper2, null, () => {
    ctx.globalAlpha = off ? 0.45 : st.dark ? 0.35 : 1; drawItem(icon, x + 26, y + 26, 0.42); ctx.globalAlpha = 1;
    if (st.prog >= 0) uiBar(x + 46, y + 20, 30, 12, st.prog, st.pc || UI.mint, { back: UI.white });
    else if (badge !== undefined) uiNum(badge, x + 62, y + 27, FS.sm, off ? UI.ink2 : UI.ink, 'center', 36);
  }, { r: R.md, shadow: SHADOW.ySm });
}
function drawPlate(cx: number, y: number, rx: Loose) { ell(cx, y + 4, rx, rx * 0.13, '#e3d8c4', null); ell(cx, y, rx, rx * 0.13, UI.white, null); ell(cx, y - 1, rx * 0.7, rx * 0.075, '#f6efe2', null); } // 접시
function drawStack(d: Loose, cx: number, base: Loose, s: Loose) { // 조립 중인 버거: 메뉴 그림(art-figures.js)과 같은 층으로 쌓는다. 방금 올린 것은 위에서 내려앉는다
  const ids = d.stack.map((p: Loose) => p.id), n = ids.length; if (!n) return;
  const k = 2.2 * s, sp = G.curSeason ? G.curSeason.special : 'chicken', dy = (1 - easeOut(d.stack[n - 1].age / MOTION.base)) * -36, prev = G.figS;
  G.figS = k;
  figAt(cx, base - 33 * k, k, () => { const y = figStack(ids.slice(0, -1).concat('-'), sp); fg.translate(0, y - 33 + dy); figStack([ids[n - 1], '-'], sp); });
  G.figS = prev;
}
const POPUP_H = 540; // 아래에서 올라오는 작업 팝업의 높이
/** 지금 만드는 레시피와 그다음 재료: 쌓은 것과 맞는 버거 가운데 주문이 남은 것이 먼저. 쌓은 게 없으면 주문이 남은 첫 버거의 번. */
function buildNext(d: Loose): { cur: string | null; next: string | null } {
  const rows = BURGERS.filter(itemOpen), key = d.stack.map((x: Loose) => x.id).join(',');
  const needOf = (id: string) => demand(d, id) - d.shelf[id], fits = (id: string) => d.stack.length > 0 && recOf(id).slice(0, d.stack.length).join(',') === key;
  const cur = rows.find(id => fits(id) && needOf(id) > 0) || rows.find(fits) || (d.stack.length ? null : rows.find(id => needOf(id) > 0)) || null;
  return { cur, next: cur ? recOf(cur)[d.stack.length] || null : d.stack.length ? null : 'bun' };
}
/** 개인 장비의 효과가 있는가 (메모 수첩 nextIngredient, 손목 타이머 doneAlert). 연습에서는 쓰지 않는다. */
function hasGear(d: Loose, key: string): boolean { return !d.practice && gearEffect(G.state.save.owned, key, SHOP.gear) === true; }
/** 손목 타이머: 팝업을 열어 둔 동안 다 된 내 구역을 팝업 위쪽에 띄운다. 감자튀김은 눌러서 바로 건진다. x0 부터 오른쪽으로, xMax 를 넘지 않게. */
function doneAlerts(d: Loose, x0: number, y: number, xMax: number) {
  if (!hasGear(d, 'doneAlert')) return;
  const P = GU().play, out: [string, string, string, string][] = [];
  if (d.fry.s === 'done' && !runs(d, 'fries')) out.push(['fry', P.doneFry, UI.cherry, UI.white]);
  if (d.doneT && d.time - d.doneT.grill < 2.5 && !runs(d, 'patty')) out.push(['', P.donePatty, UI.mintL, UI.mintD]);
  if (d.doneT && d.time - d.doneT.drink < 2.5 && !runs(d, 'drink')) out.push(['', P.doneDrink, UI.mintL, UI.mintD]);
  let x = x0;
  for (const [id, label, bg, fg2] of out) {
    setFont(FS.xs, true); const w = ctx.measureText(label).width + 40; if (x + w > xMax) break;
    const k = id ? 0.75 + 0.25 * Math.abs(Math.sin(G.state.t * 6)) : 1;
    ctx.globalAlpha *= k; uiTag(x, y, label, bg, fg2, { size: FS.xs, icon: id ? 'bolt' : 'check' }); ctx.globalAlpha /= k;
    if (id) zone(id, x - 4, y - 30, w + 8, 60);
    x += w + 10;
  }
}
// 팝업이 닫힐 때: 규칙은 바로 닫지만 화면에서는 잠깐 아래로 내려가는 모습을 보여 준다 (보이기만 한다. 탭 영역은 등록하지 않는다)
let popSeen: Loose = null; const popGone: Loose = { kind: null, t0: -9 };
function popupFrame(title: Loose) { // 팝업: 흰 카드 + 위에 제목 줄. 카드는 무대 안에서 끝나고 아래로 16 을 남긴다 (화면이 길어도 중간에서 잘려 보이지 않는다)
  uiCard(8, 764, 704, 500, { r: R.lg });
  text(title, 32, 801, FS.lg, UI.ink, 'left', true);
}
function closeBtn() { uiIconBtn('close', 616, 772, 88, 56, 'close', 'ghost', { now: true }); }
function drawBurgerPopup(d: Loose, oy = (1 - easeOut(d.popT)) * POPUP_H) {
  const t = G.state.t;
  ctx.save(); ctx.translate(0, oy);
  popupFrame('버거 조립대');
  [['grill', 232], ['fry', 324], ['drink', 416]].forEach((a: Loose) => zone(a[0], a[1], 752, 92, 84)); zone('close', 608, 752, 104, 84); // 누르는 영역은 보이는 칩보다 넉넉하게(84 이상)
  chip('grill', 236, 774, 'patty', stationState(d, 'grill'), d.patty);
  chip('fry', 328, 774, 'fries', stationState(d, 'fry'), d.shelf.fries);
  chip('drink', 420, 774, 'drink', stationState(d, 'drink'), d.shelf.drink);
  closeBtn();
  // 쌓는 곳
  const sx = d.shake > 0 ? Math.sin(t * 60) * 6 * clamp(d.shake / MOTION.pop, 0, 1) : 0;
  uiCard(24, 838, 216, 202, { r: R.md, fill: UI.paper2, stroke: false, shadow: false });
  drawPlate(132 + sx, 1012, 92);
  if (d.stack.length) drawStack(d, 132 + sx, 1010, 0.84);
  else text('번부터 깔아요', 132, 934, FS.sm, UI.ink2, 'center', true);
  if (d.pk && d.pk.undo > 0 && d.stack.length) { uiTag(36, 858, `되돌리기 ${d.pk.undo}`, UI.card, UI.ink, { size: FS.xs, icon: 'left' }); zone('undo', 24, 838, 150, 84); } // 숙련 편의: 한 장 되돌리기
  if (d.pk && d.pk.again > 0 && d.lastBurger && !d.stack.length) { uiTag(132, 1016, GU().play.again, UI.brand, UI.ink, { size: FS.xs, align: 'center' }); zone('again', 24, 956, 216, 84); } // 숙련 편의: 한 번 더
  // 레시피: 지금 만들 수 있는 버거 전부를 늘 보여 주고, 주문이 들어온 것은 개수를 붙인다
  uiCard(250, 838, 446, 202, { r: R.md, shadow: false });
  const rows = BURGERS.filter(itemOpen), rh = Math.min(52, 186 / rows.length), key = d.stack.map((x: Loose) => x.id).join(',');
  const needOf = (id: string) => demand(d, id) - d.shelf[id], fits = (id: string) => d.stack.length > 0 && recOf(id).slice(0, d.stack.length).join(',') === key;
  const { cur, next } = buildNext(d); // 지금 레시피의 다음 재료
  const SHORT: Record<string, string> = { burger: '골든번버거', burger_np: '피클 빼기', double: '더블치즈번' };
  rows.forEach((id, i) => {
    const y = 846 + rh * (i + 0.5), rec = recOf(id), need = needOf(id), pre = fits(id);
    if (id === cur) rr(256, y - rh / 2 + 3, 434, rh - 6, R.sm, UI.brandL, null);
    if (need > 0) { ell(276, y, 14, 14, UI.cherry, null); uiNum(need, 276, y + 1, FS.xs, UI.white, 'center', 24); }
    text(SHORT[id] || itemName(id), 298, y + 1, FS.xs, need > 0 || id === cur ? UI.ink : UI.ink2, 'left', true);
    rec.forEach((ing: Loose, j: Loose) => {
      const x = 458 + j * 34;
      if (id === cur && j === d.stack.length) ell(x, y, 17, 17, UI.white, UI.brandD, 3);
      ctx.globalAlpha = pre && j < d.stack.length ? 0.3 : 1; drawItem(ing, x, y, 0.32); ctx.globalAlpha = 1;
    });
  });
  const dbl = isOpen('double'), note = hasGear(d, 'nextIngredient');
  if (hasGear(d, 'doneAlert')) [['grill', 236, 'patty'], ['drink', 420, 'drink']].forEach(([k, x, job]: Loose) => { // 손목 타이머: 방금 다 된 칩에 체크 (감자튀김은 칩이 이미 깜빡인다)
    if (d.doneT && d.time - d.doneT[k] < 2.5 && !runs(d, job)) { ell(x + 80, 778, 14, 14, UI.mint, null); uiIcon('check', x + 80, 778, 16, UI.white); }
  });
  // 재료: 그림 위, 이름 아래. 다음에 올릴 재료는 브랜드색 테두리
  const ings = [['bun', d.stack.length ? '번 덮기' : '번 깔기'], ['patty', `패티 ×${d.patty}`], ['cheese', '치즈'], ['pickle', '피클'],
    ['gold', '골든소스'], ['ketchup', '케첩'], ['special', G.curSeason ? G.curSeason.specialName : '시즌 재료'], ['trash', '버리기']];
  ings.forEach(([id, label], i) => {
    const x = 16 + (i % 4) * 174, y = 1052 + Math.floor(i / 4) * 98, zid = id === 'trash' ? 'trash' : 'ing_' + id;
    const locked = ((id === 'cheese' || id === 'ketchup') && !dbl) || (id === 'special' && !G.curSeason), off = locked || (id === 'patty' && d.patty <= 0), hot = id === next && !off;
    btn(zid, x, y, 166, 90, off ? UI.off : UI.card, null, () => {
      ctx.globalAlpha = off ? 0.35 : 1; drawItem(id, x + 83, y + 34, 0.5); ctx.globalAlpha = 1;
      if (locked) uiIcon('lock', x + 144, y + 22, 20, UI.ink3);
      setFont(FS.sm, true);
      text(label, x + 83, y + 71, ctx.measureText(label).width > 150 ? 20 : 22, off ? UI.ink3 : UI.ink, 'center', true);
    }, { r: R.md, stroke: hot ? UI.brand : UI.line, lw: hot ? 3.5 : 1.5 });
    if (hot && note) uiTag(x + 158, y + 16, GU().play.next, UI.brand, UI.ink, { size: FS.xs, align: 'right', h: 28 }); // 메모 수첩: 다음 재료에 '다음' 딱지
  });
  ctx.restore();
}
function drawConePopup(d: Loose, oy = (1 - easeOut(d.popT)) * POPUP_H) {
  const c = d.cone;
  ctx.save(); ctx.translate(0, oy);
  popupFrame('아이스크림 콘');
  zone('close', 608, 752, 104, 84);
  uiTag(232, 800, `보관 ${d.shelf.cone}/${tune.coneMax}`, UI.pinkL, UI.pinkD, { size: FS.xs });
  doneAlerts(d, 360, 800, 606); // 손목 타이머
  uiCard(24, 838, 672, 408, { r: R.md, fill: UI.paper2, stroke: false, shadow: false });
  zone('conedrop', 24, 838, 672, 408);
  closeBtn();
  // 기계 레일. 판정 구간은 레일 위에만 표시한다: 민트색이 맞는 자리, 가운데 짙은 민트가 완벽
  rr(60, 852, 600, 30, R.pill, UI.pink, null);
  rr(360 - tune.coneOk, 858, tune.coneOk * 2, 18, R.pill, UI.mintL, null); rr(360 - TT(d).conePerfect, 858, TT(d).conePerfect * 2, 18, R.pill, UI.mint, null);
  const nx = 360 + conePos(d);
  if (!c.res) { rr(nx - 30, 866, 60, 46, R.sm, UI.navy, null); rr(nx - 20, 874, 40, 8, R.pill, '#3a4a66', null); poly([nx - 12, 912, nx + 12, 912, nx, 932], UI.white, '#c9d3df', 2); }
  // 콘
  poly([360 - 56, 1162, 360 + 56, 1162, 360, 1236], '#eaa95c', '#bf7a32', 2);
  line(360 - 30, 1172, 360 + 18, 1218, '#d38d40', 3); line(360 + 30, 1172, 360 - 18, 1218, '#d38d40', 3);
  const TY = [1146, 1102, 1064], TR = [60, 48, 34];
  c.tiers.forEach((tr: Loose, k: Loose) => {
    const a = easeOut(tr.age / MOTION.base), k2 = Math.min(k, 2);
    if (tr.fail) { ell(360 + tr.off + Math.sign(tr.off) * tr.age * 160, Math.min(TY[k2] + tr.age * 500, 1222), TR[k2], TR[k2] * 0.5, '#fffaf0', '#d9bf97', 2); return; }
    const y = TY[k2] - (1 - a) * 180, sq = tr.age > 0.2 ? 1 + 0.25 * (1 - easeOut((tr.age - 0.2) / MOTION.fast)) : 1;
    ell(360 + tr.off, y + 4, TR[k2] * sq, TR[k2] * 0.5 / sq, '#f0ddc0', null); ell(360 + tr.off, y, TR[k2] * sq, TR[k2] * 0.5 / sq, '#fffaf0', '#d9bf97', 2);
    if (k === 2 && a >= 1) poly([360 + tr.off, y - 34, 360 + tr.off + 10, y - 14, 360 + tr.off - 8, y - 12], '#fffaf0', '#d9bf97', 2);
  });
  if (c.res) { const dur = c.res === 'fail' ? 0.9 : 0.8; drawStamp(c.res === 'perfect' ? '완벽!' : c.res === 'ok' ? '콘 완성!' : '떨어졌어요…', 360, 1000, c.res === 'fail' ? UI.cherry : c.res === 'perfect' ? UI.brand : UI.mint, dur - c.resT, dur); }
  else text(c.tier === 0 && d.shelf.cone >= tune.coneMax ? '콘이 가득 찼어요. 먼저 손님에게 내보내세요' : `노즐이 가운데 올 때 터치! (${c.tier + 1}/3단)`, 360, 958, FS.sm, UI.ink, 'center', true);
  ctx.restore();
}
export function drawToast(d: Loose, y: number) { // 알림 한 줄: 남색 알약 + 종류 색 점. 연습(js/scenes-tutor.js)에서는 스포트라이트 위에 따로 그린다
  if (d.toast.t <= 0) return;
  const p = easeOut(d.toast.age / MOTION.base) * clamp(d.toast.t / MOTION.base, 0, 1), dot = ({ bad: UI.cherry, good: UI.mint, info: UI.brand } as Record<string, string>)[d.toast.kind] || UI.brand;
  setFont(FS.sm, true); const wide = ctx.measureText(d.toast.text).width > 620; // 긴 지문(사건의 결과)은 작은 글자 여러 줄
  const lines = wide ? wrap(d.toast.text, 620, FS.xs, true).slice(0, 3) : [d.toast.text], tw = wide ? 690 : Math.min(700, Math.max(340, ctx.measureText(d.toast.text).width + 70)), th = wide ? 20 + lines.length * 26 : 48;
  ctx.save(); ctx.globalAlpha = p; ctx.translate(0, (1 - p) * 12);
  uiPill(360 - tw / 2, y - th / 2, tw, th, 0.94); // 폭은 간판과 양옆 장식을 다 덮을 만큼 ell(360 - tw / 2 + 25, y, 7, 7, dot, null);
  lines.forEach((l, j) => text(l, 360 + (wide ? 0 : 11), y + 1 + (j - (lines.length - 1) / 2) * 26, wide ? FS.xs : FS.sm, UI.white, 'center', true));
  ctx.restore();
}
function ticketPath(x: number, y: number, w: number, h: number) { // 영수증 롤에서 뜯은 주문표: 위는 둥글고 아래는 톱니
  const r = 14, n = 8, tw = w / n;
  ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r); ctx.lineTo(x + w, y + h);
  for (let k = 0; k < n; k++) { ctx.lineTo(x + w - k * tw - tw / 2, y + h + 8); ctx.lineTo(x + w - (k + 1) * tw, y + h); }
  ctx.closePath();
}
function drawHud(d: Loose, V: Loose, peak: Loose) { // 위 표시줄(0~118)과 목표 줄(118~158)
  const sv = G.state.save, sh = shiftOf(sv);
  fillRect(0, 0, W, 118, UI.navy); // 표시줄은 늘 남색. 피크타임은 아래 상태 줄과 진행 막대의 체리색이 알린다 (표시줄째 빨개지지 않는다)
  backdrop(UI.navy, { bottom: UI.paper }); // 무대 밖 띠: 위와 양옆은 표시줄과 같은 남색, 아래는 작업 구역의 크림색이 이어진다
  if (d.practice) text(STORY.tutorial.ui.title, 18, 37, FS.sm, UI.white, 'left', true);
  else {
    const mins = sh.hour * 60 + Math.floor(d.time * tune.clockRate), clk = String(Math.floor(mins / 60) % 24).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
    const day = `${sv.week}주차 ${sv.day}일`, lab = `${sh.name}조`;
    text(day, 18, 37, FS.sm, UI.white, 'left', true);
    setFont(FS.sm, true); const x0 = 18 + ctx.measureText(day).width + 10;
    setFont(FS.xs, true); const lw = ctx.measureText(lab).width, nw = numWidth('00:00', FS.xs); // 시계 칸: 숫자는 숫자 글꼴의 폭으로 잰다
    rr(x0, 19, 34 + lw + 8 + nw + 14, 34, R.pill, rgbA(UI.white, 0.16), null);
    uiIcon('clock', x0 + 19, 36, 20, UI.white); text(lab, x0 + 34, 37, FS.xs, UI.white, 'left', true); uiNum(clk, x0 + 34 + lw + 8, 37, FS.xs, UI.white, 'left');
  }
  const sc = rating(d), gr = gradeOfDay(d, sc);
  drawStar(366, 35, 26, GRADE_COLOR[gr], -0.15); textO(gr, 366, 38, FS.sm, UI.white, UI.ink, 2);
  const sw = uiNum(Math.round(rollNum('rate', sc, MOTION.base)), 398, 37, FS.sm, UI.white, 'left'); setFont(FS.sm, true); text('점', 398 + sw + 3, 37, FS.sm, UI.white, 'left', true);
  if (!d.practice) { // 연습에서는 매출 칸과 일시정지 자리에 '건너뛰기'가 온다 (js/scenes-tutor.js)
    // 매출 칸: 오른쪽 끝은 일시정지 앞(608)에 붙고, 폭은 숫자에 맞춰 왼쪽으로 자란다. 점수 글자와 8px 안으로 붙으면 숫자를 줄인다
    const sales = rollNum('sales', d.income + d.tips, 0.5), scoreEnd = 398 + sw + 3 + ctx.measureText('점').width;
    const right = 608, pad = 42, maxNum = right - 16 - (scoreEnd + 8) - pad, nwS = Math.min(numWidth(sales, FS.sm), maxNum), pw = Math.max(Math.min(140, right - scoreEnd - 8), pad + nwS + 16);
    at(right - pw / 2, 36, popScale(fxClock - V.pill, MOTION.pop, 0.08), () => { rr(-pw / 2, -22, pw, 44, R.pill, UI.card, null); drawCoin(-pw / 2 + 21, 0, 13); uiNum(sales, pw / 2 - 16, 1, FS.sm, UI.ink, 'right', maxNum); });
    uiIconBtn('pause', 620, 6, 88, 56, 'pause', 'primary', { now: true });
  }
  staminaRow(26, 93, sv.stamina, 0.8);
  // 하루 진행 막대: 지난 구간은 브랜드색, 피크 구간은 체리색, 지금 위치에 버니
  const bx = 166, bw = 538, px = (v: Loose) => bx + bw * clamp(v / d.len, 0, 1);
  rr(bx, 86, bw, 14, R.pill, 'rgba(10,16,28,0.4)', null);
  [tune.peak1Start, TT(d).peak2Start].forEach(s => rr(px(s), 86, px(s + d.peakLen) - px(s), 14, R.pill, UI.cherry, null));
  rr(bx, 86, Math.max(14, px(d.time) - bx), 14, R.pill, UI.brand, null);
  drawBunny(px(d.time), 91, 0.34);
  // 목표 줄: 지금 할 일 하나를 크게, 오른쪽에 오늘의 목표
  fillRect(0, 118, W, 40, peak ? UI.cherryL : UI.paper); fillRect(0, 156.5, W, 1.5, UI.line);
  const p1 = tune.peak1Start, p2 = TT(d).peak2Start, tm = d.time;
  const now = d.practice ? STORY.tutorial.ui.now.replace(/^지금:\s*/, '') : peak ? '피크타임 버티기!' : tm < p1 ? `피크타임까지 ${Math.ceil(p1 - tm)}초` : tm < p2 ? `피크타임까지 ${Math.ceil(p2 - tm)}초` : tm < d.len ? `마감까지 ${Math.ceil(d.len - tm)}초` : '남은 손님 응대하기';
  uiIcon('clock', 30, 138, 24, peak ? UI.cherry : UI.ink2); text(now, 50, 139, FS.lg, peak ? UI.cherryD : UI.ink, 'left', true);
  if (!d.practice) {
    let x = 708;
    x -= uiTag(x, 138, '오늘 A 이상', UI.mintL, UI.mintD, { align: 'right', size: FS.xs }) + 8;
    if (d.lost > 0) x -= uiTag(x, 138, `클레임 ${d.lost}`, UI.cherry, UI.white, { align: 'right', size: FS.xs }) + 8;
    // 오늘의 목표와 하루짜리 사건 이름: 왼쪽 글자와 12px 안으로 붙으면 사건 이름 → 목표 순으로 뺀다
    setFont(FS.lg, true); const left = 50 + ctx.measureText(now).width + 12, g = goalNow(d), P = GU().play;
    const tagW = (s: string, icon: boolean) => { setFont(FS.xs, true); return Math.ceil(ctx.measureText(s).width) + 28 + (icon ? 26 : 0); };
    if (g) { const lab = g.done ? (g.def.max !== undefined ? P.goalMax : P.goalDone) : g.def.max !== undefined ? P.goalMax : fmt(P.goal, { now: Math.min(g.now, g.need), need: g.need }), ok = g.done; if (x - tagW(lab, ok) >= left) x -= uiTag(x, 138, lab, UI.mintL, UI.mintD, { align: 'right', size: FS.xs, icon: ok ? 'check' : undefined }) + 8; }
    if (d.incHud && x - tagW(d.incHud, false) >= left) uiTag(x, 138, d.incHud, UI.skyL, UI.sky, { align: 'right', size: FS.xs });
  }
}
const CAT_TAG: Record<string, string[]> = { weather: [UI.skyL, UI.sky], promo: [UI.skyL, UI.sky], equipment: [UI.cherryL, UI.cherryD], stock: [UI.cherryL, UI.cherryD] };
/** 영업 중 사건의 창: 뒤를 가리고 카드가 제자리에서 커지며 뜬다. 영업은 멈춰 있다(shop/day.ts 의 updateDay). 선택지는 1·2·3. */
function drawIncident(d: Loose) {
  const m = d.modal, def = incDef(m.id); if (!def) return;
  const info = incInfo(def.id), p = easeOut(m.age / MOTION.base), cc = CAT_TAG[def.category] || [UI.paper2, UI.ink2], line1 = d.partner ? incSay(def.id, 'say', d.partner) : null;
  uiScrim(p); zone('dlg_bg', 0, 0, W, H);
  popIn(p, 360, 610);
  uiCard(60, 330, 600, 560);
  uiTag(92, 372, INCIDENTS.categories[def.category] || '', cc[0], cc[1]);
  wrap(info.title, 536, FS.lg, true).slice(0, 1).forEach(l => text(l, 92, 416, FS.lg, UI.ink, 'left', true));
  wrap(info.notice, 536, FS.xs).slice(0, 4).forEach((l, j) => text(l, 92, 458 + j * 25, FS.xs, UI.ink2, 'left'));
  if (d.partner && line1) {
    drawPortrait(d.partner, 'work', 92, 556, 84, 66, null, { shadow: 0, r: R.md });
    wrap(line1, 440, FS.xs).slice(0, 2).forEach((l, j, a) => text(l, 190, 590 + (j - (a.length - 1) / 2) * 26, FS.xs, UI.ink, 'left', true));
  }
  m.choices.forEach((cid: string, j: number) => uiBtn('inc' + j, 100, 640 + j * 82, 520, 70, info.choice(cid).label, 'ghost', { size: FS.md, now: true }));
  popEnd();
}
export function drawPlay() {
  const d = G.state.d, sv = G.state.save, sh = shiftOf(sv), peak = inPeak(d), cr = STORY.crew[d.partner] || null, t = G.state.t, V = playView(d), P = GU().play;
  const sT = G.scene === 'pause' ? 9 : G.state.sceneT; // 일시정지 화면 뒤에서는 등장 연출을 다시 틀지 않는다
  const mk = motionK();
  playFeedback(d, V);
  drawStore(sh.sky, 158, 470, t, peak);
  // 떠나는 손님
  d.ghosts.forEach((gh: Loose) => {
    const k = Math.min(1, gh.t / 0.45); ctx.globalAlpha = 1 - k;
    if (gh.delivery) { drawChibiLive(d.rider, gh.x - 14 - k * 140, 462, 124, { work: true }); drawItem('bag', gh.x + 46 - k * 140, 432, 0.6); }
    else drawCustomer(gh.look, gh.x, 498 + easeOut(k) * 70 - Math.sin(k * Math.PI) * 26 * mk, 'happy', 0.86);
    ctx.globalAlpha = 1;
  });
  // 손님과 주문표
  d.orders.forEach((o: Loose, i: Loose) => {
    if (!o) return;
    const fr = o.pat / o.patMax, low = fr <= 0.28, mood = fr > 0.6 ? 'happy' : low ? 'angry' : 'ok', e = o.enter, a = clamp(e * 1.5, 0, 1);
    const x = SLOT_X(i) + (low ? Math.sin(t * 34) * 2 : 0), bob = Math.sin(t * 2.2 + i * 1.7) * 2, rdy = e >= 1 && ready(d, o);
    if (o.delivery) { const ry = (1 - easeOut(e)) * 60 + bob; drawChibiLive(d.rider, x - 14, 462 + ry, 124, { phase: i }); drawItem('bag', x + 46, 432 + ry, 0.6); }
    else drawCustomer(o.look, x, 498 + (1 - easeOut(e)) * 110 + bob, mood, 0.86 * (1 + tune.custArrive * mk * Math.sin(Math.PI * clamp(e, 0, 1)))); // 들어서며 살짝 커졌다 제자리로
    const ty = 172 + (1 - easeOut(e)) * -40;
    ctx.globalAlpha = a;
    ctx.save(); ctx.translate(0, 5); ticketPath(x - 80, ty, 160, 108); ctx.fillStyle = UI.shadow; ctx.fill(); ctx.restore();
    ticketPath(x - 80, ty, 160, 108); ctx.fillStyle = UI.card; ctx.fill();
    if (o.delivery) { ctx.beginPath(); ctx.roundRect(x - 80, ty, 160, 28, [14, 14, 0, 0]); ctx.fillStyle = UI.mint; ctx.fill(); text('배달', x, ty + 15, FS.xs, UI.white, 'center', true); }
    else if (o.big) { ctx.beginPath(); ctx.roundRect(x - 80, ty, 160, 28, [14, 14, 0, 0]); ctx.fillStyle = UI.brand; ctx.fill(); text(P.group, x, ty + 15, FS.xs, UI.ink, 'center', true); }
    else fillRect(x - 62, ty + 15, 124, 2, UI.line);
    ticketPath(x - 80, ty, 160, 108); ctx.strokeStyle = rdy ? UI.mint : UI.line; ctx.lineWidth = rdy ? 3 : 1.5; ctx.lineJoin = 'round'; ctx.stroke();
    const n = o.items.length, sp = n > 4 ? 30 : n > 3 ? 37 : 46, sc = n > 4 ? 0.36 : n > 3 ? 0.42 : 0.52, iy = ty + (o.delivery || o.big ? 58 : 50);
    o.items.forEach((it: Loose, k: Loose) => {
      const ix = x + (k - (n - 1) / 2) * sp;
      ctx.globalAlpha = it.done ? 0.3 * a : a; drawItem(it.id, ix, iy, sc); ctx.globalAlpha = a;
      if (it.done) { ell(ix, iy, 13, 13, UI.mint, null); uiIcon('check', ix, iy, 16, UI.white); }
    });
    uiBar(x - 68, ty + 86, 136, 12, fr, fr > 0.6 ? UI.mint : low ? UI.cherry : UI.brand);
    if (rdy && !o.delivery) uiTag(x, ty + 9 - Math.abs(Math.sin(t * 5)) * 5, '터치!', UI.mint, UI.white, { align: 'center', size: FS.xs }); // 지금 눌러야 하는 것
    ctx.globalAlpha = 1;
    zone('slot' + i, x - 86, 168, 172, 300);
  });
  // 손님의 한마디
  const sayBubble = (txt: Loose, x: number, y: number, a: Loose) => {
    const lines = wrap(txt, 250, FS.xs, true).slice(0, 2); setFont(FS.xs, true);
    const tw = Math.max(...lines.map(l => ctx.measureText(l).width)) + 32, bx = clamp(x, tw / 2 + 8, W - tw / 2 - 8), bh = lines.length * 26 + 16;
    ctx.globalAlpha = a; uiCard(bx - tw / 2, y - bh / 2, tw, bh, { r: R.md, shadow: SHADOW.ySm });
    lines.forEach((l, j) => text(l, bx, y + (j - (lines.length - 1) / 2) * 26, FS.xs, UI.ink, 'center', true)); ctx.globalAlpha = 1;
  };
  d.orders.forEach((o: Loose, i: Loose) => { if (o && o.say) sayBubble(o.say.text, SLOT_X(i), 322, clamp(o.say.t * 2, 0, 1)); });
  d.ghosts.forEach((gh: Loose) => { if (gh.word) sayBubble(gh.word, gh.x, 330 - gh.t * 24, clamp((1.6 - gh.t) * 2, 0, 1)); });
  // 카운터와 간판
  fillRect(0, 462, W, 88, C.wood); fillRect(0, 462, W, 12, '#ffc98a'); fillRect(0, 474, W, 2, C.woodD); fillRect(0, 546, W, 4, C.woodD);
  rr(254, 490, 212, 44, R.pill, UI.card, null); text('GOLDEN BUN', 360, 513, FS.sm, UI.cherryD, 'center', true);
  drawBunny(226, 518, 0.4); drawBunny(494, 518, 0.4);
  if (d.partner && !(d.away > 0)) drawChibiLive(d.partner, 664, 548, tune.playChibiH, { work: !!d.ptask, hop: d.bubble.t > 0 ? Math.abs(Math.sin(t * 9)) * 0.6 : 0 }); // 카운터 안쪽에 선 파트너 (넷째 자리 손님을 가리지 않는 키)
  if (d.partner && d.spec && !d.practice) { // 특기: 치비가 버튼이다 (키 J). 넷째 손님 자리의 누름 영역과 겹치지 않게 y 470 부터
    zone('spec', 612, 470, 104, 86);
    if (d.spec.t > 0) { uiBar(620, 534, 88, 10, d.spec.t / Math.max(0.01, d.spec.max), UI.brand, { back: UI.card }); uiIcon('bolt', 608, 539, 20, UI.brandD); }
    else if (d.spec.left > 0 && !(d.away > 0)) uiTag(664, 484 + Math.sin(t * 2.4) * 3 * mk, d.spec.left > 1 ? fmt(P.specN, { n: d.spec.left }) : P.spec, UI.brand, UI.ink, { icon: 'bolt', align: 'center' });
  }
  if (d.pk && d.pk.serveAll && d.orders.filter((o: Loose) => o && !o.delivery && o.enter >= 1 && ready(d, o)).length >= 2) uiBtn('serveall', 12, 484, 150, 52, P.serveAll, 'ghost', { size: FS.xs, now: true }); // 숙련 편의: 한 번에 내기
  // 완성 선반
  fillRect(0, 550, W, 92, UI.card);
  uiTag(14, 596, '완성', UI.paper2, UI.ink2, { size: FS.xs }); fillRect(88, 568, 1.5, 56, UI.line);
  ITEMS.filter(itemOpen).forEach(id => {
    const x = shelfPos(id), n = d.shelf[id], k = 1 + 0.25 * clamp((d.pop[id] || 0) / MOTION.pop, 0, 1);
    ctx.globalAlpha = n ? 1 : 0.28; drawItem(id, x, 592, 0.7 * (n ? k : 1)); ctx.globalAlpha = 1;
    ell(x + 34, 616, 15, 15, n ? UI.cherry : UI.ink3, null); uiNum(n, x + 34, 617, FS.xs, UI.white, 'center', 26);
  });
  // 파트너 줄
  fillRect(0, 642, W, 110, UI.card); fillRect(0, 642, W, 1.5, UI.line);
  if (!cr) { // 혼자 근무: 파트너 줄에는 안내만
    drawBunny(74, 700, 0.6); text(P.solo, 150, 684, FS.md, UI.ink, 'left', true); text(P.soloSub, 150, 716, FS.xs, UI.ink2, 'left');
  } else {
  zone('help', 8, 646, 312, 102);
  if (d.away > 0) ctx.globalAlpha = 0.4;
  drawPortrait(d.partner, d.shake > 0 ? 'annoyed' : peak ? 'flustered' : d.bubble.t > 0 ? 'happy' : 'work', 12, 650, 124, 96, null, { shadow: 0, r: R.md, zoom: 1.0 });
  ctx.globalAlpha = 1;
  text(cr.name, 150, 667, FS.md, UI.ink, 'left', true); setFont(FS.md, true); relMark(relIdx(sv.aff[d.partner]), 150 + ctx.measureText(cr.name).width + 20, 666, FS.sm);
  text(d.practice ? STORY.tutorial.ui.role : d.away > 0 ? fmt(P.away, { name: cr.name }).replace(cr.name + ' ', '') + ` ${Math.ceil(d.away)}초` : d.ptask ? `${JOB_NAMES[d.ptask.id]} 준비 중` : cr.station.split(' · ')[0], 150, 695, FS.xs, d.away > 0 ? UI.cherryD : UI.ink2, 'left');
  if (d.help >= 1 && !(d.away > 0)) { // 다 찬 도움 게이지는 버튼이 된다 (살짝 숨쉰다)
    const k = 1 + 0.03 * Math.sin(t * 5);
    ctx.save(); ctx.translate(233, 727); ctx.scale(k, k); ctx.translate(-233, -727);
    uiBtn('help', 146, 706, 174, 40, '도와줘요!', 'pink', { size: FS.sm, icon: 'heart', now: true, zone: false });
    ctx.restore();
  } else { uiIcon('heart', 162, 728, 22, UI.pink); uiBar(180, 721, 134, 14, d.help, UI.pink, { back: UI.pinkL }); }
  }
  if (d.chat) { // 잡담: 질문과 대답 두 개
    const c = d.chat;
    enter(easeOut(c.age / MOTION.base));
    uiCard(326, 646, 386, 102, { r: R.md, fill: UI.pinkL, stroke: false, shadow: false });
    text(c.q, 519, 663, FS.xs, UI.ink, 'center', true); uiBar(346, 678, 346, 6, c.t / TT(d).chatTime, UI.pink, { back: UI.white });
    c.a.forEach((o: Loose, j: Loose) => zone('chat' + j, 326 + j * 193, 646, 193, 106)); // 누르는 영역은 카드의 절반씩(84 이상)
    c.a.forEach((o: Loose, j: Loose) => uiBtn('chat' + j, 334 + j * 188, 690, 182, 48, o[0], 'ghost', { size: FS.xs, r: R.md, now: true, zone: false }));
    enterEnd();
  } else if (d.bubble.t > 0) {
    enter(easeOut(d.bubble.age / MOTION.base));
    uiCard(332, 652, 374, 88, { r: R.md }); poly([334, 688, 318, 697, 334, 706], UI.card, null); line(333, 688, 318, 697, UI.line, 1.5); line(318, 697, 333, 706, UI.line, 1.5);
    let lines = wrap(d.bubble.text, 344, FS.sm, true), size = 22;
    if (lines.length > 3) { size = 20; lines = wrap(d.bubble.text, 344, FS.xs, true).slice(0, 3); }
    lines.forEach((l, j) => text(l, 519, 697 + (j - (lines.length - 1) / 2) * 26, size, UI.ink, 'center', true));
    enterEnd();
  }
  // 작업 구역
  fillRect(0, 752, W, H - 752, UI.paper); fillRect(0, 752, W, 1.5, UI.line);
  if (d.popup !== popSeen) { if (popSeen && !d.popup && G.scene === 'play') { popGone.kind = popSeen; popGone.t0 = fxClock; } popSeen = d.popup; }
  const opening = !!d.popup && d.popT < 1; // 팝업이 올라오는 동안: 뒤의 조작 카드는 팝업이 덮을 때까지 그대로 보인다 (눌리지는 않는다)
  if (!d.popup || opening) {
    if (opening) zoneMute(true);
    const needs = BURGERS.reduce((s, id) => s + Math.max(0, demand(d, id) - d.shelf[id]), 0), tin = (i: Loose) => easeOut((sT - 0.08 - i * tune.uiGap) / tune.uiIn);
    if (needs !== V.needs) { if (needs > V.needs) V.needsT = fxClock; V.needs = needs; }
    enter(tin(0));
    btn('open_burger', 20, 768, 446, 242, UI.card, null, () => {
      uiTag(34, 800, '버거 조립대', UI.brand, UI.ink, { size: FS.xs });
      drawPlate(150, 968, 100);
      if (d.stack.length) drawStack(d, 150, 966, 0.8); else drawItem('burger', 150, 914, 1.25);
      text('조립', 340, 882, FS.sm, UI.ink, 'center', true);
      const nx = hasGear(d, 'nextIngredient') && (d.stack.length || needs) ? buildNext(d).next : null; // 메모 수첩: 조립대를 닫아도 다음 재료를 알려 준다
      if (nx) uiTag(340, 838, fmt(P.nextIng, { name: nx === 'bun' ? (d.stack.length ? P.bunTop : P.bunOn) : ingName(nx) }), UI.brandL, UI.ink, { align: 'center', size: FS.xs });
      uiTag(340, 920, `패티 ${d.patty}장`, UI.paper2, UI.ink2, { align: 'center', size: FS.xs });
      if (needs) at(340, 966, popScale(fxClock - V.needsT, MOTION.pop, 0.14), () => uiTag(0, 0, `${needs}개 필요!`, UI.cherry, UI.white, { align: 'center', size: FS.sm }));
    }, { r: R.lg, stroke: UI.line, lw: LW.hair });
    enterEnd();
    [['grill', 480, 768, '그릴', UI.cherry, 'patty', 'grill'], ['fry', 20, 1026, '프라이어', UI.brand, 'fries', 'fry'], ['drink', 250, 1026, '음료', UI.mint, 'drink', 'drink'], ['open_cone', 480, 1026, '콘 기계', UI.pink, 'cone', 'cone']]
      .forEach(([id, x, y, label, c, icon, key]: Loose, i) => { enter(tin(i + 1)); stationTile(id, x, y, 220, 242, label, c, icon, stationState(d, key)); enterEnd(); });
    if (opening) zoneMute(false);
  }
  if (d.popup === 'burger') drawBurgerPopup(d);
  else if (d.popup === 'cone') drawConePopup(d);
  const goneAge = fxClock - popGone.t0;
  if (!d.popup && popGone.kind && goneAge < MOTION.fast && mk && G.scene !== 'pause') { // 닫히는 팝업: 구역 위로 내려가며 사라진다
    const oy = Math.pow(goneAge / MOTION.fast, 2) * POPUP_H;
    zoneMute(true); if (popGone.kind === 'burger') drawBurgerPopup(d, oy); else drawConePopup(d, oy); zoneMute(false);
  }
  drawHud(d, V, peak);
  // 알림
  if (!d.practice) drawToast(d, 506); // 카운터 띠 위: 파트너 줄(말풍선, 도움 막대, 잡담 대답)과 작업 구역을 가리지 않는다. 연습과 같은 자리
  // 완벽 도장, 연속 제공, 떠난 손님 자리
  if (V.stamp) { drawStamp('완벽!', V.stamp.x, V.stamp.y, UI.brand, fxClock - V.stamp.t0, tune.fxStamp); if (fxClock - V.stamp.t0 >= tune.fxStamp) V.stamp = null; }
  if (V.streakShow) {
    const s = V.streakShow, age = fxClock - s.t0;
    if (age >= 1.1) V.streakShow = null;
    else { ctx.globalAlpha = clamp((1.1 - age) / MOTION.base, 0, 1); at(s.x, 318 - easeOut(age / MOTION.pop) * 10, popScale(age, MOTION.pop, 0.2), () => uiTag(0, 0, `연속 ${s.n}!`, UI.brand, UI.ink, { align: 'center', size: FS.sm })); ctx.globalAlpha = 1; }
  }
  V.angry = V.angry.filter((m: Loose) => fxClock - m.t0 < 0.9);
  V.angry.forEach((m: Loose) => drawAnger(m.x + 44, 340, fxClock - m.t0));
  if (d.modal) drawIncident(d);
  // 첫날 손 안내: 다음에 누를 곳
  // 팝업이 움직이는 동안과 일시정지 뒤에서는 띄우지 않는다. 딱지는 대상 칸 안쪽 위 오른쪽에 붙인다 (위의 다른 버튼을 가리지 않는다)
  const h = G.scene === 'pause' || opening || (!d.popup && popGone.kind && goneAge < MOTION.fast) ? null : hintFor(d);
  if (h && G.zoneRects[h]) {
    const [x, y, w, hh2] = G.zoneRects[h], k = 5 + Math.sin(t * 6) * 3, slot = hh2 < 200 || y < 600, lx = slot ? clamp(x + w / 2, 60, W - 60) : x + w - 52, ly = slot ? Math.max(190, y - 20 - k) : y + 26;
    ctx.beginPath(); ctx.roundRect(x - k, y - k, w + k * 2, hh2 + k * 2, R.lg); ctx.strokeStyle = UI.cherry; ctx.lineWidth = LW.bold; ctx.stroke();
    uiTag(lx, ly, '여기!', UI.cherry, UI.white, { align: 'center', size: FS.sm });
  }
}
