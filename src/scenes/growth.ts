// 장면: 3단계의 새 화면 다섯. 난이도 선택(diff), 오늘의 근무(brief), 내 정보(me), 매점(shop), 급여와 심사(payday).
// 배치는 design/gdd/growth-screens.md, 규칙은 src/game/ 의 순수 함수, 글자는 src/content/growth-ui.ts 와 data/*.json.
// 탭·열린 창 같은 보이는 것만의 상태는 모듈 변수(ui)에 둔다: G.state 는 저장과 급여 보고만 건드린다.
import { STORY } from '../content/index';
import { tune } from '../config';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { TOUCH } from '../core/env';
import { ctx } from '../core/screen';
import { UI, clamp, clear, easeOut, fillRect, setFont, text, uiBar, uiCard, uiIcon, uiNum, uiTag, won, wrap } from '../render/art';
import { drawBunny, drawItem } from '../render/figures';
import { sfx } from '../audio/sfx';
import { burst, floatText, fxClock, shake } from '../render/fx';
import { CREW_IDS, PARTNERS, RIDERS } from '../relationship/rel';
import { riderOf, seasonOf, shiftOf, totalDay } from '../shop/calendar';
import { startDay } from '../shop/day';
import { nextWeek, startBefore, startPromotion, startWeekendEns, weekendCrew } from '../narrative/vn';
import { btn, drawChibi, drawPortrait, enter, enterEnd, fitSize, header, menuTag, menuText, popScale, relLabel, routeBadge, stagger, staminaRow, uiBtn, uiDialog, uiRow } from '../render/widgets';
import { goodsCell } from '../render/goods';
import { nextHint } from '../narrative/arc';
import { openedOn } from '../game/unlocks';
import type { OpenTune, Opened } from '../game/unlocks';
import { wonShort } from '../game/money';
import { uiText } from '../settings/index';
import { activeSlot, exportSave, persist } from '../save/save';
import { browserStorage, downloadSave } from './slots';
import { scenes } from './registry';
import { openMemories } from './memories';
import { menuNum, menuTop } from './day';
import { startIntro } from './tutor';
import { FS, LW, MOTION, R } from '../render/tokens';
import { CREW_SKILLS, DIFFICULTY, GU, INCIDENTS, PROGRESSION, SHOP, absentToday, beginShift, todayRider, briefIncident, choiceList, fmt, incDef, incInfo, incSay, openList, pp, ppRo, rankName, shopText, setLen, soloToday, stationName, todayPlan, unlocked, weekMods } from '../shop/growth';
import { closeWeek, PROMO_FLAG } from '../game/growth';
import { gainAff } from '../game/bond';
import { bondCfg, bsave } from '../relationship/bonds';
import { buyGift, buyOwned, buySnack, giftCheck, honorOwned, ownCheck, snackCheck, treatCheck, canBuy } from '../game/economy';
import type { BuyCheck } from '../game/economy';
import { goalReward, goalTarget, rewardKind } from '../game/goals';
import { canPickFocus, canSwapRider, dayWork, gradeAvg, levelProgress, masterySum, reviewPromotion, riderSwapsLeft, unlocksOf } from '../game/progression';
import { riderStyle, specialtyCharges, teamworkLevel, weaknessOf } from '../game/crewskills';
import { DIFFICULTY_IDS, STATION_IDS } from '../game/growth-types';
import type { FocusId, GoalDef, StationId } from '../game/growth-types';

/** 새 화면들의 보이는 상태. back = 돌아갈 장면, tab·page = 고른 탭과 쪽, dlg = 열린 창. */
const ui: { diff: number; meFrom: string; shopFrom: string; meTab: number; shopTab: number; page: number; who: string; dlg: Loose; dlgT: number; msg: string; msgT: number; t: number } =
  { diff: 0, meFrom: 'brief', shopFrom: 'brief', meTab: 0, shopTab: 0, page: 0, who: PARTNERS[0], dlg: null, dlgT: 0, msg: '', msgT: -9, t: 0 };
const wonK = (n: number) => Math.round(n).toLocaleString('en-US') + '원';
function openDlg(d: Loose) { ui.dlg = d; ui.dlgT = fxClock; sfx.tap(); }
function closeDlg() { ui.dlg = null; }
function say(msg: string) { ui.msg = msg; ui.msgT = fxClock; }
function toast() { if (ui.msg && fxClock - ui.msgT < 2.4) uiTag(360, 1136, ui.msg, UI.mintL, UI.ink, { size: FS.xs, h: 44, align: 'center' }); }
const dlgP = () => easeOut((fxClock - ui.dlgT) / MOTION.base);
/** 지갑 캡슐: 흰 알약에 동전과 금액. (x, y) = 오른쪽 끝과 세로 가운데. maxW 를 주면 그 폭을 넘거나 백만 원이 넘을 때 '119만 원' 처럼 줄여 적는다. */
function walletPill(x: number, y: number, maxW = 0) {
  const n = G.state.save.wallet; let s = maxW ? wonShort(n) : wonK(n); setFont(FS.md, true);
  if (maxW && ctx.measureText(s).width + 64 > maxW) s = wonShort(n, 10_000);
  const w = Math.ceil(ctx.measureText(s).width) + 64;
  ctx.fillStyle = UI.card; ctx.beginPath(); ctx.roundRect(x - w, y - 24, w, 48, R.pill); ctx.fill(); ctx.strokeStyle = UI.line; ctx.lineWidth = LW.hair; ctx.stroke();
  uiIcon('coin', x - w + 26, y, 24, UI.brandD); text(s, x - 16, y + 1, FS.md, UI.ink, 'right', true);
}
/** 명찰 조각: 고른 명찰 색의 면, 자석 아이콘, (크면) 버니와 이름·문구. */
function nameTag(x: number, y: number, w: number, h: number, big: boolean, wear = G.state.save.wear) {
  const sv = G.state.save, C = SHOP.cosmetics, tag = C.tag.find(c => c.id === wear.tag) || C.tag[0], mg = C.magnet.find(c => c.id === wear.magnet), ph = C.phrase.find(c => c.id === wear.phrase) || C.phrase[0];
  ctx.fillStyle = (UI as Loose)[tag.color || 'card'] || UI.card; ctx.beginPath(); ctx.roundRect(x, y, w, h, big ? R.lg : R.sm); ctx.fill(); ctx.strokeStyle = UI.line; ctx.lineWidth = LW.hair; ctx.stroke();
  if (mg && mg.icon) uiIcon(mg.icon, x + w - (big ? 30 : 16), y + (big ? 30 : 16), big ? 28 : 18, UI.ink2);
  if (!big) { drawBunny(x + w / 2, y + h / 2 + 4, 0.42); return; }
  drawBunny(x + 44, y + 44, 0.42); uiTag(x + 82, y + 44, rankName(sv.rank), UI.card, UI.ink2);
  text(sv.name, x + w / 2, y + h / 2 + 12, FS.xl, UI.ink, 'center', true);
  text(shopText(ph).name, x + w / 2, y + h - 36, FS.sm, UI.ink2, 'center');
}
/** 탭 줄: (24, 150, 672, 72) 을 n 등분한 버튼. 고른 탭은 브랜드 바탕. */
function tabs(names: string[], sel: number) {
  const w = (672 - (names.length - 1) * 8) / names.length;
  names.forEach((nm, i) => {
    const x = 24 + i * (w + 8), on = i === sel;
    btn('tab' + i, x, 150, w, 72, on ? UI.brand : UI.card, null, () => { text(nm, x + w / 2, 187, FS.md, UI.ink, 'center', true); }, { r: R.md, stroke: on ? UI.brandD : UI.line, lw: LW.hair, shadow: 4, hold: true });
  });
}
function goalName(g: GoalDef) { const sv = G.state.save, p = todayPlan(), n = goalTarget(g, { week: sv.week, len: p ? p.len : 'normal' }), w = STORY.growth && STORY.growth.goals && STORY.growth.goals[g.id]; return fmt(w || g.name, { n, won: wonK(n) }); } // 작성 담당의 이름(growth.goals)이 먼저
function rewardTag(g: GoalDef, x: number, y: number): number { // 폭을 돌려준다
  const k = rewardKind(g), T = GU().brief.reward, r = goalReward(g, G.state.save.rank, PROGRESSION);
  if (k === 'wallet') return menuTag(x, y, fmt(T.wallet, { won: wonK(r.wallet || 0) }), UI.paper2, UI.ink, { align: 'right', icon: 'coin' });
  if (k === 'xp' && r.xp) return menuTag(x, y, fmt(T.xp, { station: stationName(r.xp.station), n: r.xp.n }), UI.mintL, UI.ink, { align: 'right' });
  return r.aff ? menuTag(x, y, fmt(T.aff, { n: r.aff.n }), UI.pinkL, UI.ink, { align: 'right', icon: 'heart' }) : 0;
}
/** 보조 문단: 글자 크기 설정을 따르되 maxLines 줄에 다 들어갈 때까지 줄인다. (x, y) = 첫 줄의 세로 가운데. */
function para(s: string, x: number, y: number, w: number, maxLines: number, o: Loose = {}) {
  let size = uiText(o.size || FS.sm), ls = wrap(s, w, size);
  while (ls.length > maxLines && size > (o.min || FS.xs)) ls = wrap(s, w, --size);
  const gap = o.gap || Math.max(size + 4, 26);
  ls.slice(0, maxLines).forEach((l, j) => text(l, x, y + j * gap, size, o.color || UI.ink2, 'left'));
  return Math.min(ls.length, maxLines);
}
/** 오늘 처음 열린 메뉴와 규칙 (game/unlocks.ts). */
function openedToday(): Opened[] { return openedOn(totalDay(G.state.save), tune as unknown as OpenTune, STORY.seasons); }
/** 열린 것의 이름과 한 줄 설명. 시즌 메뉴는 그 주의 메뉴에서 만든다. */
function openedText(o: Opened): { name: string; line: string } {
  const T = GU().brief.opened, ss = o.id === 'season' ? seasonOf(G.state.save) : null;
  return ss ? { name: ss.name, line: fmt(T.seasonLine, { blurb: ss.blurb, ing: ss.specialName }) } : T[o.id] || { name: '', line: '' };
}

// ---- 난이도 선택 (새 게임) --------------------------------------------------------------------
/** 난이도의 이름·설명과 수치: 글은 작성 담당의 것(growth.difficulty)이 먼저, 없으면 data/difficulty.json. */
export function diffText(id: string): Loose { const L = DIFFICULTY.levels[id as keyof typeof DIFFICULTY.levels], w = (STORY.growth && STORY.growth.difficulty && STORY.growth.difficulty[id]) || {}; return { ...L, name: w.name || L.name, desc: w.desc || L.desc }; }
/** 새 게임: 난이도를 고르는 화면을 연다. 고르면 인트로로 이어진다. */
export function openDiff() { ui.diff = Math.max(0, DIFFICULTY.order.indexOf(DIFFICULTY.default)); G.scene = 'diff'; }
scenes.diff = {
  keys: { Digit1: 'd0', Digit2: 'd1', Digit3: 'd2', Enter: 'go' },
  act(id: string) {
    if (id[0] === 'd' && DIFFICULTY.order[Number(id[1])]) { ui.diff = Number(id[1]); sfx.tap(); }
    else if (id === 'go') { G.state.save.diff = DIFFICULTY.order[ui.diff] || DIFFICULTY.default; sfx.choice(); startIntro(); }
  },
  update(dt: number) { G.state.t += dt; },
  draw() {
    const T = GU().diff;
    menuTop(T.title, T.sub, UI.brandL, 300);
    DIFFICULTY.order.forEach((id, i) => {
      const L = diffText(id), y = 170 + i * 236, on = i === ui.diff;
      enter(stagger(i));
      btn('d' + i, 24, y, 672, 220, UI.card, null, () => {
        setFont(FS.xl, true); const nw = ctx.measureText(L.name).width;
        text(L.name, 56, y + 58, FS.xl, UI.ink, 'left', true);
        if (id === DIFFICULTY.default) uiTag(56 + nw + 14, y + 58, T.pick, UI.brandL, UI.ink);
        wrap(L.desc, 560, FS.sm).slice(0, 2).forEach((l, j) => text(l, 56, y + 106 + j * 30, FS.sm, UI.ink2, 'left'));
        if (L.wageMul > 1) uiTag(664, y + 178, fmt(T.bonus, { n: Math.round((L.wageMul - 1) * 100) }), UI.mintL, UI.ink, { align: 'right' });
        if (on) uiIcon('check', 648, y + 54, 30, UI.brandD); else menuNum(i + 1, 648, y + 54, UI.paper2);
      }, { r: R.lg, stroke: on ? UI.brand : UI.line, lw: on ? LW.bold : LW.hair, hold: true });
      enterEnd();
    });
    enter(stagger(3)); uiBtn('go', 110, 900, 500, 100, T.go, 'primary', { size: FS.xl }); enterEnd();
    text((STORY.growth && STORY.growth.difficulty && STORY.growth.difficulty.note) || T.foot, 360, 1040, FS.xs, UI.ink2);
  },
};

// ---- 오늘의 근무 (2일차부터) -------------------------------------------------------------------
const CAT_COLOR: Record<string, string[]> = { weather: [UI.skyL, UI.ink], promo: [UI.skyL, UI.ink], equipment: [UI.cherryL, UI.cherryD], stock: [UI.cherryL, UI.cherryD] };
function goWork() { // 브리핑 끝: 혼자 근무면 바로 영업, 아니면 파트너 선택
  if (soloToday()) { const xp = beginShift(null); startDay(null, xp); sfx.choice(); startBefore(null as Loose); }
  else { sfx.choice(); G.scene = 'pick'; }
}
scenes.brief = {
  keys: { Enter: 'go', Digit1: 'k0', Digit2: 'k1', Digit3: 'k2', KeyL: 'len', KeyE: 'me', KeyS: 'shop', KeyI: 'inc', KeyP: 'plan', Escape: 'esc' },
  act(id: string) {
    const plan = todayPlan(), def = briefIncident(); if (!plan) { G.scene = 'pick'; return; }
    if (ui.dlg && ui.dlg.kind === 'plan') { // 매장 재량 창: 이번 주 중점, 오늘의 라이더
      const sv = G.state.save;
      if (id.startsWith('fo') || id[0] === 'k') { const f = Object.keys(PROGRESSION.weekFocus)[Number(id.startsWith('fo') ? id[2] : id[1])] as FocusId | undefined; if (f && canPickFocus(sv.rank, sv.day, sv.weekly.focus, PROGRESSION)) { sv.weekly = { ...sv.weekly, focus: f }; sfx.tap(); } }
      else if (id === 'rsw' || id === 'len') swapRider();
      else if (id === 'esc' || id === 'dlg_bg' || id === 'go' || id === 'plan' || id === 'pclose') closeDlg();
      return;
    }
    if (ui.dlg) { // 사건의 선택지 창
      if (id[0] === 'k' || id[0] === 'c') { const x = choiceList(def!)[Number(id[1])]; if (x && x.ok) { plan.choice = x.c.id; sfx.choice(); closeDlg(); } else if (x) sfx.tap(); }
      else if (id === 'esc' || id === 'dlg_bg' || id === 'go') closeDlg();
      return;
    }
    if (id === 'go') goWork();
    else if (id === 'me') openMe('brief');
    else if (id === 'shop') openShop('brief');
    else if (id === 'inc') { if (def && choiceList(def).length) openDlg({ kind: 'inc' }); }
    else if (id === 'plan') { if (unlocked('riderSay') || unlocked('weekFocus')) openDlg({ kind: 'plan' }); }
    else if (id === 'len' || id === 'len0' || id === 'len1') { if (!unlocked('shiftLength')) return; setLen(id === 'len' ? (plan.len === 'normal' ? 'short' : 'normal') : id === 'len0' ? 'normal' : 'short'); sfx.tap(); }
    else if (id.startsWith('pr')) { if (!unlocked('promoMenu')) return; const it = promoItems()[Number(id.slice(2))]; if (it) { plan.promo = plan.promo === it ? null : it; sfx.tap(); } }
    else if (id[0] === 'k' || id[0] === 'g') { const g = plan.goals[Number(id[1])]; if (g) { plan.goal = g; sfx.tap(); } }
  },
  update(dt: number) { G.state.t += dt; },
  draw() {
    const sv = G.state.save, sh = shiftOf(sv), plan = todayPlan(), T = GU().brief;
    clear(UI.paper);
    const fresh = openedToday(), def = plan ? incDef(plan.incident) : null, bdef = plan ? briefIncident() : null, list = bdef ? choiceList(bdef) : [];
    const told = !!bdef || !!(def && def.timing === 'after' && def.announce); // 사건이나 회식 소식이 카드를 쓰는 날: 새로 열린 것은 머리말 아래 한 줄로
    header(`${sv.week}주차 ${sv.day}일 · ${sh.name}조 ${String(sh.hour).padStart(2, '0')}:00`, told && fresh.length ? ' ' : T.sub);
    if (told && fresh.length) menuTag(360, 103, `${fresh[0].id === 'season' ? T.opened.season : T.opened.tag} · ${fresh.map(o => openedText(o).name).join(', ')}`, UI.brandL, UI.ink, { align: 'center', maxW: 460 });
    if (!plan) return;
    // A. 내 줄
    enter(stagger(0));
    uiCard(20, 156, 680, 96);
    nameTag(36, 172, 64, 64, false);
    text(sv.name, 116, 190, FS.lg, UI.ink, 'left', true);
    const rw = uiTag(116, 226, rankName(sv.rank), UI.paper2, UI.ink2); staminaRow(116 + rw + 26, 226, sv.stamina, 0.8);
    walletPill(556, 204, 556 - (116 + rw + 26 + 4 * 22.4 + 24)); // 번개 줄을 덮지 않는 폭
    uiBtn('shop', 572, 170, 112, 68, T.shop, 'ghost', { size: FS.md });
    enterEnd();
    // B. 오늘 소식
    enter(stagger(1));
    uiCard(20, 268, 680, 150);
    if (bdef) {
      const info = incInfo(bdef.id), cc = CAT_COLOR[bdef.category] || [UI.paper2, UI.ink2], ab = absentToday(), call = ab ? incSay(bdef.id, 'call', ab) : null;
      uiTag(44, 300, INCIDENTS.categories[bdef.category] || '', cc[0], cc[1]);
      text(info.title, 44, 334, FS.lg, UI.ink, 'left', true);
      if (call) wrap(call, list.length ? 490 : 630, FS.xs).slice(0, 3).forEach((l, j) => text(l, 44, 362 + j * 23, FS.xs, UI.ink2, 'left')); // 결근한 크루의 메시지
      else para(info.notice, 44, 366, list.length ? 490 : 630, 2);
      if (list.length) {
        if (plan.choice) { menuTag(680, 300, info.choice(plan.choice).label || T.decided, UI.mintL, UI.ink, { align: 'right', icon: 'check', maxW: 460 }); uiBtn('inc', 548, 326, 132, 72, T.change, 'ghost', { size: FS.sm }); }
        else uiBtn('inc', 548, 300, 132, 84, T.decide, 'ghost', { size: FS.md });
      }
    } else if (def && def.timing === 'after' && def.announce) { // 마감 뒤 사건(회식): 고를 것은 없고 알리기만 한다
      const info = incInfo(def.id), cc = CAT_COLOR[def.category] || [UI.pinkL, UI.ink];
      uiTag(44, 300, INCIDENTS.categories[def.category] || T.after, cc[0] || UI.pinkL, cc[1] || UI.ink);
      text(info.title, 44, 334, FS.lg, UI.ink, 'left', true);
      para(info.notice, 44, 366, 630, 2);
    } else if (fresh.length) { // 새 메뉴나 규칙이 열린 날: 그림과 함께 큰 카드로 알린다
      const o = fresh[0], X = openedText(o);
      ctx.fillStyle = UI.brandL; ctx.beginPath(); ctx.roundRect(36, 284, 118, 118, R.md); ctx.fill();
      if (o.id === 'delivery') { ctx.save(); ctx.beginPath(); ctx.roundRect(36, 284, 118, 118, R.md); ctx.clip(); drawChibi(todayRider(), 95, 400, 112); ctx.restore(); } else drawItem(o.id === 'custom' ? 'burger_np' : o.id, 95, o.id === 'season' ? 350 : 343, o.id === 'season' ? 0.95 : 1.05);
      const tw = menuTag(172, 302, o.id === 'season' ? T.opened.season : T.opened.tag, UI.brand, UI.ink);
      if (fresh.length > 1) menuTag(172 + tw + 8, 302, fresh.slice(1).map(x => openedText(x).name).join(', '), UI.brandL, UI.ink, { maxW: 500 - tw - 8 });
      menuText(X.name, 172, 335, FS.lg, UI.ink, 'left', true, 504);
      para(X.line, 172, 366, 504, 2);
    } else {
      const rid = plan.rider || riderOf(sv), rs = riderStyle(rid, teamworkLevel(rid, sv.rideCount[rid] || 0, CREW_SKILLS), CREW_SKILLS);
      text(def && def.id === 'slow_day' ? T.slow : T.quiet, 44, 330, FS.lg, UI.ink, 'left', true);
      if (rs) { // 라이더의 방식: 호흡이 붙어 주문 흐름이 바뀌면 대본의 설명(growth.rider.style), 아니면 팁만
        const flow = rs.maxPending !== undefined || rs.pairChance !== undefined, w = STORY.growth && STORY.growth.rider && STORY.growth.rider.style && STORY.growth.rider.style[rid];
        const line = flow && w ? `${STORY.crew[rid].name}: ${w}` : fmt(GU().riderTip[rs.id] || '', { name: STORY.crew[rid].name });
        para(line, 44, 368, 630, 2);
      }
    }
    enterEnd();
    // C. 근무 길이
    enter(stagger(2));
    uiCard(20, 434, 680, 104);
    text(T.len, 44, 486, FS.md, UI.ink, 'left', true);
    const canLen = unlocked('shiftLength');
    (['normal', 'short'] as const).forEach((k, i) => {
      const S = PROGRESSION.shift[k], x = 250 + i * 220, on = plan.len === k;
      uiBtn('len' + i, x, 450, 210, 72, fmt(T.hours, { name: S.name, h: S.hours }), on && canLen ? 'primary' : 'ghost', { size: FS.sm, disabled: !canLen && !on, r: R.md });
    });
    if (!canLen) uiTag(680, 450, T.lenLock, UI.line, UI.ink2, { align: 'right', icon: 'lock' });
    else if (sv.rank === 1 && sv.lastLen === 'normal' && !sv.flags.seen_len) uiTag(44, 452, T.fresh, UI.cherry, UI.white);
    enterEnd();
    // D. 오늘의 프로모션 (시니어 크루부터)
    let gy = 554;
    if (unlocked('promoMenu')) {
      enter(stagger(3));
      uiCard(20, 554, 680, 96);
      text(T.promo, 44, 602, FS.sm, UI.ink, 'left', true);
      promoItems().forEach((it, k) => {
        const x = 250 + k * 88, on = plan.promo === it;
        btn('pr' + k, x, 566, 80, 72, on ? UI.brandL : UI.paper2, null, () => drawItem(it, x + 40, 602, 0.6), { r: R.sm, stroke: on ? UI.brand : null, lw: LW.bold, shadow: 0, hold: true });
      });
      enterEnd();
      gy = 666;
    }
    // E. 오늘의 목표
    enter(stagger(4));
    uiCard(20, gy, 680, 300);
    text(plan.goals.length ? T.goals : T.goalsNone, 44, gy + 34, FS.md, UI.ink, 'left', true);
    if (plan.goals.length && totalDay(sv) === PROGRESSION.goals.fromDay) uiTag(676, gy + 34, T.fresh, UI.cherry, UI.white, { align: 'right' });
    plan.goals.forEach((gid, i) => {
      const g = PROGRESSION.goals.list.find(x => x.id === gid); if (!g) return;
      const y = gy + 60 + i * 78, on = plan.goal === gid;
      btn('g' + i, 32, y, 656, 72, on ? UI.brandL : UI.card, null, () => {
        if (on) uiIcon('check', 62, y + 36, 24, UI.ink); else menuNum(i + 1, 62, y + 36, UI.paper2);
        const gx = on || !TOUCH ? 92 : 56, rw2 = rewardTag(g, 672, y + 36); menuText(goalName(g), gx, y + 37, FS.md, UI.ink, 'left', true, 672 - rw2 - 12 - gx);
      }, { r: R.md, stroke: on ? UI.brand : UI.line, lw: on ? LW.bold : LW.hair, shadow: 4, hold: true });
    });
    enterEnd();
    enter(stagger(5)); uiBtn('go', 110, 1010, 500, 100, soloToday() ? T.goSolo : T.go, 'primary', { size: FS.xl }); enterEnd();
    const canPlan = unlocked('riderSay') || unlocked('weekFocus');
    enter(stagger(5));
    if (canPlan) { uiBtn('me', 110, 1140, 240, 84, T.me, 'ghost', { size: FS.md }); uiBtn('plan', 370, 1140, 240, 84, T.plan, 'ghost', { size: FS.md }); }
    else uiBtn('me', 210, 1140, 300, 84, T.me, 'ghost', { size: FS.md });
    enterEnd();
    if (ui.dlg && ui.dlg.kind === 'plan') drawPlanDlg();
    else if (ui.dlg && bdef) { // 사건의 선택지. 점장·매니저가 있는 사건은 그 말(boss)을 안내 대신 보여 준다
      const info = incInfo(bdef.id), boss = incSay(bdef.id, 'boss', bdef.id === 'equip_replace' ? 'ask' : null);
      uiDialog(dlgP(), 600, 250 + list.length * 100, info.title, (x, y) => {
        if (boss) wrap(boss, 520, FS.xs).slice(0, 3).forEach((l, j) => text(l, 360, y + 104 + j * 25, FS.xs, UI.ink2, 'center'));
        else wrap(info.notice, 520, FS.sm).slice(0, 2).forEach((l, j) => text(l, 360, y + 112 + j * 28, FS.sm, UI.ink2, 'center'));
        list.forEach((c, j) => {
          const by = y + 180 + j * 100;
          uiBtn('c' + j, 100, by, 520, 84, info.choice(c.c.id).label, plan.choice === c.c.id ? 'primary' : 'ghost', { disabled: !c.ok, size: FS.md });
          if (!c.ok && c.why) uiTag(612, by + 2, c.why, UI.line, UI.ink2, { align: 'right', icon: 'lock' });
        });
      });
    }
  },
};
/** 오늘의 라이더를 바꾸거나(주 perWeek 번) 오늘 바꾼 것을 되돌린다 (재량 riderSay). */
function swapRider() {
  const sv = G.state.save, plan = todayPlan(), def = plan ? incDef(plan.incident) : null; if (!plan) return;
  const base = riderOf(sv), swapped = !!plan.rider && plan.rider !== base, used = sv.weekly.riderSwaps;
  if (!canSwapRider(sv.rank, used, swapped, !!(def && def.when && (def.when as Loose).rider), PROGRESSION)) { sfx.tap(); return; }
  if (swapped) { plan.rider = null; sv.weekly = { ...sv.weekly, riderSwaps: Math.max(0, used - 1) }; }
  else { plan.rider = RIDERS.find(r => r !== base) || null; sv.weekly = { ...sv.weekly, riderSwaps: used + 1 }; }
  sfx.choice();
}
/** 매장 재량 창: 이번 주 중점(부점장), 오늘의 라이더(트레이너). */
function drawPlanDlg() {
  const sv = G.state.save, plan = todayPlan(), T = GU().brief, F = PROGRESSION.weekFocus, ids = Object.keys(F) as FocusId[];
  const hasF = unlocked('weekFocus'), hasR = unlocked('riderSay'), h = 170 + (hasF ? 330 : 0) + (hasR ? 190 : 0);
  uiDialog(dlgP(), 600, h, T.planTitle, (x, y) => {
    let cy = y + 108;
    if (hasF) {
      const can = canPickFocus(sv.rank, sv.day, sv.weekly.focus, PROGRESSION), cur = sv.weekly.focus ? F[sv.weekly.focus] : null;
      text(T.focus, x + 40, cy, FS.md, UI.ink, 'left', true);
      if (!can) uiTag(x + 560, cy, T.focusLock, UI.line, UI.ink2, { align: 'right', icon: 'lock' });
      ids.forEach((f, j) => uiBtn('fo' + j, x + 40, cy + 30 + j * 80, 520, 68, F[f].name, sv.weekly.focus === f ? 'primary' : 'ghost', { size: FS.md, disabled: !can && sv.weekly.focus !== f }));
      wrap(cur ? cur.desc : T.focusNone, 520, FS.xs).slice(0, 2).forEach((l, j) => text(l, x + 40, cy + 292 + j * 24, FS.xs, UI.ink2, 'left'));
      cy += 330;
    }
    if (hasR && plan) {
      const base = riderOf(sv), swapped = !!plan.rider && plan.rider !== base, def = incDef(plan.incident), fixed = !!(def && def.when && (def.when as Loose).rider);
      const other = RIDERS.find(r => r !== base) || base, left = riderSwapsLeft(sv.rank, sv.weekly.riderSwaps, PROGRESSION), ok = canSwapRider(sv.rank, sv.weekly.riderSwaps, swapped, fixed, PROGRESSION);
      text(T.rider, x + 40, cy, FS.md, UI.ink, 'left', true);
      text(STORY.crew[plan.rider || base].name, x + 560, cy, FS.md, UI.ink, 'right', true);
      uiBtn('rsw', x + 40, cy + 30, 520, 72, swapped ? fmt(T.riderBack, { name: ppRo(STORY.crew[base].name) }) : fmt(T.riderSwap, { name: ppRo(STORY.crew[other].name) }), 'ghost', { size: FS.md, disabled: !ok });
      text(fixed ? T.riderFixed : left > 0 || swapped ? fmt(T.riderLeft, { n: left }) : T.riderNone, x + 40, cy + 128, FS.xs, UI.ink2, 'left');
    }
    uiBtn('pclose', x + 160, y + h - 96, 280, 72, T.close, 'primary', { size: FS.md });
  });
}
function promoItems(): string[] { const open = openList(), sv = G.state.save; return PROGRESSION.promo.items.filter(it => (it === 'season' ? !!seasonOf(sv) : it === 'cone' || it === 'double' ? open.includes(it) : true)); }

// ---- 내 정보 -----------------------------------------------------------------------------------
/** 내 정보 화면을 연다. from = 돌아갈 장면. */
export function openMe(from: string) { ui.meFrom = from; ui.meTab = 0; ui.dlg = null; sfx.tap(); G.scene = 'me'; }
/** 꼬리표 여러 개가 한 줄(maxW)에 들어가는 글자 크기 (안쪽 여백 12, 사이 6). */
function tagRowSize(tags: readonly [string, string, string, boolean][], maxW: number) {
  for (let s = uiText(FS.xs); ; s--) { setFont(s, true); const w = tags.reduce((a, t) => a + Math.ceil(ctx.measureText(t[0]).width) + 24 + (t[3] ? s + 6 : 0) + 6, -6); if (w <= maxW || s <= 16) return s; }
}
function reviewRows(y0: number, gap: number, small: boolean) { // 다음 심사의 조건 세 줄 (payday 와 me 가 같이 쓴다)
  const sv = G.state.save, T = GU().payday, pd = G.scene === 'payday' ? G.state.payday : null, rv = pd ? pd.review : reviewPromotion({ rank: sv.rank, workPts: sv.workPts, xp: sv.xp, grades: sv.grades, fails: sv.review.fails }, PROGRESSION);
  if (!rv.next) return rv;
  const c = rv.checks, GR = ['D', 'C', 'B', 'A', 'S'], gname = (v: number) => GR[clamp(Math.round(v), 0, 4)], fs = small ? FS.xs : FS.sm, bx = small ? 260 : 290, bw = small ? 200 : 180;
  const rows: [string, number, number, boolean, string][] = [
    [T.workPts, c.workPts.now, c.workPts.need, c.workPts.ok, fmt(T.pts, { a: c.workPts.now, b: c.workPts.need })],
    // 평균과 기준을 반올림한 등급이 같은데 모자라면 '-' 를 붙인다 (2.6 과 2.8 이 둘 다 A 로 보이지 않게)
    [T.gradeAvg, c.gradeAvg.now, c.gradeAvg.need, c.gradeAvg.ok, sv.grades.length || pd ? fmt(T.avg, { a: gname(c.gradeAvg.now) + (!c.gradeAvg.ok && gname(c.gradeAvg.now) === gname(c.gradeAvg.need) ? '-' : ''), b: gname(c.gradeAvg.need) }) : gname(c.gradeAvg.need) + ' 이상'],
    [T.mastery, c.mastery.now, c.mastery.need, c.mastery.ok, `${c.mastery.now} / ${c.mastery.need}`],
  ];
  const day = (g: string) => dayWork(g, 'normal', PROGRESSION);
  menuText(fmt(T.perDay, { s: day('S'), a: day('A'), b: day('B') }), 664, small ? y0 - 40 : y0 - 58, FS.xs, UI.ink2, 'right', false, small ? 330 : 300); // 근무 점수가 어떻게 쌓이는지: 평가가 좋을수록 많이
  rows.forEach((r, i) => {
    const y = y0 + i * gap;
    if (r[3]) uiIcon('check', 70, y, small ? 20 : 26, UI.mint); else fillRect(60, y - 1.5, 20, 3, UI.ink3);
    menuText(r[0], 96, y + 1, fs, UI.ink, 'left', true, bx - 108);
    uiBar(bx, y - 6, bw, 12, r[2] > 0 ? r[1] / r[2] : 1, r[3] ? UI.mint : UI.brand);
    menuText(r[4], 664, y + 1, fs, r[3] ? UI.mintD : UI.ink2, 'right', true, 664 - bx - bw - 12);
  });
  return rv;
}
scenes.me = {
  keys: { Escape: 'back', Enter: 'back', Digit1: 'tab0', Digit2: 'tab1', Digit3: 'tab2', KeyS: 'shop', KeyG: 'memories' },
  act(id: string) {
    if (ui.dlg) { closeDlg(); return; }
    if (id === 'back') { sfx.cancel(); G.scene = scenes[ui.meFrom] ? ui.meFrom : 'brief'; }
    else if (id.startsWith('tab')) { ui.meTab = clamp(Number(id[3]), 0, 2); sfx.tap(); }
    else if (id === 'shop') openShop('me');
    else if (id === 'memories') openMemories('me');
    else if (id.startsWith('st')) openDlg({ kind: 'perk', station: STATION_IDS[Number(id.slice(2))] });
  },
  update(dt: number) { G.state.t += dt; },
  draw() {
    const sv = G.state.save, T = GU().me, M = PROGRESSION.mastery;
    clear(UI.paper); header(T.title); tabs(T.tabs, ui.meTab);
    if (ui.meTab === 0) {
      enter(stagger(0));
      uiCard(24, 238, 672, 300); nameTag(56, 270, 320, 236, true);
      const title = SHOP.savings.filter(s => sv.owned[s.id]).pop();
      menuText(fmt(T.wage, { won: wonK(PROGRESSION.ranks[sv.rank].wage) }), 408, 310, FS.md, UI.ink, 'left', true, 268);
      menuText(fmt(T.workDays, { n: sv.workDays }), 408, 356, FS.sm, UI.ink2, 'left', false, 268);
      menuText(title ? fmt(T.titleOf, { name: title.title }) : T.noTitle, 408, 398, FS.sm, UI.ink2, 'left', false, 268);
      menuText(`${GU().settings.diff} · ${diffText(sv.diff).name}`, 408, 440, FS.sm, UI.ink2, 'left', false, 268);
      enterEnd();
      enter(stagger(1));
      uiCard(24, 554, 672, 330);
      const n = PROGRESSION.ranks.length;
      fillRect(80, 610, (n - 1) * 112, 4, UI.line); fillRect(80, 610, sv.rank * 112, 4, UI.brand);
      PROGRESSION.ranks.forEach((r, i) => {
        const x = 80 + i * 112, now = i === sv.rank;
        ctx.fillStyle = i <= sv.rank ? UI.brand : UI.line; ctx.beginPath(); ctx.arc(x, 612, now ? 16 : 9, 0, Math.PI * 2); ctx.fill();
        text(r.name, x, 646, fitSize(r.name, uiText(FS.xs), 108, now, 18), now ? UI.ink : UI.ink2, 'center', now);
      });
      const rv = reviewRows(722, 44, true);
      menuText(rv.next ? fmt(T.next, { rank: rv.next.name }) : T.topRank, 56, 682, FS.sm, UI.ink2, 'left', false, rv.next ? 270 : 608);
      let ux = 56; unlocksOf(sv.rank, PROGRESSION).slice(-3).forEach(u => { ux += menuTag(ux, 854, PROGRESSION.unlocks[u].name, UI.brandL, UI.ink, { maxW: 198 }) + 8; });
      enterEnd();
      enter(stagger(2));
      uiCard(24, 900, 672, 256);
      menuText(T.wallet, 56, 934, FS.sm, UI.ink2, 'left'); uiNum(wonK(sv.wallet), 56, 976, FS.xl, UI.ink, 'left');
      menuText(fmt(T.weekPay, { won: wonK(sv.pay.base + sv.pay.grade + sv.pay.tips + sv.pay.extra) }), 56, 1020, FS.sm, UI.ink2, 'left', false, 608);
      const goal = SHOP.savings.find(s => !sv.owned[s.id]) || SHOP.nestEgg;
      uiBar(56, 1058, 400, 14, sv.wallet / goal.price, UI.brand);
      menuText(fmt(T.saving, { name: shopText(goal).name, a: Math.round(sv.wallet).toLocaleString('en-US'), b: goal.price.toLocaleString('en-US') }), 56, 1100, FS.xs, UI.ink2, 'left', false, 406);
      uiBtn('shop', 476, 1066, 196, 72, T.shop, 'ghost', { size: FS.md });
      enterEnd();
    } else if (ui.meTab === 1) {
      STATION_IDS.forEach((st, i) => {
        const y = 238 + i * 128, lp = levelProgress(sv.xp[st] || 0, M.levelXp);
        enter(stagger(i));
        uiRow('st' + i, 24, y, 672, 116, {}, () => {
          const lw = menuTag(340, y + 34, fmt(GU().settle.lv, { n: lp.level }), UI.paper2, UI.ink, { align: 'right' });
          menuText(stationName(st), 48, y + 34, FS.lg, UI.ink, 'left', true, 292 - lw - 12);
          uiBar(48, y + 60, 292, 12, lp.need > 0 ? lp.into / lp.need : 1, UI.mint); // 막대는 칸 전체 폭, 숫자는 그 아래: 서로 덮지 않는다
          menuText(lp.need > 0 ? `${lp.into} / ${lp.need}` : 'MAX', 340, y + 92, FS.xs, UI.ink2, 'right', false, 292);
          (M.perks[st] || []).slice(0, 3).forEach((p, k, all) => { // 편의가 하나나 둘인 구역은 오른쪽에 맞춘다: Lv.6 칸이 한 줄로 선다
            const x = 364 + (3 - all.length + k) * 104, has = lp.level >= p.level;
            ctx.fillStyle = has ? UI.brandL : UI.off; ctx.beginPath(); ctx.roundRect(x, y + 24, 96, 68, R.sm); ctx.fill();
            if (has) { uiIcon('check', x + 48, y + 46, 20, UI.ink); menuText(fmt(T.perkLock, { n: p.level }), x + 48, y + 74, FS.xs, UI.ink, 'center', true); }
            else { uiIcon('lock', x + 48, y + 46, 20, UI.ink2); menuText(fmt(T.perkLock, { n: p.level }), x + 48, y + 74, FS.xs, UI.ink2, 'center'); }
          });
        });
        enterEnd();
      });
    } else {
      CREW_IDS.forEach((id, i) => {
        const y = 238 + i * 152, cr = STORY.crew[id], isRider = RIDERS.includes(id), times = isRider ? sv.rideCount[id] || 0 : sv.count[id] || 0, lv = teamworkLevel(id, times, CREW_SKILLS);
        const at = isRider ? CREW_SKILLS.teamwork.riderAt : (weaknessOf(id, CREW_SKILLS) || {} as Loose).teamworkAt || CREW_SKILLS.teamwork.partnerAt, nextAt = at[lv];
        enter(stagger(i));
        uiCard(24, y, 672, 140);
        drawPortrait(id, 'neutral', 36, y + 12, 116, 116, null, { shadow: 0, r: R.md });
        setFont(FS.lg, true); const nw = ctx.measureText(cr.name).width;
        text(cr.name, 170, y + 28, FS.lg, UI.ink, 'left', true); menuText(cr.role, 170 + nw + 12, y + 30, FS.xs, UI.ink2, 'left', false, 300 - nw);
        menuText(`${fmt(T.teamwork, { n: lv })} · ${nextAt ? fmt(T.times, { a: times, b: nextAt }) : fmt(T.timesMax, { a: times })}`, 680, y + 26, FS.xs, UI.ink, 'right', true, 200); // 호흡 단계와 다음 단계까지
        uiBar(500, y + 41, 180, 8, nextAt ? times / nextAt : 1, UI.mint);
        const sk = CREW_SKILLS.partners[id], rk = CREW_SKILLS.riders[id];
        const nm = sk ? sk.specialty.name : rk ? rk.style.name : '';
        const syn = (sk || rk).synergy.map((s: StationId) => stationName(s)).join('·');
        const tags: [string, string, string, boolean][] = [[nm, UI.brandL, UI.ink, !!sk]]; // 특기 · 약점 · 궁합을 한 줄에
        if (times > 0) { if (sk) tags.push([fmt(T.weak, { name: sk.weakness.name }), UI.paper2, UI.ink2, false]); tags.push([fmt(T.synergy, { list: syn }), UI.mintL, UI.ink, false]); }
        const ts = tagRowSize(tags, 510); let tx = 170;
        for (const [l, bg, fg, ic] of tags) tx += uiTag(tx, y + 70, l, bg, fg, { size: ts, h: 34, pad: 12, icon: ic ? 'bolt' : undefined }) + 6;
        if (!times) menuText(T.unknown, tx + 6, y + 71, FS.xs, UI.ink2, 'left', false, 674 - tx);
        const hint = nextHint(id); // 다음에 무엇을 하면 되는지. 사귀거나 친구로 정한 사이면 지금 사이를 보여 준다
        if (hint) { if (wrap(hint, 510, FS.xs).length > 1) para(hint, 170, y + 101, 510, 2, { size: FS.xs, min: 18, gap: 25, color: UI.ink }); else menuText(hint, 170, y + 112, FS.xs, UI.ink, 'left', false, 510); } // 한 줄이 먼저다: 큰 글자에서는 줄여서라도 한 줄에 둔다
        else { const w = relLabel(id, 170, y + 112, { tag: false, size: uiText(FS.xs) }); routeBadge(id, 170 + w + 12, y + 112); }
        enterEnd();
      });
    }
    uiBtn('back', 40, 1176, 310, 80, T.back, 'ghost', { icon: 'left', size: FS.lg });
    uiBtn('memories', 370, 1176, 310, 80, STORY.p5Ui.title.memories, 'ghost', { size: FS.lg }); // 추억: 크루와 본 장면, 쌓인 사이
    if (ui.dlg && ui.dlg.kind === 'perk') {
      const st: StationId = ui.dlg.station, lv = levelProgress(sv.xp[st] || 0, M.levelXp).level, ps = (M.perks[st] || []).slice(0, 3);
      uiDialog(dlgP(), 620, 180 + ps.length * 150, stationName(st), (x, y) => {
        ps.forEach((p, k) => {
          const py = y + 110 + k * 150, has = lv >= p.level;
          uiTag(x + 40, py, fmt(T.perkLock, { n: p.level }), has ? UI.brand : UI.line, has ? UI.ink : UI.ink2, { icon: has ? 'check' : 'lock' });
          menuText(p.name, x + 150, py + 1, FS.md, has ? UI.ink : UI.ink2, 'left', true, 430);
          para(p.desc, x + 40, py + 40, 540, 3);
        });
      });
    }
  },
};

// ---- 매점 --------------------------------------------------------------------------------------
/** 매점을 연다. from = 돌아갈 장면. 마감 후에 열었으면 저장은 하루가 끝날 때 같이 한다. */
export function openShop(from: string) { ui.shopFrom = from; ui.shopTab = 0; ui.page = 0; ui.dlg = null; ui.msg = ''; sfx.tap(); G.scene = 'shop'; }
/** 지금 영업 전인가 (브리핑이나 파트너 고르기에서 들어왔다). 아니면 마감 후다. */
function preShift() { const from = ui.shopFrom === 'me' ? ui.meFrom : ui.shopFrom; return from === 'brief' || from === 'pick'; }
/** 산 직후에 저장한다. 마감 후에는 정산까지 저장된 날에만 (closing: 이어 하면 마감 후 화면으로 돌아온다). */
function saveNow() { if (preShift() || G.state.save.closing) persist(); }
/** 간식·야식으로 오른 호감도: 바로 친밀로 나눈다 (data/bonds.json sources.snack). */
function snackAff(id: string, n: number) { gainAff(bsave(), id, n, 'snack', bondCfg()); }
function snackState() { const sv = G.state.save; return { wallet: sv.wallet, rank: sv.rank, stamina: sv.stamina, week: sv.week, bought: sv.bought }; }
function whyText(c: BuyCheck, needRank?: number): string {
  const S = GU().shop; if (c.ok) return '';
  return c.why === 'money' ? fmt(S.short, { won: wonK(c.short) }) : c.why === 'owned' ? S.owned : c.why === 'rank' ? fmt(S.rank, { rank: rankName(needRank || 0) }) : c.why === 'full' ? S.full : c.why === 'pending' ? S.pending : c.why === 'honor' ? S.honor : S.limitWeek;
}
/** 물건 설명: 두 줄에 다 들어가는 가장 큰 글자. [크기, 줄들]. */
function descFit(desc: string, w: number): [number, string[]] {
  if (!desc) return [FS.xs, []];
  let s = Math.min(24, uiText(FS.sm)), ls = wrap(desc, w, s);
  while (ls.length > 2 && s > 17) ls = wrap(desc, w, --s);
  return [s, ls.slice(0, 2)];
}
/** 물건 한 줄. 돌려주는 값은 없다: 누르면 act 가 id 로 찾는다. */
function shopRow(id: string, y: number, h: number, name: string, desc: string, price: number, c: BuyCheck, o: Loose = {}) {
  const off = !c.ok;
  uiRow(id, 24, y, 672, h, { locked: off }, () => {
    const cs = h - 24, tx = 36 + cs + 16; // 왼쪽: 물건의 표식 (render/goods.ts)
    goodsCell(id.replace(/^[a-z]+_/, ''), 36, y + 12, cs, off && c.why !== 'owned');
    const tw = c.ok ? menuTag(676, y + h / 2, wonK(price), UI.brand, UI.ink, { align: 'right', size: FS.sm })
      : c.why === 'owned' ? menuTag(676, y + h / 2, o.ownedLabel || GU().shop.owned, UI.mintL, UI.ink, { align: 'right', icon: 'check' })
      : menuTag(676, y + h / 2, o.limit && c.why === 'limit' ? o.limit : whyText(c, o.needRank), UI.line, UI.ink, { align: 'right', icon: c.why === 'rank' ? 'lock' : undefined, maxW: 210 });
    const room = 676 - tw - 14 - tx, [ds, lines] = descFit(desc, room), gap = Math.max(24, ds + 3), dy = Math.round((uiText(FS.lg) + ds) / 2) + 5, ny = lines.length ? y + h / 2 - (lines.length > 1 ? gap + 2 : 14) : y + h / 2 + 1;
    const gw = o.tag ? menuTag(676 - tw - 14, ny, o.tag, UI.pinkL, UI.ink, { align: 'right' }) + 10 : 0;
    menuText(name, tx, ny, FS.lg, off && c.why !== 'owned' ? UI.ink2 : UI.ink, 'left', true, room - gw);
    lines.forEach((l, j) => text(l, tx, ny + dy + j * gap, ds, UI.ink2, 'left'));
  });
}
/** 큰 목표 카드의 위쪽: 표식, 이름, 한 줄 설명. */
function savingHead(it: Loose, y: number) {
  goodsCell(it.id, 40, y + 18, 80);
  menuText(shopText(it).name, 136, y + 34, FS.lg, UI.ink, 'left', true, 536);
  const d = shopText(it).desc; text(d, 136, y + 68, fitSize(d, Math.min(24, uiText(FS.xs)), 540, false, 17), UI.ink2, 'left');
}
/** 큰 목표 카드의 막대와 모은 돈. note 를 주면 금액 옆에 붙인다. */
function savingBar(price: number, y: number, note = '') {
  const w = G.state.save.wallet; uiBar(136, y + 94, 372, 14, w / price, UI.brand);
  menuText(`${Math.round(w).toLocaleString('en-US')} / ${price.toLocaleString('en-US')}${note ? ' · ' + note : ''}`, 136, y + 126, FS.xs, UI.ink2, 'left', false, 372);
}
const GIFT_PAGE = 6;
function affToday(n: number) { // '오늘 같이 일하는 크루': 마감 후면 오늘의 파트너와 라이더, 출근 전이면 오늘의 라이더와(파트너는 정해질 때 받는다)
  const sv = G.state.save;
  if (preShift()) { const r = todayRider(); snackAff(r, n); sv.flags.share_day = totalDay(sv); }
  else { const s = G.state.sum || {}; for (const id of [s.partner, s.rider]) if (id) snackAff(id, n); }
}
function buy(d: Loose) { // 확인 창에서 '사기'
  const sv = G.state.save, S = GU().shop, td = totalDay(sv), before = sv.wallet;
  if (d.kind === 'snack') {
    const it = SHOP.snacks.items.find(x => x.id === d.id)!; if (!snackCheck(it, snackState(), td, tune.staminaStart).ok) return;
    const r = buySnack(it, snackState(), td, tune.staminaStart); sv.wallet = r.wallet; sv.stamina = r.stamina; sv.bought = r.bought;
    if (r.aff) affToday(r.aff.n);
    say(fmt(S.bought, { name: pp(shopText(it).name, '을', '를') }));
  } else if (d.kind === 'treat') {
    const t = SHOP.treat; if (!treatCheck(snackState(), t).ok) return;
    sv.wallet -= t.price; sv.bought = { ...sv.bought, treatWeek: sv.week }; sv.flags[t.flag] = true; for (const id of CREW_IDS) snackAff(id, t.aff.n);
    sv.flags.treat_day = preShift() ? totalDay(sv) : totalDay(sv) + 1; // 출근 전 장면에서 크루가 한마디 한다 (마감 뒤에 샀으면 다음 근무)
    say(fmt(S.bought, { name: pp(shopText(t).name, '을', '를') }));
  } else if (d.kind === 'gift') {
    if (!giftCheck(d.who, d.id, { ...sv }, SHOP.gifts).ok) return;
    const r = buyGift(d.who, d.id, { ...sv }, SHOP.gifts); sv.wallet = r.wallet; sv.giftPending = r.giftPending; sv.giftWeek = r.giftWeek;
    say(S.giftBought);
  } else if (d.kind === 'own') {
    const it = d.item; if (!ownCheck(it, sv).ok) return;
    const r = buyOwned(it, sv); sv.wallet = r.wallet; sv.owned = r.owned;
    if (d.slot) sv.wear = { ...sv.wear, [d.slot]: it.id };
    if (it.flag) sv.flags[it.flag] = true;
    say(it.title ? fmt(S.achieved, { title: shopText(it).title }) : fmt(S.bought, { name: pp(shopText(it).name, '을', '를') }));
  } else if (d.kind === 'nest') {
    const n = SHOP.nestEgg; if (!canBuy(n, sv).ok) return;
    sv.wallet -= n.price; sv.flags[n.flagCount] = (Number(sv.flags[n.flagCount]) || 0) + 1;
    say(fmt(S.bought, { name: pp(shopText(n).name, '을', '를') }));
  }
  sfx.confirm(); floatText('-' + wonK(before - sv.wallet), 610, 150, UI.cherryD);
  saveNow(); // 저장 지점: 구매 직후
}
function gearPages() { return 2; }
scenes.shop = {
  keys: { Escape: 'back', Enter: 'ok', Digit1: 'tab0', Digit2: 'tab1', Digit3: 'tab2', Digit4: 'tab3', ArrowLeft: 'prev', ArrowRight: 'next' },
  act(id: string) {
    const sv = G.state.save, S = GU().shop;
    if (ui.dlg) { if (id === 'buy' || id === 'ok') { const d = ui.dlg; closeDlg(); buy(d); } else if (id === 'cancel' || id === 'back' || id === 'dlg_bg') { closeDlg(); sfx.cancel(); } return; }
    if (id === 'back' || id === 'ok') { sfx.cancel(); G.scene = scenes[ui.shopFrom] ? ui.shopFrom : 'brief'; return; }
    if (id.startsWith('tab')) { ui.shopTab = clamp(Number(id[3]), 0, 3); ui.page = 0; sfx.tap(); return; }
    if (id === 'prev' || id === 'next') { const max = ui.shopTab === 1 ? Math.ceil(SHOP.gifts.items.length / GIFT_PAGE) : ui.shopTab === 2 ? gearPages() : 1; ui.page = clamp(ui.page + (id === 'next' ? 1 : -1), 0, max - 1); sfx.tap(); return; }
    const ask = (d: Loose, name: string, c: BuyCheck, title?: string) => { if (c.ok) openDlg({ ...d, title: title || fmt(S.ask, { name: pp(name, '을', '를') }) }); else { sfx.tap(); say(whyText(c, d.item && d.item.needRank) || S.limitWeek); } };
    if (id.startsWith('sn_')) { const it = SHOP.snacks.items.find(x => x.id === id.slice(3)); if (it) ask({ kind: 'snack', id: it.id }, shopText(it).name, snackCheck(it, snackState(), totalDay(sv), tune.staminaStart)); }
    else if (id === 'treat') ask({ kind: 'treat' }, shopText(SHOP.treat).name, treatCheck(snackState(), SHOP.treat));
    else if (id.startsWith('who_')) { ui.who = id.slice(4); sfx.tap(); }
    else if (id.startsWith('gf_')) { const it = SHOP.gifts.items.find(x => x.id === id.slice(3)); if (it) ask({ kind: 'gift', id: it.id, who: ui.who }, shopText(it).name, giftCheck(ui.who, it.id, { ...sv }, SHOP.gifts), fmt(S.askGift, { who: STORY.crew[ui.who].name, name: pp(shopText(it).name, '을', '를') })); }
    else if (id.startsWith('ge_')) { const it = SHOP.gear.find(x => x.id === id.slice(3)); if (it) ask({ kind: 'own', item: it }, shopText(it).name, ownCheck(it, sv)); }
    else if (id.startsWith('co_')) { // 꾸미기: 가진 것은 바로 달고, 없는 것은 산다
      const [, slot, cid] = id.split(':'), it = (SHOP.cosmetics as Loose)[slot].find((x: Loose) => x.id === cid); if (!it) return;
      if (it.needFlag && !sv.owned[it.id]) { sfx.tap(); say(shopText(it).desc || S.honor); return; } // 난이도 칭호: 사는 것이 아니라 이루면 열린다
      if (sv.owned[it.id] || it.price === 0) { sv.wear = { ...sv.wear, [slot]: it.id }; sfx.tap(); saveNow(); } else ask({ kind: 'own', item: it, slot }, shopText(it).name, ownCheck(it, sv));
    } else if (id.startsWith('sv_')) { const it = SHOP.savings.find(x => x.id === id.slice(3)); if (it) ask({ kind: 'own', item: it }, shopText(it).name, ownCheck(it, sv)); }
    else if (id === 'nest') ask({ kind: 'nest' }, shopText(SHOP.nestEgg).name, canBuy(SHOP.nestEgg, sv));
  },
  update(dt: number) { G.state.t += dt; },
  draw() {
    const sv = G.state.save, S = GU().shop, td = totalDay(sv);
    clear(UI.paper); header(S.title); walletPill(696, 70); tabs(S.tabs, ui.shopTab);
    if (ui.shopTab === 0) {
      const ate = sv.bought.snackDay === td;
      uiCard(24, 238, 672, 84, { shadow: false, fill: UI.paper2 });
      const stw = menuText(S.stamina, 56, 281, FS.sm, UI.ink2, 'left'); staminaRow(56 + stw + 30, 280, sv.stamina, 1);
      menuText(ate ? S.ate : S.notAte, 664, 281, FS.sm, UI.ink2, 'right', false, 360);
      SHOP.snacks.items.forEach((it, i) => { enter(stagger(i)); shopRow('sn_' + it.id, 338 + i * 120, 108, shopText(it).name, shopText(it).desc, it.price, snackCheck(it, snackState(), td, tune.staminaStart), { limit: it.perWeek && sv.bought.shareWeek === sv.week ? S.limitWeek : S.limitDay }); enterEnd(); });
      enter(stagger(4)); shopRow('treat', 338 + SHOP.snacks.items.length * 120, 108, shopText(SHOP.treat).name, shopText(SHOP.treat).desc, SHOP.treat.price, treatCheck(snackState(), SHOP.treat), { limit: S.limitWeek }); enterEnd();
    } else if (ui.shopTab === 1) {
      CREW_IDS.forEach((id, i) => {
        const x = 32 + i * 110, on = id === ui.who, wait = !!sv.giftPending[id], gave = sv.giftWeek[id] === sv.week;
        btn('who_' + id, x, 242, 102, 108, on ? UI.brandL : UI.card, null, () => {
          ctx.globalAlpha *= wait || gave ? 0.45 : 1; drawPortrait(id, 'neutral', x + 8, y0 + 6, 86, 66, null, { shadow: 0, r: R.sm }); ctx.globalAlpha /= wait || gave ? 0.45 : 1;
          menuText(STORY.crew[id].name, x + 51, 330, FS.xs, UI.ink, 'center', true, 94);
        }, { r: R.md, stroke: on ? UI.brand : UI.line, lw: on ? LW.bold : LW.hair, shadow: 0, hold: true });
      });
      const wait = sv.giftPending[ui.who], gave = sv.giftWeek[ui.who] === sv.week, given = sv.gifts[ui.who] || {}, taste = SHOP.gifts.taste[ui.who];
      const items = SHOP.gifts.items.slice(ui.page * GIFT_PAGE, ui.page * GIFT_PAGE + GIFT_PAGE), pages = Math.ceil(SHOP.gifts.items.length / GIFT_PAGE);
      items.forEach((it, i) => {
        const liked = !!taste && (taste.favorite === it.id || it.tags.some(t => taste.likes.includes(t)));
        enter(stagger(i));
        shopRow('gf_' + it.id, 370 + i * 104, 92, shopText(it).name, shopText(it).desc, it.price, giftCheck(ui.who, it.id, { ...sv }, SHOP.gifts), { limit: wait ? S.pending : gave ? S.gaveWeek : S.limitWeek, tag: given[it.id] ? (liked ? S.liked : S.plain) : '' });
        enterEnd();
      });
      pager(pages);
    } else if (ui.shopTab === 2) {
      if (ui.page === 0) {
        text(S.gear, 48, 252, FS.sm, UI.ink2, 'left', true);
        SHOP.gear.slice(0, 7).forEach((it, i) => { enter(stagger(i)); shopRow('ge_' + it.id, 272 + i * 116, 104, shopText(it).name, shopText(it).desc, it.price, ownCheck(it, sv), { needRank: it.needRank }); enterEnd(); });
      } else {
        const C = SHOP.cosmetics;
        nameTag(200, 238, 320, 180, true);
        const cell = (slot: string, it: Loose, x: number, y: number, w: number, h: number, draw: () => void) => {
          const has = !!sv.owned[it.id] || (it.price === 0 && !it.needFlag), on = (sv.wear as Loose)[slot] === it.id;
          btn(`co_:${slot}:${it.id}`, x, y, w, h, on ? UI.brandL : UI.card, null, () => { draw(); if (!has && !it.needFlag) uiTag(x + w - (w > 200 ? 16 : 6), w > 200 ? y + h / 2 : y + h - 16, wonK(it.price), sv.wallet >= it.price ? UI.brand : UI.line, sv.wallet >= it.price ? UI.ink : UI.ink2, { align: 'right', size: FS.xs, h: 28 }); }, { r: R.md, stroke: on ? UI.brand : UI.line, lw: on ? LW.bold : LW.hair, shadow: 4, hold: true });
        };
        C.tag.forEach((it, i) => cell('tag', it, 40 + i * 132, 440, 112, 84, () => { ctx.fillStyle = (UI as Loose)[it.color || 'card']; ctx.beginPath(); ctx.roundRect(40 + i * 132 + 16, 452, 80, 36, R.sm); ctx.fill(); ctx.strokeStyle = UI.line; ctx.lineWidth = LW.hair; ctx.stroke(); }));
        const plain = C.phrase.filter(it => !it.needFlag), honor = C.phrase.filter(it => it.needFlag), wide = plain.length % 2; // 파는 문구는 두 칸씩, 난이도 칭호는 조건까지 한 줄에 하나
        plain.forEach((it, i) => {
          const full = !!wide && i === plain.length - 1, x = 24 + (i % 2) * 340, y = 548 + Math.floor(i / 2) * 84, w = full ? 672 : 332, has = !!sv.owned[it.id] || it.price === 0;
          cell('phrase', it, x, y, w, 72, () => menuText(shopText(it).name, x + 20, y + 37, FS.md, UI.ink, 'left', true, w - 40 - (has ? 0 : 112)));
        });
        honor.forEach((it, i) => {
          const y = 548 + (Math.ceil(plain.length / 2) + i) * 84, has = !!sv.owned[it.id];
          cell('phrase', it, 24, y, 672, 72, () => {
            uiIcon(has ? 'star' : 'lock', 58, y + 36, 24, has ? UI.brandD : UI.ink2);
            menuText(shopText(it).name, 88, y + 24, FS.sm, has ? UI.ink : UI.ink2, 'left', true, 584); menuText(shopText(it).desc, 88, y + 52, FS.xs, UI.ink2, 'left', false, 584);
          });
        });
        C.magnet.forEach((it, i) => cell('magnet', it, 40 + i * 132, 976, 112, 84, () => { if (it.icon) uiIcon(it.icon, 40 + i * 132 + 56, 1006, 30, UI.ink2); else text('-', 40 + i * 132 + 56, 1008, FS.md, UI.ink3); }));
      }
      pager(gearPages(), ui.page === 0 ? 1086 : 1086);
    } else {
      SHOP.savings.forEach((it, i) => {
        const y = 238 + i * 168, c = ownCheck(it, sv), done = !!sv.owned[it.id];
        enter(stagger(i));
        uiCard(24, y, 672, 152, { stroke: c.ok ? UI.brand : null, lw: LW.bold });
        savingHead(it, y);
        if (done) { uiIcon('check', 148, y + 118, 26, UI.mint); menuText(fmt(S.achieved, { title: shopText(it).title }), 174, y + 119, FS.sm, UI.mintD, 'left', true, 490); }
        else { savingBar(it.price, y); uiBtn('sv_' + it.id, 528, y + 86, 144, 54, S.achieve, 'ghost', { size: FS.sm, disabled: !c.ok }); }
        enterEnd();
      });
      const n = SHOP.nestEgg, y = 238 + SHOP.savings.length * 168, c = canBuy(n, sv), cnt = Number(sv.flags[n.flagCount]) || 0;
      uiCard(24, y, 672, 152, { stroke: c.ok ? UI.brand : null, lw: LW.bold });
      savingHead(n, y); savingBar(n.price, y, cnt ? fmt(S.nest, { n: cnt }) : '');
      uiBtn('nest', 528, y + 86, 144, 54, S.achieve, 'ghost', { size: FS.sm, disabled: !c.ok });
    }
    toast();
    uiBtn('back', 190, 1176, 340, 80, S.back, 'ghost', { icon: 'left', size: FS.lg });
    if (ui.dlg) uiDialog(dlgP(), 600, 300, null, (x, y) => {
      wrap(ui.dlg.title, 520, FS.lg, true).slice(0, 2).forEach((l, j, a) => text(l, 360, y + 96 + (j - (a.length - 1) / 2) * 38, FS.lg, UI.ink, 'center', true));
      uiBtn('cancel', x + 40, y + 180, 250, 84, S.cancel, 'ghost'); uiBtn('buy', x + 310, y + 180, 250, 84, S.buy, 'primary');
    });
  },
};
const y0 = 242;
function pager(pages: number, y = 1004) {
  if (pages <= 1) return;
  uiBtn('prev', 196, y, 84, 72, '', 'ghost', { icon: 'left', disabled: ui.page <= 0 }); uiBtn('next', 440, y, 84, 72, '', 'ghost', { icon: 'arrow', disabled: ui.page >= pages - 1 });
  text(fmt(GU().shop.page, { a: ui.page + 1, b: pages }), 360, y + 37, FS.md, UI.ink2, 'center', true);
}

// ---- 급여와 심사 --------------------------------------------------------------------------------
/** 주간 평가 뒤: 한 주를 마감하고(주급 → 지갑, 승진 심사) 급여 화면을 연다. 저장은 다음 주로 넘어갈 때 한다(그 전에 끄면 주간 평가부터 다시 나오고, 급여가 두 번 들어오지 않는다). */
export function openPayday() {
  const sv = G.state.save;
  if (!G.state.payday || G.state.payday.week !== sv.week) {
    const before = sv.wallet, avg = gradeAvg(sv.grades, PROGRESSION.gradePoints), days = sv.pay.days, r = closeWeek(sv, sv.grades, weekMods(), { progression: PROGRESSION, difficulty: DIFFICULTY });
    const honor = DIFFICULTY.order.filter(id => { const f = DIFFICULTY.weekHonor.flags[id]; return !!f && r.report.flags.includes(f) && !sv.flags[f]; }).pop() || null; // 이번 주에 처음 연 난이도 칭호
    Object.assign(sv, r.save);
    for (const f of r.report.flags) sv.flags[f] = true;
    sv.owned = { ...sv.owned, ...honorOwned(sv.flags, SHOP.cosmetics) }; // 어려운 난이도의 칭호는 표시가 서면 바로 내 것
    const keep = browserStorage() && !sv.flags.backup_ask && exportSave(activeSlot()).ok; // 첫 주급날 한 번만: 저장을 파일로 받아 두라고 권한다
    G.state.payday = { ...r.report, week: sv.week, before, after: sv.wallet, avg, days, stamped: false, keep: keep ? 'ask' : null, honor };
  }
  void PROMO_FLAG;
  G.scene = 'payday';
}
/** 어려운 난이도로 한 주를 A 평균 이상으로 마친 날: 점장의 한마디와 새로 열린 명찰 문구. */
function honorCard(id: string, y: number) {
  const it = SHOP.cosmetics.phrase.find(p => p.needFlag && p.needFlag === DIFFICULTY.weekHonor.flags[id as keyof typeof DIFFICULTY.weekHonor.flags]), W = STORY.growth && STORY.growth.review && STORY.growth.review.honor;
  enter(stagger(3));
  uiCard(24, y, 672, 96, { fill: UI.paper2, shadow: false });
  uiIcon('star', 62, y + 26, 26, UI.brandD); menuText(fmt(GU().payday.honor, { name: it ? shopText(it).name : '' }), 86, y + 26, FS.sm, UI.ink, 'left', true, 578);
  para((W && W[id]) || '', 48, y + 54, 616, 2, { size: FS.xs, min: 18, gap: 24, color: UI.ink2 });
  enterEnd();
}
/** 첫 주급날의 권유: 저장을 파일로 받아 두기. 막지 않는다 (확인을 누르면 그냥 지나간다). state = 'ask' | 'done' | 'fail'. */
function keepCard(state: string, y: number) {
  const T = GU().payday.keep, w = 462;
  enter(stagger(3));
  uiCard(24, y, 672, 96, { fill: UI.paper2, shadow: false });
  menuText(T.title, 48, y + 24, FS.sm, UI.ink, 'left', true, w);
  para(state === 'fail' ? T.fail : T.line, 48, y + 52, w, 2, { size: FS.xs, min: 18, gap: 24, color: state === 'fail' ? UI.cherryD : UI.ink2 });
  if (state === 'done') menuTag(676, y + 48, T.done, UI.mintL, UI.ink, { align: 'right', icon: 'check' }); else uiBtn('keep', 526, y + 16, 154, 60, T.go, 'ghost', { size: FS.xs });
  enterEnd();
}
scenes.payday = {
  keys: { Enter: 'next' },
  act(id: string) {
    if (id === 'keep') { const p = G.state.payday; if (p && p.keep) { p.keep = downloadSave(activeSlot()) ? 'done' : 'fail'; if (p.keep === 'done') sfx.confirm(); else sfx.cancel(); } return; }
    if (id !== 'next') return;
    if (G.state.payday && G.state.payday.keep) G.state.save.flags.backup_ask = true; // 받았든 지나쳤든 다시 묻지 않는다
    const p = G.state.payday, next = () => { if (weekendCrew().length) G.scene = 'weekend'; else nextWeek(); }, go = () => { if (!startWeekendEns(next)) next(); }; // 주말 다인 장면이 있으면 먼저
    sfx.choice();
    if (p && p.review.promoted && !p.shown) { p.shown = true; startPromotion(p.review.rank, go); } else go();
  },
  update(dt: number) {
    G.state.t += dt; const p = G.state.payday;
    if (p && !p.stamped && G.state.sceneT > 1.4) { p.stamped = true; if (p.review.promoted) { sfx.stamp(); shake(4, 0.15); burst('confetti', 360, 880, 30); ui.t = fxClock; } else burst('coin', 600, 446, 6); }
  },
  draw() {
    const sv = G.state.save, p = G.state.payday, T = GU().payday, t = G.state.sceneT;
    menuTop(fmt(T.title, { week: sv.week }), `${sv.name} · ${rankName(sv.rank)}`, UI.brandL, 330);
    if (!p) return;
    enter(stagger(0));
    uiCard(24, 136, 672, 384);
    const rows: [string, number][] = [[fmt(T.base, { n: p.days }), p.pay.base], [T.grade, p.pay.grade], [T.tips, p.pay.tips]];
    if (p.pay.extra) rows.push([T.extra, p.pay.extra]);
    if (p.target) rows.push([`${incSay('new_menu_week', 'target', null) || T.target} · ${p.target.sold}/${p.target.n}`, p.target.pay]);
    rows.forEach((r, i) => { menuText(r[0], 56, 186 + i * 40, FS.sm, UI.ink, 'left', false, 430); uiNum(wonK(r[1]), 664, 186 + i * 40, uiText(FS.sm), UI.ink, 'right'); });
    fillRect(56, 396, 608, 1.5, UI.line);
    text(T.total, 56, 446, FS.md, UI.ink, 'left', true); uiNum(wonK(p.total * easeOut((t - 0.4) / MOTION.count)), 664, 442, 56, UI.ink, 'right');
    menuText(fmt(T.wallet, { a: wonK(p.before), b: wonK(p.after) }), 664, 496, FS.xs, UI.ink2, 'right', false, 608);
    enterEnd();
    enter(stagger(1));
    uiCard(24, 536, 672, 420);
    const rv = p.review;
    if (rv.next) {
      menuText(fmt(T.review, { rank: rv.next.name }), 56, 580, FS.lg, UI.ink, 'left', true, 300);
      reviewRows(640, 76, false);
      if (rv.promoted) {
        const k = clamp((t - 1.4) / tune.settleStamp, 0, 1);
        if (k > 0) { ctx.save(); ctx.translate(360, 880); ctx.scale(2 - k * k, 2 - k * k); ctx.scale(popScale(fxClock - ui.t), popScale(fxClock - ui.t)); ctx.globalAlpha *= clamp(k * 2, 0, 1); ctx.fillStyle = UI.brand; ctx.beginPath(); ctx.arc(0, 0, 54, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = UI.brandD; ctx.lineWidth = LW.bold; ctx.stroke(); text(T.stamp, 0, 2, FS.lg, UI.ink, 'center', true); ctx.restore(); }
        if (rv.bonus) uiTag(664, 880, fmt(T.bonus, { won: wonK(rv.bonus) }), UI.mintL, UI.ink, { align: 'right' });
      } else {
        const R2 = (STORY.growth && STORY.growth.review) || {}, c = rv.checks, why = !c.workPts.ok ? 'work' : !c.gradeAvg.ok ? 'grade' : !c.mastery.ok ? 'mastery' : ''; // 무엇이 모자랐는지 한 줄
        menuText((why && R2.fail && R2.fail[why]) || T.fail, 360, 872, FS.sm, UI.ink2, 'center', false, 620);
        if (rv.checks.gradeAvg.relief > 0) menuText(R2.relief || T.relief, 360, 906, FS.xs, UI.ink2, 'center', false, 620);
      }
    } else {
      text(fmt(T.top, { rank: rankName(sv.rank) }), 360, 700, FS.lg, UI.ink, 'center', true);
      text(fmt(GU().me.workDays, { n: sv.workDays }), 360, 760, FS.sm, UI.ink2);
    }
    enterEnd();
    const more = rv.promoted && rv.unlocks.length > 0; // 아래쪽: 새 재량, 난이도 칭호, 저장 보관 권유 가운데 있는 것 둘까지, 그리고 확인 버튼
    const cards = [more ? 'more' : '', p.keep ? 'keep' : '', p.honor ? 'honor' : ''].filter(Boolean).slice(0, 2), at = (k: string) => 972 + cards.indexOf(k) * 108, two = cards.length > 1;
    if (more) {
      enter(stagger(2));
      uiCard(24, 972, 672, 96, { fill: UI.paper2, shadow: false });
      const us = (rv.unlocks as (keyof typeof PROGRESSION.unlocks)[]).map(k => PROGRESSION.unlocks[k]), many = us.length > 1; // 한꺼번에 여러 개가 열리면(트레이너) 이름을 모두 적는다
      text(fmt(T.unlock, { name: many ? `${us.length}가지` : us[0].name }), 56, 1004, FS.md, UI.ink, 'left', true); menuText(many ? us.map(u => u.name).join(', ') : wrap(us[0].desc, 608, FS.xs)[0], 56, 1040, FS.xs, UI.ink2, 'left', false, 608);
      enterEnd();
    }
    if (cards.includes('keep')) keepCard(p.keep, at('keep'));
    if (cards.includes('honor')) honorCard(p.honor, at('honor'));
    enter(stagger(3)); uiBtn('next', 110, two ? 1190 : 1096, 500, two ? 76 : 100, T.ok, 'primary', { size: FS.xl }); enterEnd();
  },
};
void drawChibi; void masterySum; void specialtyCharges;
