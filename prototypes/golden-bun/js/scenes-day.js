// PROTOTYPE - NOT FOR PRODUCTION
// Question: 파트너 크루와 함께 피크타임을 넘기는 영업 루프가 3일 동안 재미있는가?
// Date: 2026-11-25
// 장면: 파트너 선택, 마감 후 선택
'use strict';
scenes.pick = {
  keys: { Digit1: 'p0', Digit2: 'p1', Digit3: 'p2', Digit4: 'p3' },
  act(id) { const k = PARTNERS[Number(id[1])]; if (k) { startDay(k); sfx.choice(); startBefore(k); } },
  update(dt) { state.t += dt; },
  draw() {
    const sv = state.save, sh = shiftOf(sv), rid = riderOf(sv), rc = STORY.crew[rid], ss = seasonOf(sv);
    checker(0, 0, W, H, 60, '#e8fbf6', '#d6f5ec');
    header(`${sv.week}주차 ${sv.day}일 · ${sh.name}조 ${String(sh.hour).padStart(2, '0')}:00`, '오늘의 파트너를 선택하세요');
    panel(20, 156, 680, 76, 20, C.white, C.white, { shadow: 4 });
    drawChibi(rid, 76, 230, 70);
    text(`오늘의 라이더 ${rc.name}`, 134, 182, 22, C.ink, 'left', true); text(rc.station, 134, 210, 20, C.ink2, 'left');
    curSeason = ss;
    if (ss) { drawItem('season', 420, 194, 0.6); text('이번 주 시즌 메뉴', 456, 182, 20, C.cherryD, 'left', true); text(ss.name, 456, 210, 22, C.ink, 'left', true); }
    else text(`시즌 메뉴는 ${tune.seasonWeek}주차부터`, 686, 196, 20, C.ink2, 'right');
    PARTNERS.forEach((id, i) => {
      const cr = STORY.crew[id], R = relOf(id), x = 20 + (i % 2) * 350, y0 = 248 + Math.floor(i / 2) * 474;
      const p = easeBack((state.sceneT - i * 0.05) / 0.35), y = y0 + (1 - p) * 60;
      if (state.sceneT < i * 0.05) return;
      ctx.globalAlpha = clamp(p, 0, 1);
      btn('p' + i, x, y, 330, 460, C.white, C.white, () => {
        drawPortrait(id, 'neutral', x + 12, y + 12, 306, 296, null, { shadow: 0, r: 14, zoom: 1.5 });
        ell(x + 36, y + 36, 18, 18, cr.color, C.white, 4); textO(String(i + 1), x + 36, y + 37, 22, C.white, C.ink, 4);
        text(cr.full, x + 16, y + 338, 28, C.ink, 'left', true); text(cr.role, x + 314, y + 340, 20, C.ink2, 'right');
        rr(x + 12, y + 362, 306, 38, 12, shade(cr.color, 0.7), null);
        text(cr.station, x + 165, y + 382, 20, C.ink, 'center', true);
        text(`${R.e} ${R.label}`, x + 16, y + 428, 22, C.ink, 'left', true); text(`같이 근무 ${sv.count[id]}회`, x + 314, y + 428, 20, C.ink2, 'right');
      }, { r: 22 });
      ctx.globalAlpha = 1;
    });
    text('체력', 250, 1236, 22, C.ink, 'right', true); staminaRow(284, 1236, sv.stamina, 1.2);
    if (sv.stamina <= tune.staminaLow) text('지쳐서 조리가 느려져요', 590, 1236, 20, C.cherryD, 'center', true);
  },
};

scenes.after = { // 마감 후: 누구와 시간을 보낼까
  keys: { Digit1: 'k1', Digit2: 'k2', Digit3: 'k3', Digit4: 'k4', Digit5: 'k5', Digit6: 'k6', KeyN: 'no', Escape: 'back' },
  act(id) {
    const a = state.after, sv = state.save, acts = afterActs();
    if (id[0] === 'k') { const x = acts[Number(id[1]) - 1]; if (!x) return; id = x.id; }
    if (id === 'no') { if (!a.request) return; const cr = STORY.crew[a.request.id]; a.said = { id: a.request.id, text: (bm(a.request.id) && cr.laterB) || cr.later }; a.request = null; sfx.tap(); return; }
    if (id === 'back') { a.mode = 'main'; sfx.tap(); return; }
    if (!acts.some(x => x.id === id)) return;
    sfx.choice();
    if (id.startsWith('ev')) startEvent(a.present[Number(id[2])]);
    else if (id === 'yes') startDate(a.request.id, a.request.type, false);
    else if (id === 'invite') { const can = a.present.filter(p => relIdx(sv.aff[p]) >= 1); if (can.length === 1) { a.who = can[0]; a.mode = 'type'; } else a.mode = 'who'; }
    else if (id.startsWith('w_')) { a.who = id.slice(2); a.mode = 'type'; }
    else if (id.startsWith('t_')) { const x = acts.find(y => y.id === id); if (x.locked) { a.said = { id: a.who, text: `${STORY.rel[x.type.rel].label} 단계부터 갈 수 있어요.`, sys: true }; return; } startDate(a.who, x.type.id, true); }
  },
  update(dt) { state.t += dt; },
  draw() {
    const a = state.after, sv = state.save, acts = afterActs();
    checker(0, 0, W, H, 60, '#fff6dc', '#ffeec0');
    header('마감 후', a.mode === 'main' ? '누구와 시간을 보낼까요?' : a.mode === 'who' ? '누구에게 제안할까요?' : `${STORY.crew[a.who].name}에게 뭘 하자고 할까요?`);
    acts.forEach((x, i) => {
      const ch = Math.min(232, Math.floor(1010 / acts.length) - 16), m = (ch - 132) / 2; // 고를 것이 적으면 카드와 그림을 크게
      const y0 = 168 + i * (ch + 16), p = easeBack((state.sceneT - i * 0.05) / 0.3), y = y0 + (1 - p) * 40, cr = x.who ? STORY.crew[x.who] : null;
      if (state.sceneT < i * 0.05) return;
      ctx.globalAlpha = clamp(p, 0, 1);
      const pinkish = x.kind === 'request';
      btn(x.id, 24, y, 672, ch, x.locked ? '#e8ecf0' : pinkish ? '#ffe3ee' : C.white, C.white, () => {
        ell(54, y + 30, 18, 18, pinkish ? C.pink : C.sun, C.ink, 3); text(String(i + 1), 54, y + 31, 20, C.ink, 'center', true);
        let tx = 86;
        if (cr && x.kind !== 'type') { const pw = Math.round((ch - 28) * 1.3); drawPortrait(x.who, x.kind === 'request' ? 'smile' : 'neutral', 84, y + 14, pw, ch - 28, null, { shadow: 0, r: 12 }); tx = 84 + pw + 18; }
        ctx.save(); ctx.translate(0, m);
        if (x.kind === 'event') {
          const isNew = !!nextStory(x.who), lock = lockedStory(x.who), R = relOf(x.who);
          text(cr.rider ? `${cr.name}와 뒷문에서` : `${cr.name}와 마감 정리`, tx, y + 40, 26, C.ink, 'left', true);
          text(isNew ? '새로운 이야기' : lock ? `소소한 일상 · 다음 이야기는 ${STORY.rel[lock.rel].label}부터` : '소소한 일상', tx, y + 78, 20, isNew ? C.cherryD : C.ink2, 'left', true);
          text(`${R.e} ${R.label}`, tx, y + 106, 20, C.ink2, 'left');
        } else if (x.kind === 'request') {
          const D = STORY.dates[x.who][a.request.type], tn = STORY.dateTypes.find(t => t.id === a.request.type).name;
          text(`${cr.name}의 제안 · ${tn}`, tx, y + 32, 24, C.cherryD, 'left', true);
          wrap('"' + ((bm(x.who) && D.askB) || D.ask) + '"', 546 - tx, 20).slice(0, 3).forEach((l, j) => text(l, tx, y + 64 + j * 24, 20, C.ink, 'left'));
        } else if (x.kind === 'invite') { drawHeart(120, y + 66, 2); text('내가 먼저 제안하기', 190, y + 52, 26, C.ink, 'left', true); text('커피, 산책, 밥, 술, 집 놀러 가기', 190, y + 88, 20, C.ink2, 'left'); }
        else if (x.kind === 'who') { text(`${cr.name}에게 제안하기`, tx, y + 52, 26, C.ink, 'left', true); text(`${relOf(x.who).e} ${relOf(x.who).label}`, tx, y + 88, 20, C.ink2, 'left'); }
        else if (x.kind === 'type') { text(x.type.name, 90, y + 52, 28, x.locked ? C.ink2 : C.ink, 'left', true); text(x.locked ? `${STORY.rel[x.type.rel].label} 단계부터` : sv.dates[x.who + ':' + x.type.id] ? '가 본 적 있어요' : '아직 안 가 봤어요', 90, y + 90, 20, C.ink2, 'left'); }
        else text('돌아가기', 360, y + 66, 26, C.ink, 'center', true);
        ctx.restore();
      }, { r: 22 });
      if (x.kind === 'request') btn('no', 566, y + m + 44, 116, 46, C.white, C.white, () => text('다음에', 624, y + m + 67, 20, C.ink, 'center', true), { r: 16, shadow: 3 });
      ctx.globalAlpha = 1;
    });
    if (a.said) { panel(24, 1150, 672, 96, 22, C.white, C.white); const cr = STORY.crew[a.said.id]; wrap(a.said.sys ? a.said.text : `${cr.name}: "${a.said.text}"`, 620, 22).slice(0, 2).forEach((l, j, arr) => text(l, 360, 1198 + (j - (arr.length - 1) / 2) * 28, 22, C.ink, 'center', true)); }
  },
};
