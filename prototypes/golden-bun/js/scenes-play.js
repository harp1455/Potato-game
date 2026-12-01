// PROTOTYPE - NOT FOR PRODUCTION
// Question: 파트너 크루와 함께 피크타임을 넘기는 영업 루프가 3일 동안 재미있는가?
// Date: 2026-11-25
// 장면: 영업 화면과 그 그림
'use strict';
scenes.play = {
  keys: { KeyB: 'open_burger', KeyF: 'open_cone', KeyA: 'grill', KeyS: 'fry', KeyD: 'drink', KeyQ: 'ing_bun', KeyW: 'ing_patty', KeyE: 'ing_cheese',
    KeyR: 'ing_pickle', KeyT: 'ing_gold', KeyY: 'ing_ketchup', KeyG: 'trash', KeyX: 'close', KeyV: 'peek', KeyH: 'help', KeyU: 'ing_special', KeyZ: 'chat0', KeyC: 'chat1', Space: 'conedrop',
    Digit1: 'slot0', Digit2: 'slot1', Digit3: 'slot2', Digit4: 'slot3', KeyP: 'pause', Escape: 'esc' },
  act(id) {
    const d = state.d;
    if (id === 'pause' || (id === 'esc' && !d.popup)) { scene = 'pause'; return; }
    if (id === 'esc' || id === 'close') { d.popup = null; return; }
    if (id.startsWith('slot')) serve(d, Number(id[4]));
    else if (id === 'open_burger') openPopup(d, 'burger');
    else if (id === 'open_cone') openPopup(d, 'cone');
    else if (id === 'conedrop') { if (d.popup === 'cone') coneDrop(d); }
    else if (id === 'peek') { d.peek = tune.recipePeek; sfx.tap(); }
    else if (id === 'help') doHelp(d, false);
    else if (id === 'chat0' || id === 'chat1') {
      if (!d.chat) return;
      const [, aff, reply] = d.chat.a[Number(id[4])];
      state.save.aff[d.partner] += aff; d.bubble = { text: reply, t: 4, age: 0 }; d.chat = null;
      burst('heart', 62, 690, 3 + aff * 2, { g: -120, up: 140 }); floatText(`호감도 +${aff}`, 200, 640, C.pink); sfx.choice();
    }
    else if (id === 'trash') tapIngredient(d, 'trash');
    else if (id.startsWith('ing_')) { if (d.popup !== 'burger') { d.popup = 'burger'; d.popT = 0; } tapIngredient(d, id.slice(4)); }
    else tapStation(d, id);
  },
  update(dt) { updateDay(state.d, dt); },
  draw() { drawPlay(); },
};

// ---- 영업 화면 ------------------------------------------------------------------------------
function stationTile(id, x, y, w, h, label, color, icon, st) { // st: { status, prog, pc, theirs, locked, alert, busy, dark }
  const t = state.t, off = st.theirs || st.locked, jx = st.alert ? Math.sin(t * 40) * 3 : 0;
  ctx.save(); ctx.translate(jx, 0);
  btn(id, x, y, w, h, off ? '#e8ecf0' : C.white, off ? '#d6dde4' : C.steel, () => {
    panel(x + 12, y + 12, w - 24, 40, 14, color, color, { shadow: 0 }); textO(label, x + w / 2, y + 33, 24, C.white, C.ink, 5);
    ctx.globalAlpha = off ? 0.4 : 1;
    const bob = st.busy ? Math.sin(t * 10) * 3 : 0;
    if (st.dark) ctx.filter = 'brightness(0.35)';
    if (icon) drawItem(icon, x + w / 2 + (st.theirs ? 56 : 0), y + 112 + bob + (st.theirs ? 22 : 0), st.theirs ? 0.6 : 1.05);
    ctx.filter = 'none'; ctx.globalAlpha = 1;
    if (st.theirs) drawChibi(state.d.partner, x + w / 2 - 22, y + 158 - Math.abs(bob), 98); // 맡은 구역에서 일하는 파트너
    if (st.prog >= 0) bar(x + 18, y + h - 76, w - 36, 20, st.prog, st.pc || C.green);
    const lines = wrap(st.status, w - 20, 20, true);
    lines.forEach((l, j) => text(l, x + w / 2, y + h - 30 + (j - (lines.length - 1) / 2) * 22, 20, st.alert ? C.cherryD : off ? C.ink2 : C.ink, 'center', true));
  }, { r: 22 });
  if (st.alert) { ctx.beginPath(); ctx.roundRect(x - 3, y - 3, w + 6, h + 6, 24); ctx.strokeStyle = C.cherry; ctx.lineWidth = 5; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 12); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
function stationState(d, id) {
  const cr = STORY.crew[d.partner], job = { grill: 'patty', fry: 'fries', drink: 'drink', cone: 'cone' }[id], theirs = runs(d, job);
  if (id === 'cone' && !isOpen('cone')) return { status: `${tune.dayCone}일차 오픈`, prog: -1, locked: true };
  if (theirs) return { status: `${cr.name} 담당`, prog: d.ptask && d.ptask.id === job ? 1 - d.ptask.t / d.ptask.max : -1, theirs: true, busy: !!(d.ptask && d.ptask.id === job) };
  if (id === 'grill') return d.grill > 0 ? { status: '굽는 중…', prog: 1 - d.grill / (tune.grillTime * d.slow), busy: true } : { status: `패티 ${d.patty}장 · 굽기`, prog: -1 };
  if (id === 'fry') {
    const f = d.fry;
    if (f.s === 'cook') return { status: '튀기는 중…', prog: 1 - f.t / (tune.fryTime * d.slow), busy: true };
    if (f.s === 'done') { const hot = tune.fryBurn - f.t <= tune.fryPerfect; return { status: hot ? '지금이 딱!' : '어서 건지세요!', prog: f.t / tune.fryBurn, pc: hot ? C.green : C.cherry, alert: true }; }
    if (f.s === 'burnt') return { status: '탔어요. 비우기', prog: -1, dark: true };
    return { status: '터치해서 튀기기', prog: -1 };
  }
  if (id === 'drink') return d.drink > 0 ? { status: '따르는 중…', prog: 1 - d.drink / (tune.drinkTime * d.slow), busy: true } : { status: '터치해서 따르기', prog: -1 };
  return { status: '터치해서 뽑기', prog: -1 };
}
function chip(id, x, y, icon, st, badge) { // 조립대 안에서 쓰는 작은 구역 버튼
  const off = st.theirs || st.locked;
  btn(id, x, y, 84, 52, st.alert ? '#ffd9de' : off ? '#e8ecf0' : C.white, st.alert ? '#ffb3bd' : off ? '#d6dde4' : C.steel, () => {
    ctx.globalAlpha = off ? 0.45 : 1; if (st.dark) ctx.filter = 'brightness(0.35)';
    drawItem(icon, x + 26, y + 26, 0.42); ctx.filter = 'none'; ctx.globalAlpha = 1;
    if (st.prog >= 0) bar(x + 46, y + 20, 30, 12, st.prog, st.pc || C.green);
    else if (badge !== undefined) text(String(badge), x + 62, y + 27, 20, C.ink, 'center', true);
  }, { r: 14, shadow: 4 });
}
function drawStack(d, cx, base, s) { // 조립 중인 버거
  let y = base;
  d.stack.forEach((p, k) => {
    const dy = (1 - easeOut(p.age / 0.18)) * -80 * s, w = 150 * s;
    if (p.id === 'bun' && k === 0) { rr(cx - w / 2, y - 22 * s + dy, w, 22 * s, 9 * s, C.bunL); y -= 22 * s; }
    else if (p.id === 'patty') { rr(cx - w / 2 - 4, y - 22 * s + dy, w + 8, 22 * s, 9 * s, C.patty); y -= 22 * s; }
    else if (p.id === 'cheese') { poly([cx - w / 2 - 8, y + dy, cx + w / 2 + 8, y + dy, cx + w / 2 - 6, y - 12 * s + dy, cx - w / 2 + 6, y - 12 * s + dy], C.cheese); y -= 11 * s; }
    else if (p.id === 'pickle') { for (let i = -1; i <= 1; i++) ell(cx + i * 44 * s, y - 6 * s + dy, 22 * s, 8 * s, C.pickle, C.ink, 3); y -= 11 * s; }
    else if (p.id === 'special') {
      const k = curSeason ? curSeason.special : 'chicken';
      if (k === 'chicken') { rr(cx - w / 2 - 6, y - 24 * s + dy, w + 12, 24 * s, 11 * s, '#e39a2e'); y -= 24 * s; }
      else if (k === 'egg') { ell(cx, y - 8 * s + dy, w / 2 + 4, 10 * s, C.white); ell(cx + 10, y - 11 * s + dy, 18 * s, 7 * s, C.sun, C.ink, 3); y -= 14 * s; }
      else if (k === 'bulgogi') { rr(cx - w / 2 + 6, y - 9 * s + dy, w - 12, 9 * s, 4 * s, '#7a3b1e', C.ink, 3); y -= 8 * s; }
      else { for (let i = -1; i <= 1; i++) ell(cx + i * 44 * s, y - 6 * s + dy, 20 * s, 8 * s, '#3f9d3a', C.ink, 3); y -= 11 * s; }
    }
    else { rr(cx - w / 2 + 6, y - 9 * s + dy, w - 12, 9 * s, 4 * s, p.id === 'gold' ? C.gold : C.ketchup, C.ink, 3); y -= 8 * s; }
  });
  return y;
}
function closeBtn() { btn('close', 620, 774, 76, 52, C.cherry, C.cherryD, () => { line(646, 788, 670, 812, C.white, 6); line(670, 788, 646, 812, C.white, 6); }, { r: 14, shadow: 4 }); }
function drawBurgerPopup(d) {
  const sv = state.save, p = easeBack(d.popT), oy = (1 - p) * 540, t = state.t;
  ctx.save(); ctx.translate(0, oy);
  panel(8, 764, 704, 510, 30, C.sunD, C.sunD);
  textO('버거 조립대', 30, 800, 28, C.white, C.ink, 6, 'left');
  chip('grill', 236, 774, 'patty', stationState(d, 'grill'), d.patty);
  chip('fry', 328, 774, 'fries', stationState(d, 'fry'), d.shelf.fries);
  chip('drink', 420, 774, 'drink', stationState(d, 'drink'), d.shelf.drink);
  closeBtn();
  // 쌓는 곳
  const sx = d.shake > 0 ? Math.sin(t * 60) * 6 : 0;
  panel(24, 838, 216, 214, 22, C.white, C.white, { shadow: 4 });
  ell(132 + sx, 1030, 92, 12, C.steelD);
  if (d.stack.length) drawStack(d, 132 + sx, 1024, 0.84);
  else text('번부터 깔아요', 132, 940, 20, C.ink2, 'center', true);
  // 레시피: 지금 만들 수 있는 버거 전부를 늘 보여 주고, 주문이 들어온 것은 개수를 붙인다
  panel(250, 838, 446, 214, 22, C.white, C.white, { shadow: 4 });
  const rows = BURGERS.filter(itemOpen), rh = Math.min(52, 198 / rows.length), key = d.stack.map(x => x.id).join(',');
  const needOf = id => demand(d, id) - d.shelf[id], fits = id => d.stack.length > 0 && recOf(id).slice(0, d.stack.length).join(',') === key;
  const cur = rows.find(id => fits(id) && needOf(id) > 0) || rows.find(fits) || (d.stack.length ? null : rows.find(id => needOf(id) > 0));
  const SHORT = { burger: '골든번버거', burger_np: '피클 빼기', double: '더블치즈번' };
  rows.forEach((id, i) => {
    const y = 846 + rh * (i + 0.5), rec = recOf(id), need = needOf(id), pre = fits(id);
    if (id === cur) rr(256, y - rh / 2 + 3, 434, rh - 6, 12, '#fff3d6', null);
    if (need > 0) { ell(276, y, 15, 15, C.cherry, C.ink, 3); textO(String(need), 276, y + 1, 20, C.white, C.ink, 4); }
    text(SHORT[id] || itemName(id), 298, y, 20, need > 0 || id === cur ? C.ink : C.ink2, 'left', true);
    rec.forEach((ing, j) => {
      const x = 458 + j * 34;
      if (id === cur && j === d.stack.length) ell(x, y, 17, 17, '#ffe08a', C.cherry, 3);
      ctx.globalAlpha = pre && j < d.stack.length ? 0.3 : 1; drawItem(ing, x, y, 0.32); ctx.globalAlpha = 1;
    });
  });
  const dbl = isOpen('double');
  // 재료
  const ings = [['bun', d.stack.length ? '번 덮기' : '번 깔기', C.sun], ['patty', `패티 ×${d.patty}`, C.wood], ['cheese', '치즈', '#ffe680'], ['pickle', '피클', '#b5ec7f'],
    ['gold', '골든소스', '#ffd866'], ['ketchup', '케첩', '#ff8a92'], ['special', curSeason ? curSeason.specialName : '시즌 재료', '#ffc48f'], ['trash', '버리기', C.white]];
  ings.forEach(([id, label, c1], i) => {
    const x = 16 + (i % 4) * 174, y = 1064 + Math.floor(i / 4) * 104, zid = id === 'trash' ? 'trash' : 'ing_' + id;
    const off = ((id === 'cheese' || id === 'ketchup') && !dbl) || (id === 'patty' && d.patty <= 0) || (id === 'special' && !curSeason);
    btn(zid, x, y, 166, 94, off ? '#e8ecf0' : c1, c1, () => {
      ctx.globalAlpha = off ? 0.4 : 1; drawItem(id, x + 38, y + 48, 0.52); ctx.globalAlpha = 1;
      const lines = wrap(label, 92, 20, true);
      lines.forEach((l, j) => text(l, x + 114, y + 48 + (j - (lines.length - 1) / 2) * 24, 20, off ? C.ink2 : C.ink, 'center', true));
    }, { r: 18 });
  });
  ctx.restore();
}
function drawConePopup(d) {
  const p = easeBack(d.popT), oy = (1 - p) * 540, c = d.cone;
  ctx.save(); ctx.translate(0, oy);
  panel(8, 764, 704, 510, 30, '#ff86b6', '#e8588f');
  textO('아이스크림 콘', 30, 800, 28, C.white, C.ink, 6, 'left');
  textO(`보관 ${d.shelf.cone}/${tune.coneMax}`, 500, 800, 22, C.white, C.ink, 5);
  panel(24, 838, 672, 420, 24, C.white, '#fff5fa', { shadow: 4 });
  zone('conedrop', 24, 838, 672, 420);
  closeBtn();
  // 판정 구간
  fillRect(360 - tune.coneOk, 900, tune.coneOk * 2, 276, 'rgba(39,205,176,0.14)');
  fillRect(360 - tune.conePerfect, 900, tune.conePerfect * 2, 276, 'rgba(39,205,176,0.34)');
  // 기계 레일과 노즐
  panel(60, 850, 600, 34, 14, C.pink, '#ff6fa5', { shadow: 0 });
  const nx = 360 + conePos(d);
  if (!c.res) { panel(nx - 30, 870, 60, 44, 12, C.steel, C.steelD, { shadow: 3 }); poly([nx - 12, 914, nx + 12, 914, nx, 934], C.white); }
  // 콘
  poly([360 - 56, 1176, 360 + 56, 1176, 360, 1250], '#eaa860');
  line(360 - 30, 1186, 360 + 18, 1232, C.woodD, 3); line(360 + 30, 1186, 360 - 18, 1232, C.woodD, 3);
  const TY = [1160, 1116, 1078], TR = [60, 48, 34];
  c.tiers.forEach((tr, k) => {
    const a = easeOut(tr.age / 0.2), k2 = Math.min(k, 2);
    if (tr.fail) { ell(360 + tr.off + Math.sign(tr.off) * tr.age * 160, Math.min(TY[k2] + tr.age * 500, 1236), TR[k2], TR[k2] * 0.5, C.white); return; }
    const y = TY[k2] - (1 - a) * 180, sq = tr.age > 0.2 ? 1 + 0.25 * (1 - easeOut((tr.age - 0.2) / 0.15)) : 1;
    ell(360 + tr.off, y, TR[k2] * sq, TR[k2] * 0.5 / sq, C.white);
    if (k === 2 && a >= 1) poly([360 + tr.off, y - 34, 360 + tr.off + 10, y - 14, 360 + tr.off - 8, y - 12], C.white, C.ink, 3);
  });
  if (c.res) { const k = easeBack((0.9 - c.resT) / 0.25); at(360, 1000, k, () => textO(c.res === 'perfect' ? '완벽해요!' : c.res === 'ok' ? '콘 완성!' : '떨어졌어요…', 0, 0, 54, c.res === 'fail' ? C.cherry : c.res === 'perfect' ? C.sun : C.mint, C.ink, 10)); }
  else text(c.tier === 0 && d.shelf.cone >= tune.coneMax ? '콘이 가득 찼어요. 먼저 손님에게 내보내세요' : `노즐이 가운데 올 때 터치! (${c.tier + 1}/3단)`, 360, 958, 22, C.ink, 'center', true);
  ctx.restore();
}
function drawToast(d, y) { // 알림 한 줄. 연습(js/scenes-tutor.js)에서는 스포트라이트 위에 따로 그린다
  if (d.toast.t <= 0) return;
  const k = easeBack(d.toast.age / 0.2) * clamp(d.toast.t / 0.2, 0, 1), col = { bad: [C.cherry, C.cherryD], good: [C.mintD, C.mintD], info: ['#33475b', C.ink] }[d.toast.kind];
  setFont(22, true); const tw = Math.min(690, ctx.measureText(d.toast.text).width + 56);
  at(360, y, k, () => { panel(-tw / 2, -24, tw, 48, 24, col[0], col[1], { shadow: 4 }); textO(d.toast.text, 0, 1, 22, C.white, C.ink, 5); });
}
function drawPlay() {
  const d = state.d, sv = state.save, sh = shiftOf(sv), peak = inPeak(d), cr = STORY.crew[d.partner], t = state.t;
  const shx = d.shake > 0 && !d.popup ? Math.sin(t * 70) * 5 : 0;
  ctx.save(); ctx.translate(shx, 0);
  drawStore(sh.sky, 158, 470, t, peak);
  // 떠나는 손님
  d.ghosts.forEach(gh => {
    const k = Math.min(1, gh.t / 0.45); ctx.globalAlpha = 1 - k;
    if (gh.delivery) { drawChibi(d.rider, gh.x - 14 - k * 140, 462, 124); drawItem('bag', gh.x + 46 - k * 140, 432, 0.6); }
    else drawCustomer(gh.look, gh.x, 498 + easeOut(k) * 70 - Math.sin(k * Math.PI) * 26, 'happy', 0.86);
    ctx.globalAlpha = 1;
  });
  // 손님과 주문표
  d.orders.forEach((o, i) => {
    if (!o) return;
    const fr = o.pat / o.patMax, mood = fr > 0.6 ? 'happy' : fr > 0.28 ? 'ok' : 'angry', e = o.enter, a = clamp(e * 1.5, 0, 1);
    const x = 96 + i * 176 + (mood === 'angry' ? Math.sin(t * 34) * 2 : 0), bob = Math.sin(t * 2.2 + i * 1.7) * 2;
    if (o.delivery) { const ry = (1 - easeBack(e)) * 60 + bob; drawChibi(d.rider, x - 14, 462 + ry, 124); drawItem('bag', x + 46, 432 + ry, 0.6); }
    else drawCustomer(o.look, x, 498 + (1 - easeOut(e)) * 110 + bob, mood, 0.86);
    const ty = 172 + (1 - easeBack(e)) * -70;
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(26,38,52,0.25)'; ctx.beginPath(); ctx.roundRect(x - 80, ty + 6, 160, 108, 8); ctx.fill();
    const rc = [x - 80, ty, x + 80, ty, x + 80, ty + 108]; // 영수증 롤에서 뜯은 주문표
    for (let k = 0; k < 8; k++) rc.push(x + 80 - k * 20 - 10, ty + 116, x + 80 - (k + 1) * 20, ty + 108);
    poly(rc, C.white);
    if (o.delivery) { rr(x - 78, ty + 2, 156, 26, 4, C.mintD, null); text('배달', x, ty + 15, 20, C.white, 'center', true); }
    else line(x - 64, ty + 14, x + 64, ty + 14, '#dfe6ec', 3);
    const n = o.items.length, sp = n > 3 ? 37 : 46, sc = n > 3 ? 0.42 : 0.52, iy = ty + (o.delivery ? 58 : 50);
    o.items.forEach((it, k) => {
      const ix = x + (k - (n - 1) / 2) * sp;
      ctx.globalAlpha = it.done ? 0.3 * a : a; drawItem(it.id, ix, iy, sc); ctx.globalAlpha = a;
      if (it.done) poly([ix - 12, iy, ix - 3, iy + 10, ix + 14, iy - 12], null, C.green, 6, false);
    });
    bar(x - 68, ty + 84, 136, 16, fr, fr > 0.6 ? C.green : fr > 0.28 ? C.sunD : C.cherry);
    ctx.globalAlpha = 1;
    zone('slot' + i, x - 86, 168, 172, 300);
  });
  // 손님의 한마디
  const sayBubble = (txt, x, y, a) => {
    const lines = wrap(txt, 250, 20, true).slice(0, 2); setFont(20, true);
    const tw = Math.max(...lines.map(l => ctx.measureText(l).width)) + 32, bx = clamp(x, tw / 2 + 8, W - tw / 2 - 8), bh = lines.length * 26 + 16;
    ctx.globalAlpha = a; panel(bx - tw / 2, y - bh / 2, tw, bh, 16, C.white, C.white, { shadow: 3, lip: false });
    lines.forEach((l, j) => text(l, bx, y + (j - (lines.length - 1) / 2) * 26, 20, C.ink, 'center', true)); ctx.globalAlpha = 1;
  };
  d.orders.forEach((o, i) => { if (o && o.say) sayBubble(o.say.text, 96 + i * 176, 322, clamp(o.say.t * 2, 0, 1)); });
  d.ghosts.forEach(gh => { if (gh.word) sayBubble(gh.word, gh.x, 330 - gh.t * 24, clamp((1.6 - gh.t) * 2, 0, 1)); });
  // 카운터와 간판
  panel(-6, 462, W + 12, 88, 0, C.wood, C.woodD, { shadow: 0 }); fillRect(-6, 462, W + 12, 14, '#ffc98a'); line(-6, 476, W + 6, 476, C.ink, 4);
  panel(250, 488, 220, 48, 14, C.white, C.paper, { shadow: 3 }); text('GOLDEN BUN', 360, 513, 22, C.cherryD, 'center', true);
  drawBunny(224, 520, 0.42); drawBunny(496, 520, 0.42);
  drawChibi(d.partner, 648, 552 - (d.bubble.t > 0 ? Math.abs(Math.sin(t * 9)) * 7 : 0), 104); // 카운터에 선 파트너
  // 완성 선반
  panel(-6, 550, W + 12, 92, 0, '#f4f6fc', C.steel, { shadow: 0, lip: false });
  text('완성', 42, 596, 22, C.ink, 'center', true);
  const shown = ITEMS.filter(itemOpen), gap = Math.min(122, 600 / shown.length);
  shown.forEach((id, i) => {
    const x = 120 + i * gap, n = d.shelf[id], k = 1 + 0.5 * clamp((d.pop[id] || 0) / 0.3, 0, 1);
    ctx.globalAlpha = n ? 1 : 0.28; drawItem(id, x, 592, 0.7 * (n ? k : 1)); ctx.globalAlpha = 1;
    ell(x + 38, 614, 17, 17, n ? C.cherry : '#8b98a5', C.ink, 3); textO(String(n), x + 38, 615, 20, C.white, C.ink, 4);
  });
  // 파트너
  fillRect(0, 642, W, 110, C.white); fillRect(0, 642, W, 4, '#dfe6ec');
  zone('help', 8, 646, 312, 102);
  drawPortrait(d.partner, d.shake > 0 ? 'annoyed' : peak ? 'flustered' : d.bubble.t > 0 ? 'happy' : 'work', 12, 650, 124, 96, null, { shadow: 3, r: 16, zoom: 1.0 });
  text(`${cr.name}  ${relOf(d.partner).e}`, 150, 666, 24, C.ink, 'left', true);
  text(d.practice ? STORY.tutorial.ui.role : d.ptask ? `${JOB_NAMES[d.ptask.id]} 준비 중` : cr.station.split(' · ')[0], 150, 694, 20, C.ink2, 'left');
  if (d.help >= 1) { // 다 찬 도움 게이지는 버튼이 된다
    const k = 1 + 0.05 * Math.sin(t * 9);
    ctx.save(); ctx.translate(233, 727); ctx.scale(k, k); ctx.translate(-233, -727);
    btn('help', 146, 708, 174, 38, C.pink, '#f0609a', () => { drawHeart(168, 727, 0.7, C.white); textO('도와줘요!', 244, 728, 22, C.white, '#a8346a', 5); }, { r: 19, shadow: 3 });
    ctx.restore();
  } else { drawHeart(160, 727, 0.7); bar(178, 717, 136, 20, d.help, C.pink, '#f3e3ea'); }
  if (d.chat) { // 잡담: 질문과 대답 두 개
    const c = d.chat, k = easeBack(c.age / 0.22);
    at(517, 697, k, () => { panel(-191, -49, 382, 98, 18, '#fff3f8', C.white, { shadow: 4, lip: false, stroke: C.pink }); text(c.q, 0, -28, 20, C.ink, 'center', true); bar(-170, -12, 340, 6, c.t / tune.chatTime, C.pink, '#f6dbe7'); });
    c.a.forEach((o, j) => btn('chat' + j, 334 + j * 188, 700, 180, 42, C.white, C.white, () => text(o[0], 424 + j * 188, 721, 20, C.ink, 'center', true), { r: 14, shadow: 3 }));
  } else if (d.bubble.t > 0) {
    const k = easeBack(d.bubble.age / 0.22);
    at(518, 697, k, () => {
      panel(-188, -44, 376, 88, 20, C.white, C.white, { shadow: 4, gloss: false }); poly([-186, -10, -204, 0, -186, 10], C.white, null); line(-187, -10, -204, 0, '#c5d0db', 3); line(-204, 0, -187, 10, '#c5d0db', 3);
      const lines = wrap(d.bubble.text, 344, 21, true).slice(0, 3);
      lines.forEach((l, j) => text(l, 0, (j - (lines.length - 1) / 2) * 26, 21, C.ink, 'center', true));
    });
  }
  // 작업 구역
  checker(0, 752, W, H, 48, '#f1f5f8', '#e4ebf1'); fillRect(0, 752, W, 4, '#dfe6ec');
  if (d.popup === 'burger') drawBurgerPopup(d);
  else if (d.popup === 'cone') drawConePopup(d);
  else {
    const needs = BURGERS.reduce((s, id) => s + Math.max(0, demand(d, id) - d.shelf[id]), 0);
    btn('open_burger', 20, 768, 446, 242, C.white, '#ffeeb8', () => {
      panel(32, 780, 422, 40, 14, C.sunD, C.sunD, { shadow: 0 }); textO('버거 조립대', 243, 801, 24, C.white, C.ink, 5);
      ell(150, 966, 96, 12, C.steelD);
      if (d.stack.length) drawStack(d, 150, 960, 0.8); else drawItem('burger', 150, 912, 1.25);
      text('터치해서 조립 시작', 340, 892, 22, C.ink, 'center', true);
      text(`패티 ${d.patty}장`, 340, 926, 20, C.ink2, 'center', true);
      if (needs) { const k = 1 + 0.08 * Math.sin(t * 8); at(340, 970, k, () => { panel(-76, -20, 152, 40, 20, C.cherry, C.cherryD, { shadow: 3 }); textO(`${needs}개 필요!`, 0, 1, 22, C.white, C.ink, 5); }); }
    }, { r: 22 });
    stationTile('grill', 480, 768, 220, 242, '그릴', C.cherry, 'patty', stationState(d, 'grill'));
    stationTile('fry', 20, 1026, 220, 242, '프라이어', C.sunD, 'fries', stationState(d, 'fry'));
    stationTile('drink', 250, 1026, 220, 242, '음료', C.mintD, 'drink', stationState(d, 'drink'));
    stationTile('open_cone', 480, 1026, 220, 242, '콘 기계', C.pink, 'cone', stationState(d, 'cone'));
  }
  ctx.restore();
  // HUD
  fillRect(0, 0, W, 122, C.cherry);
  const mins = sh.hour * 60 + Math.floor(d.time * tune.clockRate), hh = String(Math.floor(mins / 60) % 24).padStart(2, '0'), mm = String(mins % 60).padStart(2, '0');
  panel(12, 10, 318, 50, 25, C.white, '#f3f6f9', { shadow: 3, lip: false });
  text(d.practice ? STORY.tutorial.ui.title : `${sv.week}주차 ${sv.day}일 · ${sh.name}조 ${hh}:${mm}`, 171, 36, 21, C.ink, 'center', true);
  const sc = rating(d), gr = gradeOf(sc);
  drawStar(368, 35, 27, GRADE_COLOR[gr], -0.15); textO(gr, 368, 37, 24, C.white, C.ink, 5);
  text(`${Math.round(sc)}점`, 426, 36, 21, C.white, 'center', true);
  if (!d.practice) { // 연습에서는 매출 칸과 일시정지 자리에 '건너뛰기'가 온다 (js/scenes-tutor.js)
    panel(470, 10, 170, 50, 25, C.white, '#f3f6f9', { shadow: 3, lip: false });
    drawCoin(476, 35, 20); text(won(d.shown), 626, 36, 22, C.ink, 'right', true);
    btn('pause', 652, 8, 56, 54, C.sun, C.sunD, () => { rr(668, 22, 9, 26, 3, C.ink, null); rr(684, 22, 9, 26, 3, C.ink, null); }, { r: 14, shadow: 3 });
  }
  staminaRow(26, 92, sv.stamina, 0.9);
  // 하루 진행 막대: 피크 구간과 지금 위치
  rr(166, 82, 538, 20, 10, 'rgba(38,28,80,0.35)', null);
  const px = v => 169 + 532 * clamp(v / d.len, 0, 1);
  [tune.peak1Start, tune.peak2Start].forEach(s => rr(px(s), 85, px(s + d.peakLen) - px(s), 14, 7, C.cherry, null));
  rr(169, 85, Math.max(14, px(d.time) - 169), 14, 7, 'rgba(255,210,63,0.75)', null);
  drawBunny(px(d.time), 90, 0.34);
  // 목표
  fillRect(0, 122, W, 36, peak ? '#ffe3e7' : C.white); fillRect(0, 156, W, 3, '#dfe6ec');
  const tag = (x, w, label, c) => { rr(x, 127, w, 26, 13, c, null); text(label, x + w / 2, 141, 20, C.white, 'center', true); };
  const p1 = tune.peak1Start, p2 = tune.peak2Start, tm = d.time;
  const now = d.practice ? STORY.tutorial.ui.now : peak ? '지금: 피크타임 버티기!' : tm < p1 ? `지금: 피크타임까지 ${Math.ceil(p1 - tm)}초` : tm < p2 ? `지금: 피크타임까지 ${Math.ceil(p2 - tm)}초` : tm < d.len ? `지금: 마감까지 ${Math.ceil(d.len - tm)}초` : '지금: 남은 손님 응대하기';
  tag(10, 58, '지금', peak ? C.cherryD : C.ink); text(now.slice(4), 76, 141, 20, C.ink, 'left', true);
  tag(322, 58, '오늘', C.mintD); text('A 이상', 388, 141, 20, C.ink, 'left', true);
  tag(470, 78, '이번 주', C.skyD); text(`${sv.day}/${tune.weekDays}일 · 클레임 ${d.lost}`, 556, 141, 20, C.ink, 'left', true);
  // 알림
  if (!d.practice) drawToast(d, d.popup ? 728 : 750);
  // 피크타임 배너
  if (d.banner > 0) {
    const p = 1 - d.banner / 1.6, bx = p < 0.2 ? (1 - easeOut(p / 0.2)) * W : p > 0.8 ? -((p - 0.8) / 0.2) * W : 0;
    ctx.save(); ctx.translate(bx, 0);
    panel(-20, 330, W + 40, 140, 0, C.cherry, C.cherryD, { shadow: 8 });
    textO('피크타임!', 360, 386, 68, C.sun, C.ink, 12); textO('손님이 몰려와요', 360, 442, 24, C.white, C.ink, 5);
    ctx.restore();
  }
  // 손 안내
  const h = hintFor(d);
  if (h && zoneRects[h]) {
    const [x, y, w, hh2] = zoneRects[h], k = 4 + Math.sin(t * 8) * 4, lx = clamp(x + w / 2, 60, W - 60), ly = Math.max(190, y - 22 - k);
    ctx.beginPath(); ctx.roundRect(x - k, y - k, w + k * 2, hh2 + k * 2, 22); ctx.strokeStyle = C.cherry; ctx.lineWidth = 7; ctx.stroke();
    panel(lx - 50, ly - 20, 100, 40, 20, C.cherry, C.cherryD, { shadow: 3 }); textO('여기!', lx, ly + 1, 22, C.white, C.ink, 5);
  }
}
