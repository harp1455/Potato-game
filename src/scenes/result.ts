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
import { CREW_IDS, RIDERS, bm, byCloseness, relStage } from '../relationship/rel';
import { GRADES, GRADE_COLOR } from '../shop/calendar';
import { fill } from '../narrative/text';
import { ITEMS, itemName, priceOf } from '../shop/day';
import { nextWeek, openAfter, pickScene, startWeekend, weekendCrew } from '../narrative/vn';
import * as A from '../narrative/arc';
import { btn, drawChar, drawPortrait, enter, enterEnd, header, menuTag, menuText, popScale, relLabel, relMark, stagger, uiBtn } from '../render/widgets';
import { scenes } from './registry';
import { menuNum, menuTop, relLine, relWith } from './day';
import { FS, LW, MOTION, R } from '../render/tokens';
import { uiText } from '../settings/index';
import { uiBar } from '../render/art';
import { GU, PROGRESSION, fmt, incInfo, pp, stationName } from '../shop/growth';
import { openPayday } from './growth';
import { gradeAvgName, levelProgress } from '../game/progression';
import { STATION_IDS } from '../game/growth-types';
import type { GoalDef } from '../game/growth-types';
import { perfectBonus } from '../game/rating';
import type { DayTally, RatingTune } from '../game/rating';
import { goalReward, goalTarget, rewardKind } from '../game/goals';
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
  const ns = uiText(FS.sm);
  rows.forEach((r, i) => { menuText(r[0], 56, 196 + i * 34, FS.sm, UI.ink, 'left', false, 420); uiNum(wonK(r[1]), 664, 196 + i * 34, ns, UI.ink, 'right'); });
  fillRect(56, 330, 608, 1.5, UI.line);
  menuText(T.sum, 56, 356, FS.sm, UI.ink2, 'left', false, 380); uiNum(wonK(g.pay.total * easeOut(t / MOTION.count)), 664, 356, FS.lg, UI.ink, 'right');
  enterEnd();
  // 숙련
  enter(easeOut((t - 0.1) / tune.uiIn));
  uiCard(24, 396, 672, 400);
  STATION_IDS.forEach((st, i) => {
    const y = 440 + i * 50, before = (s.xp0 && s.xp0[st]) || 0, gain = g.xp[st] || 0, up = g.levelUps.some((u: Loose) => u.station === st);
    const lp = levelProgress(before + gain, M.levelXp), k = easeOut((t - 0.3 - i * 0.06) / MOTION.count);
    const was = up ? 0 : lp.need > 0 ? Math.max(0, lp.into - gain) / lp.need : 1, nowF = lp.need > 0 ? lp.into / lp.need : 1;
    menuText(stationName(st), 56, y + 1, FS.sm, gain ? UI.ink : UI.ink2, 'left', !!gain, 112);
    at(214, y, up ? popScale(t - 0.9 - i * 0.06) : 1, () => uiTag(0, 0, fmt(T.lv, { n: lp.level }), up ? UI.brand : UI.paper2, UI.ink, { align: 'center' }));
    uiBar(270, y - 6, 310, 12, was + (nowF - was) * k, UI.brand); uiBar(270, y - 6, 310, 12, was, UI.mint, { back: 'rgba(0,0,0,0)' });
    if (gain) uiNum('+' + Math.round(gain * k), 664, y + 1, ns, UI.ink, 'right'); else text('-', 664, y + 1, FS.sm, UI.ink2, 'right');
  });
  enterEnd();
  // 새로 익힌 것
  const perks = g.levelUps.filter((u: Loose) => u.perk);
  if (g.levelUps.length) {
    const u = perks.length ? perks[Math.floor(t / 2) % perks.length] : null;
    enter(easeOut((t - 0.6) / tune.uiIn));
    uiCard(24, 812, 672, 84, { fill: UI.paper2, shadow: false });
    uiIcon('bolt', 62, 854, 28, UI.brandD);
    const bw = g.walletIn.level ? menuTag(676, u ? 838 : 854, fmt(T.levelBonus, { won: wonK(g.walletIn.level) }), UI.mintL, UI.ink, { align: 'right' }) + 14 : 0; // 축하금 딱지를 먼저 놓고 남은 폭에 이름을 맞춘다
    if (u) { menuText(fmt(T.newPerk, { name: u.perk.name }), 92, 838, FS.md, UI.ink, 'left', true, 584 - bw); menuText(wrap(u.perk.desc, 584, FS.xs)[0], 92, 872, FS.xs, UI.ink2, 'left', false, 584); }
    else menuText(g.levelUps.map((x: Loose) => `${stationName(x.station)} ${fmt(T.lv, { n: x.level })}`).join(' · '), 92, 855, FS.md, UI.ink, 'left', true, 584 - bw);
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
      uiIcon('check', 64, 946, 26, UI.mint);
      const k = rewardKind(gd), R2 = GU().brief.reward, r = goalReward(gd, G.state.save.rank, PROGRESSION);
      const gw = menuTag(676, 946, k === 'wallet' ? fmt(R2.wallet, { won: wonK(r.wallet || 0) }) : k === 'xp' && r.xp ? fmt(R2.xp, { station: stationName(r.xp.station), n: r.xp.n }) : fmt(R2.aff, { n: r.aff ? r.aff.n : 0 }), k === 'aff' ? UI.pinkL : UI.mintL, UI.ink, { align: 'right' });
      menuText(fmt(T.goalDone, { name: nm }), 90, 947, FS.sm, UI.ink, 'left', true, 572 - gw);
    } else menuText(fmt(T.goalMiss, { name: nm }), 56, 947, FS.sm, UI.ink2, 'left', false, 608);
  } else menuText(s.week === 1 && s.day === 1 ? GU().brief.goalsNone : T.goalNone, 56, 947, FS.sm, UI.ink2, 'left', false, 608);
  if (s.inspect) wrap(s.inspect, 608, FS.xs).slice(0, 2).forEach((l, j, a) => text(l, 56, 990 + (j - (a.length - 1) / 2) * 22, FS.xs, UI.ink2, 'left')); // 본사 점검의 결과 (점장의 말)
  else if (s.incident) menuText(fmt(T.incident, { name: incInfo(s.incident).title }), 56, 990, FS.sm, UI.ink2, 'left', false, 608);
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
      if (GRADES.indexOf(s.grade) >= 3) burst('star', 148, 258, 8, { sp: 420 });
      if (s.grade === 'S') burst('confetti', 360, 250, 36);
    }
    if (!s.hearted && s.t > 1.9 && s.partner) { // 호감도: 하트가 파트너에게서 관계 표시로 날아간다 (보이기만 한다)
      s.hearted = true;
      for (let i = 0; i < Math.min(5, Math.max(1, s.gain)); i++) flyTo('heart', 170, 985, 478, 965, { delay: i * 0.07, done: () => { s.relPop = fxClock; } });
    }
  },
  draw() {
    const d = G.state.d, s = G.state.sum, cr = STORY.crew[s.partner] || null, R = STORY.rel, ns = uiText(FS.sm), t = s.t, gi = GRADES.indexOf(s.grade);
    if (s.page === 1 && s.growth) { drawGrowth(); return; }
    clear(UI.paper);
    header(`${s.week}주차 ${s.day}일 정산`);
    // 근무 평가
    enter(stagger(0));
    uiCard(24, 156, 672, 200);
    const pb = perfectBonus(d as Loose as DayTally, tune as Loose as RatingTune); // 완벽 가산점은 점수 위에 적는다: 아래 꼬리표 줄은 네 개로 꽉 찬다
    menuText('근무 평가' + (pb ? ` · 완벽 조리 +${Math.round(pb * 10) / 10}점` : ''), 470, 192, FS.sm, UI.ink2, 'center', false, 420);
    const nw = uiNum(String(Math.round(s.score * easeOut(t / MOTION.count))), 462, 246, FS.display, UI.ink, 'center'); text('점', 462 + nw / 2 + 8, 254, FS.lg, UI.ink2, 'left');
    setFont(FS.xs, true);
    const stats = [['제공', d.served, UI.paper2, UI.ink], ['클레임', d.lost, d.lost ? UI.cherryL : UI.paper2, d.lost ? UI.cherryD : UI.ink], ['폐기', d.wastes, UI.paper2, UI.ink], ['완벽', d.perfects + (d.pperfects || 0), pb ? UI.mintL : UI.paper2, pb ? UI.mintD : UI.ink]].map(a => [`${a[0]} ${a[1]}`, a[2], a[3]]);
    let sx = 470 - (stats.reduce((a, b) => a + Math.ceil(ctx.measureText(b[0]).width) + 28, 0) + 8 * 3) / 2;
    stats.forEach(a => { sx += uiTag(sx, 318, a[0], a[1], a[2]) + 8; });
    enterEnd();
    gradeStamp(s.grade, 148, 258, 78, clamp((t - 0.35) / tune.settleStamp, 0, 1));
    // 매출 정산: 줄이 차례로 나오고 합계가 굴러 올라간다
    enter(stagger(1));
    uiCard(24, 372, 672, 500);
    text('매출 정산', 56, 410, FS.lg, UI.ink, 'left', true);
    const rows = [];
    ITEMS.forEach(id => { if (d.sold[id]) rows.push([`${itemName(id)} × ${d.sold[id]}`, won(priceOf(id) * d.sold[id]), UI.ink]); });
    if (d.discount) rows.push(['세트 할인', '-' + won(d.discount), UI.ink2]);
    if (d.fee) rows.push(['배달비', '+' + won(d.fee), UI.mintD]);
    if (d.bonus && cr) rows.push([`${cr.name}의 계산 솜씨`, '+' + won(d.bonus), UI.mintD]);
    if (d.tips) rows.push(['팁', '+' + won(d.tips), UI.mintD]);
    if (s.wasteCost) rows.push(['폐기', '-' + won(s.wasteCost), UI.cherryD]);
    const lh = Math.min(38, 346 / Math.max(1, rows.length - 1)); // 가장 많은 날(열두 줄)에도 31 은 벌어진다
    if (!rows.length && t > 0.7) menuText('오늘은 매출이 없어요', 360, 620, FS.sm, UI.ink2, 'center');
    rows.forEach((r, i) => {
      const p = easeOut((t - 0.7 - i * 0.06) / tune.uiIn); if (p <= 0) return;
      enter(p); menuText(r[0], 56, 456 + i * lh, FS.sm, r[2] === UI.ink ? UI.ink : UI.ink2, 'left', false, 420); uiNum(r[1], 664, 456 + i * lh, ns, r[2], 'right'); enterEnd();
    });
    fillRect(56, 825, 608, 1.5, UI.line);
    menuText('오늘 매출', 56, 849, FS.md, UI.ink, 'left', true); uiNum(won(s.total * easeOut((t - 0.7) / MOTION.count)), 664, 848, FS.xl, UI.ink, 'right');
    enterEnd();
    // 호감도: 파트너가 카드 왼쪽에서 올라온다
    if (t > 1.5) {
      const p = easeOut((t - 1.5) / tune.uiIn), rise = 1 - easeOut((t - 1.55) / MOTION.pop);
      enter(p);
      uiCard(24, 888, 672, 176);
      if (!cr) { // 혼자 근무한 날: 파트너 칸 대신 안내와 라이더
        text(GU().play.solo, 360, 948, FS.lg, UI.ink, 'center', true);
        menuText(`${STORY.crew[s.rider].name} 호감도 +${s.riderGain} · 배달 ${s.riderPts}건`, 360, 1002, FS.sm, UI.ink2, 'center', false, 620);
      } else {
      ctx.save(); ctx.beginPath(); ctx.roundRect(24, 888, 300, 176, UI.rCard); ctx.clip();
      drawChar(s.partner, gi >= 3 ? 'happy' : gi <= 0 ? 'flustered' : 'smile', 164, 1132 + rise * 40, 260);
      ctx.restore();
      uiTag(478, 922, `${cr.name} 호감도 +${s.gain}`, UI.pink, UI.ink, { align: 'center', size: FS.md, icon: 'heart' });
      at(478, 965, popScale(fxClock - (s.relPop || -9)), () => { // 관계 단계: 올랐으면 앞 단계 표시 → 새 단계
        if (s.after !== s.before) { setFont(FS.lg, true); const w = FS.lg + 6 + ctx.measureText(R[s.after].label).width; relMark(s.before, -w / 2 - 54, 0, FS.md); uiIcon('arrow', -w / 2 - 22, 0, FS.xs, UI.ink2); relLabel(s.after, -w / 2, 0, { size: FS.lg, color: UI.ink, bold: true }); }
        else relLabel(s.after, 0, 0, { size: FS.lg, color: UI.ink, bold: true, align: 'center' });
      });
      menuText(gi >= 3 ? '평가 A 이상! 추가 장면이 열려요' : '평가 A 이상이면 추가 장면이 열려요', 488, 1001, FS.xs, gi >= 3 ? UI.cherryD : UI.ink2, 'center', false, 384);
      fillRect(318, 1019, 340, 1.5, UI.line);
      menuText(`${STORY.crew[s.rider].name} 호감도 +${s.riderGain} · 배달 ${s.riderPts}건`, 488, 1041, FS.xs, UI.ink2, 'center', false, 384);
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
    const avg = gradeAvgName(sv.grades, PROGRESSION.gradePoints); // 반올림해 올라간 평균은 'A-': 명찰 문구의 '평균 A 이상'은 원점수로 잰다
    fillRect(56, 312, 608, 1.5, UI.line); fillRect(359, 330, 1.5, 76, UI.line);
    menuText('평균', 208, 348, FS.xs, UI.ink2, 'center'); text(`${avg} 등급`, 208, 386, FS.lg, UI.ink, 'center', true);
    menuText('이번 주 매출', 512, 348, FS.xs, UI.ink2, 'center'); uiNum(won(sv.sales * easeOut((t - 0.5) / 1)), 512, 386, FS.xl, UI.ink, 'center', 284); // 가운데 세로줄을 덮지 않는 폭
    sv.grades.forEach((g, i) => { const x = 360 + (i - (sv.grades.length - 1) / 2) * 120; menuText(`${i + 1}일`, x, 284, FS.xs, UI.ink2, 'center'); });
    enterEnd();
    sv.grades.forEach((g, i) => gradeStamp(g, 360 + (i - (sv.grades.length - 1) / 2) * 120, 214, 46, clamp((t - 0.25 - i * 0.12) / tune.settleStamp, 0, 1)));
    CREW_IDS.forEach((id, i) => {
      const cr = STORY.crew[id], k = relStage(id), x = 24 + (i % 3) * 228, y = 444 + Math.floor(i / 3) * 196;
      enter(stagger(i + 2));
      uiCard(x, y, 216, 182, { r: UI.rBtn });
      drawPortrait(id, k >= 2 ? 'smile' : 'neutral', x + 8, y + 8, 200, 100, null, { shadow: 0, r: R.sm });
      text(cr.name, x + 16, y + 132, FS.sm, UI.ink, 'left', true); text(RIDERS.includes(id) ? `배달 동행 ${sv.rideCount[id] || 0}회` : `같이 근무 ${sv.count[id] || 0}회`, x + 200, y + 132, FS.xs, UI.ink2, 'right'); // 라이더는 파트너가 아니라 배달을 같이 뛴 날을 센다 (내 정보의 호흡과 같은 집계)
      relLine(id, x + 16, y + 158);
      enterEnd();
    });
    const top = byCloseness(CREW_IDS.filter(id => (RIDERS.includes(id) ? sv.rideCount[id] : sv.count[id]) > 0))[0]; // 같이 일한 크루(라이더는 배달 동행) 가운데 가장 가까운 사람이 한마디
    enter(stagger(8));
    uiCard(24, 842, 672, 150);
    if (top) {
      const w = A.weeklyOf(top), lines = wrap(fill(w.text), 490, FS.md).slice(0, 3);
      drawPortrait(top, w.face, 40, 858, 118, 118, null, { shadow: 0, r: R.md });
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
  keys: { Digit1: 'w0', Digit2: 'w1', Digit3: 'w2', Enter: 'rest' }, // 뒤로 가기에는 아무것도 걸지 않는다: 폰에서 뒤로 쓸다가 주말 약속을 날리지 않게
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
        uiTag(tx, y + 40, ev.place, UI.pink, UI.ink, { icon: 'pin' });
        text(cr.name, tx, y + 86, FS.lg, UI.ink, 'left', true);
        wrap('"' + ((bm(id) && ev.askB) || ev.ask) + '"', 672 - tx, FS.sm).slice(0, n === 3 ? 3 : 5).forEach((l, j) => text(l, tx, y + 128 + j * 30, FS.sm, UI.ink, 'left'));
        relWith(id, tx, y + ch - 34);
      }, { r: R.lg, stroke: UI.line, lw: LW.hair, hold: true });
      enterEnd();
    });
    enter(stagger(n)); uiBtn('rest', 150, 1096, 420, 84, '혼자 푹 쉬기', 'ghost'); enterEnd();
    text(`주말 약속은 ${STORY.rel[2].label} 단계부터 잡을 수 있어요`, 360, 1226, FS.xs, UI.ink2);
  },
};
