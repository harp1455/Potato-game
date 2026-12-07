import { STORY } from '../content/index';
import { tune } from '../config';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { H, W } from '../core/env';
import { ctx } from '../core/screen';
import { UI, at, clamp, clear, easeOut, fillRect, setFont, shade, text, textO, uiCard, uiIcon, uiNum, uiTag, won, wrap } from '../render/art';
import { drawStar } from '../render/figures';
import { zone } from '../input/input';
import { sfx } from '../audio/sfx';
import { burst, flyTo, fxClock, shake } from '../render/fx';
import { CREW_IDS, bm, relIdx } from '../relationship/rel';
import { GRADES, GRADE_COLOR } from '../shop/calendar';
import { fill } from '../narrative/text';
import { ITEMS, itemName, priceOf } from '../shop/day';
import { nextWeek, openAfter, pickScene, startWeekend, weekendCrew } from '../narrative/vn';
import * as A from '../narrative/arc';
import { btn, drawChar, drawPortrait, enter, enterEnd, header, popScale, relLabel, relMark, stagger, uiBtn } from '../render/widgets';
import { scenes } from './registry';
import { menuNum, menuTop, relLine } from './day';
import { FS, LW, MOTION, R } from '../render/tokens';
import { uiBar } from '../render/art';
import { GU, PROGRESSION, fmt, incInfo, pp, stationName } from '../shop/growth';
import { openPayday } from './growth';
import { levelProgress } from '../game/progression';
import { STATION_IDS } from '../game/growth-types';
import type { GoalDef } from '../game/growth-types';
import { goalTarget, rewardKind } from '../game/goals';
const wonK = (n: number) => Math.round(n).toLocaleString('en-US') + '원';
/** 정산 2쪽 '오늘의 성장': 일급(주급에 쌓인다), 구역별 경험치, 새로 익힌 것, 오늘의 목표와 사건. */
function drawGrowth() {
  const s = G.state.sum, g = s.growth, T = GU().settle, t = s.t2 || 0, M = PROGRESSION.mastery;
  clear(UI.paper);
  header(`${s.week}주차 ${s.day}일 정산`, T.sub);
  // 일급
  enter(easeOut(t / tune.uiIn));
  uiCard(24, 160, 672, 220);
  const rows: [string, number][] = [[fmt(T.base, { wage: s.wage.toLocaleString('en-US'), h: s.hours }), g.pay.base], [fmt(T.grade, { g: s.grade }), g.pay.grade], [T.tips, g.pay.tips]];
  if (g.pay.extra) rows.push([T.extra, g.pay.extra]);
  rows.forEach((r, i) => { text(r[0], 56, 196 + i * 34, FS.sm, UI.ink, 'left'); uiNum(wonK(r[1]), 664, 196 + i * 34, FS.sm, UI.ink, 'right'); });
  fillRect(56, 330, 608, 1.5, UI.line);
  text(T.sum, 56, 356, FS.sm, UI.ink2, 'left'); uiNum(wonK(g.pay.total * easeOut(t / MOTION.count)), 664, 356, FS.lg, UI.ink, 'right');
  enterEnd();
  // 숙련
  enter(easeOut((t - 0.1) / tune.uiIn));
  uiCard(24, 396, 672, 400);
  STATION_IDS.forEach((st, i) => {
    const y = 440 + i * 50, before = (s.xp0 && s.xp0[st]) || 0, gain = g.xp[st] || 0, up = g.levelUps.some((u: Loose) => u.station === st);
    const lp = levelProgress(before + gain, M.levelXp), k = easeOut((t - 0.3 - i * 0.06) / MOTION.count);
    const was = up ? 0 : lp.need > 0 ? Math.max(0, lp.into - gain) / lp.need : 1, nowF = lp.need > 0 ? lp.into / lp.need : 1;
    text(stationName(st), 56, y + 1, FS.sm, gain ? UI.ink : UI.ink2, 'left', !!gain);
    at(214, y, up ? popScale(t - 0.9 - i * 0.06) : 1, () => uiTag(0, 0, fmt(T.lv, { n: lp.level }), up ? UI.brand : UI.paper2, UI.ink, { align: 'center' }));
    uiBar(270, y - 6, 310, 12, was + (nowF - was) * k, UI.brand); uiBar(270, y - 6, 310, 12, was, UI.mint, { back: 'rgba(0,0,0,0)' });
    if (gain) uiNum('+' + Math.round(gain * k), 664, y + 1, FS.sm, UI.ink, 'right'); else text('-', 664, y + 1, FS.sm, UI.ink3, 'right');
  });
  enterEnd();
  // 새로 익힌 것
  const perks = g.levelUps.filter((u: Loose) => u.perk);
  if (g.levelUps.length) {
    const u = perks.length ? perks[Math.floor(t / 2) % perks.length] : null;
    enter(easeOut((t - 0.6) / tune.uiIn));
    uiCard(24, 812, 672, 84, { fill: UI.paper2, shadow: false });
    uiIcon('bolt', 62, 854, 28, UI.brandD);
    if (u) { text(fmt(T.newPerk, { name: u.perk.name }), 92, 840, FS.md, UI.ink, 'left', true); text(wrap(u.perk.desc, 480, FS.xs)[0], 92, 872, FS.xs, UI.ink2, 'left'); }
    else text(g.levelUps.map((x: Loose) => `${stationName(x.station)} ${fmt(T.lv, { n: x.level })}`).join(' · '), 92, 855, FS.md, UI.ink, 'left', true);
    if (g.walletIn.level) uiTag(676, 854, fmt(T.levelBonus, { won: wonK(g.walletIn.level) }), UI.mintL, UI.mintD, { align: 'right' });
    enterEnd();
  }
  // 목표와 사건
  const twUp = Object.keys(g.teamworkUp || {})[0], nLines = 1 + (s.incident ? 1 : 0) + (twUp ? 1 : 0), gy = g.levelUps.length ? 912 : 812, oy = gy - 912;
  enter(easeOut((t - 0.8) / tune.uiIn));
  ctx.save(); ctx.translate(0, oy);
  uiCard(24, 912, 672, 26 + nLines * 44);
  const gd = g.goal ? PROGRESSION.goals.list.find((x: GoalDef) => x.id === g.goal.id) : null;
  if (g.goal && gd) {
    const nm = fmt((STORY.growth && STORY.growth.goals && STORY.growth.goals[gd.id]) || gd.name, { n: g.goal.need, won: wonK(goalTarget(gd, { week: s.week, len: s.len })) });
    if (g.goal.done) {
      uiIcon('check', 64, 946, 26, UI.mint); text(fmt(T.goalDone, { name: nm }), 90, 947, FS.sm, UI.ink, 'left', true);
      const k = rewardKind(gd), R2 = GU().brief.reward, r = gd.reward;
      uiTag(676, 946, k === 'wallet' ? fmt(R2.wallet, { won: wonK(r.wallet || 0) }) : k === 'xp' && r.xp ? fmt(R2.xp, { station: stationName(r.xp.station), n: r.xp.n }) : fmt(R2.aff, { n: r.aff ? r.aff.n : 0 }), k === 'aff' ? UI.pinkL : UI.mintL, k === 'aff' ? UI.pinkD : UI.mintD, { align: 'right' });
    } else text(fmt(T.goalMiss, { name: nm }), 56, 947, FS.sm, UI.ink3, 'left');
  } else text(T.goalNone, 56, 947, FS.sm, UI.ink3, 'left');
  if (s.inspect) wrap(s.inspect, 608, FS.xs).slice(0, 2).forEach((l, j, a) => text(l, 56, 990 + (j - (a.length - 1) / 2) * 22, FS.xs, UI.ink2, 'left')); // 본사 점검의 결과 (점장의 말)
  else if (s.incident) text(fmt(T.incident, { name: incInfo(s.incident).title }), 56, 990, FS.sm, UI.ink2, 'left');
  const tw = twUp;
  if (tw) { // 호흡이 오른 날: 그 크루의 한마디 (근무 직후, 존댓말)
    const ty = s.incident ? 1030 : 990, label = fmt(T.teamwork, { name: pp(STORY.crew[tw].name, '과', '와'), n: g.teamworkUp[tw] });
    text(label, 56, ty, FS.sm, UI.mintD, 'left', true); setFont(FS.sm, true); const lw = ctx.measureText(label).width;
    const q = STORY.growth && STORY.growth.teamwork && STORY.growth.teamwork[tw] && STORY.growth.teamwork[tw][g.teamworkUp[tw]];
    if (q) wrap(`"${q}"`, 600 - lw, FS.xs).slice(0, 2).forEach((l, j, a) => text(l, 76 + lw, ty + (j - (a.length - 1) / 2) * 22, FS.xs, UI.ink2, 'left'));
  }
  ctx.restore();
  enterEnd();
  uiBtn('next', 150, 1096, 420, 100, T.done, 'primary', { size: FS.xl });
}
// 장면: 하루 정산, 주간 평가, 주말
// gradeStamp(g, x, y, r, p): 등급 도장. p = 0~1 내려찍히는 진행값 (2배에서 줄어들며 또렷해진다)
function gradeStamp(g: Loose, x: number, y: number, r: Loose, p: Loose) {
  if (p <= 0) return;
  const c = GRADE_COLOR[g], a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * clamp(p * 2, 0, 1);
  at(x, y, 2 - p * p, () => { drawStar(0, 0, r, c, -0.15); textO(g, 0, r * 0.07, r * 0.9, UI.white, shade(c, -0.35), 3); });
  ctx.globalAlpha = a0;
}
scenes.settle = {
  keys: { Enter: 'next' },
  act(id: string) {
    if (id !== 'next') return; const s = G.state.sum;
    if (s.page === 1) { openAfter(); return; }
    if (s.t < 2.2) s.t = 2.2; else if (s.growth) { s.page = 1; s.t2 = 0; sfx.tap(); } else openAfter(); // 2쪽 '오늘의 성장' (연습에는 없다)
  },
  update(dt: number) {
    G.state.t += dt; const s = G.state.sum; s.t += dt;
    if (s.page === 1) { s.t2 = (s.t2 || 0) + dt; return; }
    if (!s.stamped && s.t > 0.35 + tune.settleStamp) { // 도장이 찍히는 순간: 고리가 퍼지고 화면이 살짝 흔들린다
      s.stamped = true; sfx.stamp(); shake(4, 0.15);
      if (GRADES.indexOf(s.grade) >= 3) burst('star', 148, 278, 8, { sp: 420 });
      if (s.grade === 'S') burst('confetti', 360, 250, 36);
    }
    if (!s.hearted && s.t > 1.9 && s.partner) { // 호감도: 하트가 파트너에게서 관계 표시로 날아간다 (보이기만 한다)
      s.hearted = true;
      for (let i = 0; i < Math.min(5, Math.max(1, s.gain)); i++) flyTo('heart', 170, 960, 478, 946, { delay: i * 0.07, done: () => { s.relPop = fxClock; } });
    }
  },
  draw() {
    const d = G.state.d, s = G.state.sum, cr = STORY.crew[s.partner] || null, R = STORY.rel, t = s.t, gi = GRADES.indexOf(s.grade);
    if (s.page === 1 && s.growth) { drawGrowth(); return; }
    clear(UI.paper);
    header(`${s.week}주차 ${s.day}일 정산`);
    // 근무 평가
    enter(stagger(0));
    uiCard(24, 160, 672, 236);
    text('근무 평가', 470, 206, FS.sm, UI.ink2, 'center');
    const nw = uiNum(String(Math.round(s.score * easeOut(t / MOTION.count))), 462, 268, FS.display, UI.ink, 'center'); text('점', 462 + nw / 2 + 8, 276, FS.lg, UI.ink2, 'left');
    setFont(FS.xs, true);
    const stats = [['제공', d.served, UI.paper2, UI.ink], ['클레임', d.lost, d.lost ? UI.cherryL : UI.paper2, d.lost ? UI.cherryD : UI.ink], ['폐기', d.wastes, UI.paper2, UI.ink], ['완벽', d.perfects, d.perfects ? UI.mintL : UI.paper2, d.perfects ? UI.mintD : UI.ink]].map(a => [`${a[0]} ${a[1]}`, a[2], a[3]]);
    let sx = 470 - (stats.reduce((a, b) => a + Math.ceil(ctx.measureText(b[0]).width) + 28, 0) + 8 * 3) / 2;
    stats.forEach(a => { sx += uiTag(sx, 346, a[0], a[1], a[2]) + 8; });
    enterEnd();
    gradeStamp(s.grade, 148, 278, 84, clamp((t - 0.35) / tune.settleStamp, 0, 1));
    // 매출 정산: 줄이 차례로 나오고 합계가 굴러 올라간다
    enter(stagger(1));
    uiCard(24, 414, 672, 426);
    text('매출 정산', 56, 456, FS.lg, UI.ink, 'left', true);
    const rows = [];
    ITEMS.forEach(id => { if (d.sold[id]) rows.push([`${itemName(id)} × ${d.sold[id]}`, won(priceOf(id) * d.sold[id]), UI.ink]); });
    if (d.discount) rows.push(['세트 할인', '-' + won(d.discount), UI.ink2]);
    if (d.fee) rows.push(['배달비', '+' + won(d.fee), UI.mintD]);
    if (d.bonus && cr) rows.push([`${cr.name}의 계산 솜씨`, '+' + won(d.bonus), UI.mintD]);
    if (d.tips) rows.push(['팁', '+' + won(d.tips), UI.mintD]);
    if (s.wasteCost) rows.push(['폐기', '-' + won(s.wasteCost), UI.cherryD]);
    const lh = Math.min(38, 270 / Math.max(1, rows.length));
    if (!rows.length && t > 0.7) text('오늘은 매출이 없어요', 360, 630, FS.sm, UI.ink2);
    rows.forEach((r, i) => {
      const p = easeOut((t - 0.7 - i * 0.06) / tune.uiIn); if (p <= 0) return;
      enter(p); text(r[0], 56, 508 + i * lh, FS.sm, r[2] === UI.ink ? UI.ink : UI.ink2, 'left'); uiNum(r[1], 664, 508 + i * lh, FS.sm, r[2], 'right'); enterEnd();
    });
    fillRect(56, 782, 608, 1.5, UI.line);
    text('오늘 매출', 56, 810, FS.md, UI.ink, 'left', true); uiNum(won(s.total * easeOut((t - 0.7) / MOTION.count)), 664, 810, FS.xl, UI.ink, 'right');
    enterEnd();
    // 호감도: 파트너가 카드 왼쪽에서 올라온다
    if (t > 1.5) {
      const p = easeOut((t - 1.5) / tune.uiIn), rise = 1 - easeOut((t - 1.55) / MOTION.pop);
      enter(p);
      uiCard(24, 858, 672, 200);
      if (!cr) { // 혼자 근무한 날: 파트너 칸 대신 안내와 라이더
        text(GU().play.solo, 360, 920, FS.lg, UI.ink, 'center', true);
        text(`${STORY.crew[s.rider].name} 호감도 +${s.riderGain} · 배달 ${s.riderPts}건`, 360, 980, FS.sm, UI.ink2);
      } else {
      ctx.save(); ctx.beginPath(); ctx.roundRect(24, 858, 300, 200, UI.rCard); ctx.clip();
      drawChar(s.partner, gi >= 3 ? 'happy' : gi <= 0 ? 'flustered' : 'smile', 164, 1126 + rise * 40, 280);
      ctx.restore();
      uiTag(478, 898, `${cr.name} 호감도 +${s.gain}`, UI.pink, UI.white, { align: 'center', size: FS.md, icon: 'heart' });
      at(478, 946, popScale(fxClock - (s.relPop || -9)), () => { // 관계 단계: 올랐으면 앞 단계 표시 → 새 단계
        if (s.after !== s.before) { setFont(FS.lg, true); const w = FS.lg + 6 + ctx.measureText(R[s.after].label).width; relMark(s.before, -w / 2 - 54, 0, FS.md); uiIcon('arrow', -w / 2 - 22, 0, FS.xs, UI.ink3); relLabel(s.after, -w / 2, 0, { size: FS.lg, color: UI.ink, bold: true }); }
        else relLabel(s.after, 0, 0, { size: FS.lg, color: UI.ink, bold: true, align: 'center' });
      });
      text(gi >= 3 ? '평가 A 이상! 추가 장면이 열려요' : '평가 A 이상이면 추가 장면이 열려요', 478, 986, FS.xs, gi >= 3 ? UI.cherryD : UI.ink2);
      fillRect(318, 1008, 340, 1.5, UI.line);
      text(`${STORY.crew[s.rider].name} 호감도 +${s.riderGain} · 배달 ${s.riderPts}건`, 478, 1032, FS.xs, UI.ink2);
      }
      enterEnd();
    }
    if (t > 2.0) { enter(easeOut((t - 2.0) / tune.uiIn)); uiBtn('next', 150, 1096, 420, 100, s.growth ? GU().settle.next : '퇴근하기', 'primary', { size: FS.xl }); enterEnd(); }
    else zone('next', 0, 0, W, H);
  },
};

scenes.results = { // 주간 평가: 한 주가 끝날 때마다 나오고, 다음 주로 이어진다
  keys: { Enter: 'next' },
  act(id: string) { if (id === 'next') { sfx.choice(); openPayday(); } }, // 급여와 심사로 (그 뒤에 주말이나 다음 주)
  update(dt: number) { G.state.t += dt; },
  draw() {
    const sv = G.state.save, t = G.state.sceneT;
    menuTop(`${sv.week}주차 주간 평가`, `${sv.name} · 누적 매출 ${won(sv.total)}`, UI.mintL, 330);
    enter(stagger(0));
    uiCard(24, 136, 672, 290);
    const avg = sv.grades.length ? GRADES[Math.round(sv.grades.reduce((a, g) => a + GRADES.indexOf(g), 0) / sv.grades.length)] : '-';
    fillRect(56, 312, 608, 1.5, UI.line); fillRect(359, 330, 1.5, 76, UI.line);
    text('평균', 208, 348, FS.xs, UI.ink2); text(`${avg} 등급`, 208, 386, FS.lg, UI.ink, 'center', true);
    text('이번 주 매출', 512, 348, FS.xs, UI.ink2); uiNum(won(sv.sales * easeOut((t - 0.5) / 1)), 512, 386, FS.xl, UI.ink, 'center');
    sv.grades.forEach((g, i) => { const x = 360 + (i - (sv.grades.length - 1) / 2) * 120; text(`${i + 1}일`, x, 284, FS.xs, UI.ink2); });
    enterEnd();
    sv.grades.forEach((g, i) => gradeStamp(g, 360 + (i - (sv.grades.length - 1) / 2) * 120, 214, 46, clamp((t - 0.25 - i * 0.12) / tune.settleStamp, 0, 1)));
    CREW_IDS.forEach((id, i) => {
      const cr = STORY.crew[id], k = relIdx(sv.aff[id]), x = 24 + (i % 3) * 228, y = 444 + Math.floor(i / 3) * 196;
      enter(stagger(i + 2));
      uiCard(x, y, 216, 182, { r: UI.rBtn });
      drawPortrait(id, k >= 2 ? 'smile' : 'neutral', x + 8, y + 8, 200, 100, null, { shadow: 0, r: R.sm });
      text(cr.name, x + 16, y + 132, FS.sm, UI.ink, 'left', true); text(`같이 근무 ${sv.count[id]}회`, x + 200, y + 132, FS.xs, UI.ink2, 'right');
      relLine(id, x + 16, y + 158);
      enterEnd();
    });
    const top = CREW_IDS.filter(id => sv.count[id] > 0).sort((a, b) => sv.aff[b] - sv.aff[a])[0];
    enter(stagger(8));
    uiCard(24, 842, 672, 150);
    if (top) {
      drawPortrait(top, 'smile', 40, 858, 118, 118, null, { shadow: 0, r: R.md });
      const lines = wrap(fill(STORY.crew[top].weekly[relIdx(sv.aff[top])]), 490, FS.md).slice(0, 3);
      lines.forEach((l, j) => text(l, 178, 918 + (j - (lines.length - 1) / 2) * 34, FS.md, UI.ink, 'left'));
    } else text('이번 주에는 같이 근무한 크루가 없어요', 360, 917, FS.sm, UI.ink2);
    enterEnd();
    enter(stagger(9)); uiBtn('next', 110, 1022, 500, 100, GU().results.next, 'primary', { size: FS.xl }); enterEnd();
    const nx = STORY.seasons[(sv.week + 1 - tune.seasonWeek + STORY.seasons.length * 99) % STORY.seasons.length];
    if (sv.week + 1 >= tune.seasonWeek) { uiTag(360, 1178, `다음 주 시즌 메뉴 · ${nx.name}`, UI.cherryL, UI.cherryD, { align: 'center', size: FS.sm }); text('주말 동안 체력이 모두 회복돼요', 360, 1226, FS.xs, UI.ink2); }
    else text('주말 동안 체력이 모두 회복돼요', 360, 1196, FS.xs, UI.ink2);
  },
};

scenes.weekend = { // 주말: 호감 단계의 크루와 약속을 잡거나 혼자 쉰다
  keys: { Digit1: 'w0', Digit2: 'w1', Digit3: 'w2', Enter: 'rest', Escape: 'rest' },
  act(id: string) {
    const list = weekendCrew();
    if (id === 'rest') { sfx.tap(); nextWeek(); }
    else if (id[0] === 'w' && list[Number(id[1])]) { sfx.choice(); startWeekend(list[Number(id[1])]); }
  },
  update(dt: number) { G.state.t += dt; },
  draw() {
    const sv = G.state.save, list = weekendCrew(), n = list.length;
    menuTop('주말', '쉬는 날, 누구와 보낼까요?', UI.pinkL, 300);
    const ch = n <= 1 ? 460 : n === 2 ? 330 : 262, pw = n === 3 ? 250 : 280, tx = 38 + pw + 22; // 고를 사람이 적으면 카드와 그림을 크게
    list.forEach((id, i) => {
      const cr = STORY.crew[id], ev = A.pickArc(id, 'weekend') || pickScene(STORY.weekend[id], id, sv.weekend, 'weekend') || { place: '주말', ask: '' }, y = 150 + i * (ch + 14);
      enter(stagger(i));
      btn('w' + i, 24, y, 672, ch, UI.card, null, () => {
        drawPortrait(id, 'smile', 38, y + 14, pw, ch - 28, null, { shadow: 0, r: R.md });
        menuNum(i + 1, 62, y + 38);
        uiTag(tx, y + 40, ev.place, UI.pink, UI.white, { icon: 'pin' });
        text(cr.name, tx, y + 86, FS.lg, UI.ink, 'left', true);
        wrap('"' + ((bm(id) && ev.askB) || ev.ask) + '"', 672 - tx, FS.sm).slice(0, n === 3 ? 3 : 5).forEach((l, j) => text(l, tx, y + 128 + j * 30, FS.sm, UI.ink, 'left'));
        relLine(id, tx, y + ch - 34);
      }, { r: R.lg, stroke: UI.line, lw: LW.hair, hold: true });
      enterEnd();
    });
    enter(stagger(n)); uiBtn('rest', 150, 1096, 420, 84, '혼자 푹 쉬기', 'ghost'); enterEnd();
    text('주말 약속은 호감 단계부터 잡을 수 있어요', 360, 1226, FS.xs, UI.ink2);
  },
};
