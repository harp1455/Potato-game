// PROTOTYPE - NOT FOR PRODUCTION
// Question: 파트너 크루와 함께 피크타임을 넘기는 영업 루프가 3일 동안 재미있는가?
// Date: 2026-11-25
// 장면: 하루 정산, 주간 평가
'use strict';
scenes.settle = {
  keys: { Enter: 'next' },
  act(id) { if (id !== 'next') return; if (state.sum.t < 2.2) state.sum.t = 2.2; else openAfter(); },
  update(dt) { state.t += dt; const s = state.sum; s.t += dt; if (!s.stamped && s.t > 0.35) { s.stamped = true; sfx.stamp(); burst('star', 150, 300, 12, { sp: 500 }); } },
  draw() {
    const d = state.d, s = state.sum, sv = state.save, cr = STORY.crew[s.partner], R = STORY.rel, t = s.t;
    checker(0, 0, W, H, 60, '#e8f6ff', '#d5edff');
    header(`${s.week}주차 ${s.day}일 정산`);
    panel(30, 166, 660, 250, 28, C.white, C.paper);
    if (t > 0.35) { const k = 3 - 2 * easeBack((t - 0.35) / 0.3); at(150, 292, k, () => { drawStar(0, 0, 84, GRADE_COLOR[s.grade], -0.15); textO(s.grade, 0, 6, 76, C.white, C.ink, 10); }); }
    text('근무 평가', 450, 216, 24, C.ink2, 'center', true);
    textO(`${Math.round(s.score * easeOut(t / 0.8))}점`, 450, 286, 64, C.sun, C.ink, 10);
    text(`제공 ${d.served} · 클레임 ${d.lost} · 폐기 ${d.wastes} · 완벽 ${d.perfects}`, 450, 360, 22, C.ink, 'center', true);
    panel(30, 440, 660, 420, 28, C.white, C.paper);
    text('매출 정산', 60, 478, 26, C.ink, 'left', true);
    const rows = [];
    ITEMS.forEach(id => { if (d.sold[id]) rows.push([`${itemName(id)} × ${d.sold[id]}`, won(priceOf(id) * d.sold[id]), C.ink]); });
    if (d.discount) rows.push(['세트 할인', '-' + won(d.discount), C.ink2]);
    if (d.fee) rows.push(['배달비', '+' + won(d.fee), C.mintD]);
    if (d.bonus) rows.push([`${cr.name}의 계산 솜씨`, '+' + won(d.bonus), C.mintD]);
    if (d.tips) rows.push(['팁', '+' + won(d.tips), C.mintD]);
    if (s.wasteCost) rows.push(['폐기', '-' + won(s.wasteCost), C.cherryD]);
    const lh = Math.min(36, 280 / Math.max(1, rows.length));
    if (!rows.length && t > 0.7) text('오늘은 매출이 없어요', 360, 640, 22, C.ink2);
    rows.forEach((r, i) => { if (t < 0.7 + i * 0.08) return; text(r[0], 60, 522 + i * lh, 22, r[2], 'left'); text(r[1], 660, 522 + i * lh, 22, r[2], 'right', true); });
    line(60, 814, 660, 814, C.ink, 3);
    text('오늘 매출', 60, 838, 24, C.ink, 'left', true); text(won(s.total * easeOut((t - 0.7) / 0.8)), 660, 838, 28, C.ink, 'right', true);
    if (t > 1.5) {
      const p = easeBack((t - 1.5) / 0.3), oy = (1 - p) * 40; ctx.globalAlpha = clamp(p, 0, 1);
      panel(30, 884 + oy, 660, 180, 28, C.white, C.paper);
      ctx.save(); ctx.beginPath(); ctx.rect(30, 600, 260, 461 + oy); ctx.clip(); // 아래만 패널에 맞춰 자르고 위로는 튀어나오게
      drawChar(s.partner, GRADES.indexOf(s.grade) >= 3 ? 'happy' : GRADES.indexOf(s.grade) <= 0 ? 'flustered' : 'smile', 160, 1104 + oy, 256);
      ctx.restore();
      textO(`${cr.name} 호감도 +${s.gain}`, 478, 926 + oy, 28, C.pink, C.ink, 6);
      text(s.after !== s.before ? `${R[s.before].e} → ${R[s.after].e} ${R[s.after].label}` : `${R[s.after].e} ${R[s.after].label}`, 478, 972 + oy, 26, C.ink, 'center', true);
      text(GRADES.indexOf(s.grade) >= 3 ? '평가 A 이상! 추가 장면이 열려요' : '평가 A 이상이면 추가 장면이 열려요', 478, 1012 + oy, 20, C.ink2);
      text(`${STORY.crew[s.rider].name} 호감도 +${s.riderGain} · 배달 ${s.riderPts}건`, 478, 1044 + oy, 20, C.ink, 'center', true);
      ctx.globalAlpha = 1;
    }
    if (t > 2.0) labelBtn('next', 150, 1110, 420, 104, '퇴근하기', C.cherry, C.cherryD, 38);
    else zone('next', 0, 0, W, H);
  },
};

scenes.results = { // 주간 평가: 한 주가 끝날 때마다 나오고, 다음 주로 이어진다
  keys: { Enter: 'next' },
  act(id) { if (id === 'next') { sfx.choice(); if (weekendCrew().length) scene = 'weekend'; else nextWeek(); } },
  update(dt) { state.t += dt; },
  draw() {
    const sv = state.save, t = state.sceneT;
    sunburst(360, 300, state.t, C.mint, '#3fd6bb');
    textO(`${sv.week}주차 주간 평가`, 360, 76, 48, C.white, C.ink, 10);
    panel(30, 130, 660, 330, 30, C.white, C.paper);
    sv.grades.forEach((g, i) => {
      if (t < 0.2 + i * 0.15) return;
      const k = 2 - easeBack((t - 0.2 - i * 0.15) / 0.3), x = 360 + (i - (sv.grades.length - 1) / 2) * 118;
      at(x, 222, k, () => { drawStar(0, 0, 50, GRADE_COLOR[g], -0.15); textO(g, 0, 4, 44, C.white, C.ink, 8); });
      text(`${i + 1}일`, x, 290, 20, C.ink2, 'center', true);
    });
    const avg = sv.grades.length ? GRADES[Math.round(sv.grades.reduce((a, g) => a + GRADES.indexOf(g), 0) / sv.grades.length)] : '-';
    text(`평균 ${avg} 등급`, 190, 356, 26, C.ink, 'center', true);
    textO(won(sv.sales * easeOut((t - 0.6) / 1)), 490, 356, 38, C.sun, C.ink, 8);
    text(`${sv.name} · 누적 매출 ${won(sv.total)}`, 360, 418, 22, C.ink2, 'center', true);
    CREW_IDS.forEach((id, i) => {
      const cr = STORY.crew[id], k = relIdx(sv.aff[id]), R = STORY.rel[k], x = 30 + (i % 3) * 224, y = 486 + Math.floor(i / 3) * 190;
      panel(x, y, 212, 178, 22, C.white, C.paper, { shadow: 4 });
      drawPortrait(id, k >= 2 ? 'smile' : 'neutral', x + 10, y + 10, 192, 100, null, { shadow: 0, r: 12 });
      text(cr.name, x + 16, y + 132, 22, C.ink, 'left', true); text(`${sv.count[id]}회`, x + 196, y + 132, 20, C.ink2, 'right');
      text(`${R.e} ${R.label}`, x + 16, y + 158, 20, C.ink, 'left');
    });
    const top = CREW_IDS.filter(id => sv.count[id] > 0).sort((a, b) => sv.aff[b] - sv.aff[a])[0];
    panel(30, 880, 660, 150, 26, C.white, C.paper);
    if (top) { const lines = wrap(fill(STORY.crew[top].weekly[relIdx(sv.aff[top])]), 600, 24, true); lines.forEach((l, j) => text(l, 360, 955 + (j - (lines.length - 1) / 2) * 36, 24, C.ink, 'center', true)); }
    labelBtn('next', 110, 1070, 500, 104, '다음 주 출근하기', C.cherry, C.cherryD, 36);
    const nx = STORY.seasons[(sv.week + 1 - tune.seasonWeek + STORY.seasons.length * 99) % STORY.seasons.length];
    text(sv.week + 1 >= tune.seasonWeek ? `다음 주 시즌 메뉴: ${nx.name} · 주말에 체력이 모두 회복돼요` : '주말 동안 체력이 모두 회복돼요', 360, 1216, 22, C.ink, 'center', true);
  },
};

scenes.weekend = { // 주말: 호감 단계의 크루와 약속을 잡거나 혼자 쉰다
  keys: { Digit1: 'w0', Digit2: 'w1', Digit3: 'w2', Enter: 'rest', Escape: 'rest' },
  act(id) {
    const list = weekendCrew();
    if (id === 'rest') { sfx.tap(); nextWeek(); }
    else if (id[0] === 'w' && list[Number(id[1])]) { sfx.choice(); startWeekend(list[Number(id[1])]); }
  },
  update(dt) { state.t += dt; },
  draw() {
    const sv = state.save, list = weekendCrew();
    checker(0, 0, W, H, 60, '#fff0f4', '#ffe2ea');
    header('주말', '쉬는 날, 누구와 보낼까요?');
    list.forEach((id, i) => {
      const cr = STORY.crew[id], ev = pickScene(STORY.weekend[id], id, sv.weekend), y0 = 172 + i * 258, p = easeBack((state.sceneT - i * 0.06) / 0.3), y = y0 + (1 - p) * 40;
      if (state.sceneT < i * 0.06) return;
      ctx.globalAlpha = clamp(p, 0, 1);
      btn('w' + i, 24, y, 672, 240, '#ffe3ee', C.white, () => {
        drawPortrait(id, 'smile', 40, y + 16, 270, 208, null, { shadow: 0, r: 14 });
        ell(54, y + 30, 18, 18, C.pink, C.ink, 3); text(String(i + 1), 54, y + 31, 20, C.ink, 'center', true);
        text(`${cr.name} · ${ev.place}`, 330, y + 44, 26, C.cherryD, 'left', true);
        wrap('"' + ((bm(id) && ev.askB) || ev.ask) + '"', 340, 22).slice(0, 4).forEach((l, j) => text(l, 330, y + 88 + j * 30, 22, C.ink, 'left'));
        text(`${relOf(id).e} ${relOf(id).label}`, 330, y + 212, 20, C.ink2, 'left');
      }, { r: 22 });
      ctx.globalAlpha = 1;
    });
    labelBtn('rest', 150, 1110, 420, 96, '혼자 푹 쉬기', C.white, C.steel, 32, false);
    text('주말 약속은 호감 단계의 크루와만 잡을 수 있어요', 360, 1236, 20, C.ink2, 'center', true);
  },
};
