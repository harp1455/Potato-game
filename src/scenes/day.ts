import { STORY } from '../content/index';
import { tune } from '../config';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { TOUCH } from '../core/env';
import { backdropPaint } from '../core/backdrop';
import { ctx, view } from '../core/screen';
import { ART } from '../assets/art';
import { UI, setFont, clear, easeOut, fillRect, panel, rr, shade, text, uiBands, uiCard, uiIcon, uiTag, wrap } from '../render/art';
import { drawHeart, drawItem } from '../render/figures';
import { sfx } from '../audio/sfx';
import { fxClock } from '../render/fx';
import { PARTNERS, bm, relStage } from '../relationship/rel';
import { riderOf, seasonOf, shiftOf } from '../shop/calendar';
import { startDay } from '../shop/day';
import { afterActs, afterScene, canInvite, lockedStory, startBefore, startCard, startDate, startEvent, startHoesik } from '../narrative/vn';
import { CREW_SKILLS, GU, SHOP, absentToday, beginShift, fmt, incDef, pp, todayRider } from '../shop/growth';
import { specialtyCharges, teamworkLevel } from '../game/crewskills';
import { castOf } from '../game/incidents';
import { gainAff } from '../game/bond';
import { bondCfg, bsave, tense } from '../relationship/bonds';
import { totalDay } from '../shop/calendar';
import { openMe, openShop } from './growth';
import { btn, dating, drawChibi, drawPortrait, enter, enterEnd, header, menuTag, menuText, relLabel, routeBadge, stagger, staminaRow, uiBtn, uiRow } from '../render/widgets';
import { AFTER, afterFit } from '../render/after-layout';
import { forTense, pickArc } from '../narrative/arc';
import { scenes } from './registry';
import { persist } from '../save/save';
import { FS, LW, R, SP } from '../render/tokens';
import { uiText } from '../settings/index';
// 장면: 파트너 선택, 마감 후 선택 (+ 메뉴 화면이 같이 쓰는 작은 부품)
// ---- 메뉴 화면이 같이 쓰는 작은 부품 (정산·주간 평가·주말도 쓴다) ---------------------------------
// menuNum(n, x, y, bg, fg): 키 번호를 적은 작은 원(지름 28). 키보드가 없는 기기(TOUCH)에서는 그리지 않는다
export function menuNum(n: Loose, x: number, y: number, bg = UI.card, fg = UI.ink) { if (TOUCH) return; ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill(); text(String(n), x, y + 1, FS.xs, fg, 'center', true); }
// menuTop(title, sub, band, bandH): 색 띠가 깔린 화면 머리. 크림 바탕 위쪽에 옅은 색 띠(band)를 크게 깔고 제목(36)과 보조 문구(22)를 얹는다
export function menuTop(title: Loose, sub: Loose, band: Loose, bandH = 330) {
  const back = () => { // 화면 전체(view 범위)에: 색 띠와 줄무늬가 무대 밖 띠에서도 끊기지 않는다
    fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0, UI.paper); fillRect(view.x0, view.y0, view.x1 - view.x0, bandH - view.y0, band);
    ctx.globalAlpha = 0.5; uiBands(view.x0, view.y0, view.x1, bandH, UI.paper, 0); ctx.globalAlpha = 1;
  };
  back(); backdropPaint('menu:' + band + bandH, back);
  text(title, 360, sub ? 56 : 72, FS.xl, UI.ink, 'center', true);
  if (sub) text(sub, 360, 102, FS.sm, UI.ink2, 'center');
}
// relLine(id, x, y): 관계 표시(하트) + 단계 이름 (FS.xs, 보조 글자)
export function relLine(id: string, x: number, y: number, align: CanvasTextAlign = 'left') { relLabel(id, x, y, { align }); }
/** relWith(id, x, y): 관계 표시(하트 + 단계) 옆에 '사귀는 중' 같은 딱지를 나란히 (자리가 넉넉한 카드). */
export function relWith(id: string, x: number, y: number) { const w = relLabel(id, x, y, { tag: false, size: uiText(FS.xs) }); routeBadge(id, x + w + SP.md, y); }

scenes.pick = {
  keys: { Digit1: 'p0', Digit2: 'p1', Digit3: 'p2', Digit4: 'p3', KeyE: 'me', KeyS: 'shop' },
  act(id: string) {
    if (id === 'me') { openMe('pick'); return; }
    if (id === 'shop') { openShop('pick'); return; }
    const k = PARTNERS[Number(id[1])], sv = G.state.save;
    if (!k || id[0] !== 'p' || k === absentToday()) return;
    if (sv.flags.share_day === totalDay(sv)) gainAff(bsave(), k, (SHOP.snacks.items.find(x => x.aff) || { aff: { n: 0 } }).aff!.n, 'snack', bondCfg()); // 출근 전에 돌린 간식: 오늘의 파트너도 받는다
    delete sv.flags.share_day;
    const xp = beginShift(k); // 브리핑 사건의 결과를 입힌다 (설계 3.5)
    startDay(k, xp); sfx.choice(); startBefore(k);
  },
  update(dt: number) { G.state.t += dt; },
  draw() {
    const sv = G.state.save, sh = shiftOf(sv), rid = todayRider(), rc = STORY.crew[rid], ss = seasonOf(sv);
    clear(UI.paper);
    header(`${sv.week}주차 ${sv.day}일 · ${sh.name}조 ${String(sh.hour).padStart(2, '0')}:00`, '오늘 누구랑 일할까요?');
    uiBtn('me', 16, 72, 112, 60, GU().brief.me, 'ghost', { size: FS.sm }); uiBtn('shop', 592, 72, 112, 60, GU().brief.shop, 'ghost', { size: FS.sm });
    // 오늘의 라이더와 시즌 메뉴: 카드 하나에 좌우로
    enter(stagger(0));
    uiCard(20, 156, 680, 88);
    drawChibi(rid, 70, 240, 74);
    text('오늘의 라이더', 118, 184, FS.xs, UI.ink2, 'left'); text(rc.name, 118, 214, FS.lg, UI.ink, 'left', true);
    setFont(FS.lg, true); uiTag(118 + ctx.measureText(rc.name).width + SP.md, 214, rc.station, UI.mintL, UI.ink);
    fillRect(408, 174, 1.5, 52, UI.line);
    G.curSeason = ss;
    if (ss) { drawItem('season', 452, 200, 0.62); text('이번 주 시즌 메뉴', 494, 184, FS.xs, UI.cherryD, 'left'); text(ss.name, 494, 214, FS.md, UI.ink, 'left', true); }
    else { text('시즌 메뉴', 430, 184, FS.xs, UI.ink2, 'left'); text(`${tune.seasonWeek}주차부터 나와요`, 430, 214, FS.sm, UI.ink2, 'left'); }
    enterEnd();
    PARTNERS.forEach((id, i) => {
      const cr = STORY.crew[id], x = 20 + (i % 2) * 350, y = 260 + Math.floor(i / 2) * 458, P = GU().pick;
      const gone = id === absentToday(), love = dating(id), sk = CREW_SKILLS.partners[id], tw = teamworkLevel(id, sv.count[id] || 0, CREW_SKILLS);
      const charges = specialtyCharges(id, { totalDay: totalDay(sv), count: sv.count[id] || 0, streak: sv.streak.partner === id ? sv.streak.n : 0, practice: false }, CREW_SKILLS);
      enter(stagger(i + 1));
      if (gone) { // 오늘 결근: 눌리지 않는다
        uiCard(x, y, 330, 442, { fill: UI.off, r: R.lg, stroke: UI.line, lw: LW.hair, shadow: 0 });
        ctx.globalAlpha *= 0.45; drawPortrait(id, 'neutral', x + 10, y + 10, 310, 262, null, { shadow: 0, r: R.md, zoom: 1.5 }); ctx.globalAlpha /= 0.45;
        uiTag(x + 165, y + 141, P.absent, UI.cherryL, UI.cherryD, { align: 'center', size: FS.md });
        text(cr.full, x + 18, y + 306, FS.lg, UI.ink2, 'left', true);
        enterEnd(); return;
      }
      btn('p' + i, x, y, 330, 442, UI.card, null, () => {
        drawPortrait(id, love ? 'smile' : 'neutral', x + 10, y + 10, 310, 262, null, { shadow: 0, r: R.md, zoom: 1.5 });
        menuNum(i + 1, x + 34, y + 34);
        routeBadge(id, x + 308, y + 34, { align: 'right', size: FS.sm }); // 사귀는 중 · 대답 대기 · 친구 · 절친 · 서운함: 그림 오른쪽 위 (아래 줄의 근무 횟수와 겹치지 않게)
        if (sk && totalDay(sv) >= CREW_SKILLS.specialty.fromDay) uiTag(x + 308, y + 246, charges > 0 ? sk.specialty.name : P.rest, charges > 0 ? UI.brand : UI.line, charges > 0 ? UI.ink : UI.ink2, { align: 'right', icon: charges > 0 ? 'bolt' : undefined, size: FS.xs }); // 특기: 초상 오른쪽 아래
        text(cr.full, x + 18, y + 306, FS.lg, UI.ink, 'left', true); uiTag(x + 312, y + 306, cr.role, UI.paper2, UI.ink2, { align: 'right' });
        uiTag(x + 18, y + 350, cr.station, UI.paper2, UI.ink, { size: FS.sm });
        fillRect(x + 18, y + 382, 294, 1.5, UI.line);
        const rw = relLabel(id, x + 18, y + 410, { tag: false, size: FS.sm, color: love ? UI.pinkD : UI.ink2, bold: love });
        menuText(fmt(P.worked, { n: sv.count[id] || 0 }) + (tw >= 1 ? fmt(P.teamwork, { n: tw }) : ''), x + 312, y + 410, FS.xs, UI.ink2, 'right', false, 294 - rw - SP.md);
      }, { r: R.lg, stroke: love ? UI.pink : UI.line, lw: love ? LW.bold : LW.hair, hold: true });
      enterEnd();
    });
    enter(stagger(5));
    const low = sv.stamina <= tune.staminaLow, sx = low ? 80 : 268;
    text('체력', sx, 1240, FS.sm, UI.ink2, 'right'); staminaRow(sx + 34, 1240, sv.stamina, 1.2);
    if (low) uiTag(sx + 200, 1240, '지쳐서 조리가 느려져요', UI.cherryL, UI.cherryD);
    enterEnd();
  },
};

let saidRef: Loose = null, saidAt = 0; // 마감 후: 아래 한마디가 바뀐 때 (살짝 올라오는 연출용)
scenes.after = { // 마감 후: 누구와 시간을 보낼까
  keys: { Digit1: 'k1', Digit2: 'k2', Digit3: 'k3', Digit4: 'k4', Digit5: 'k5', Digit6: 'k6', Digit7: 'k7', KeyN: 'no', Escape: 'back', KeyE: 'me', KeyS: 'shop' },
  act(id: string) {
    const a = G.state.after, sv = G.state.save, acts = afterActs();
    if (id[0] === 'k') { const x = acts[Number(id[1]) - 1]; if (!x) return; id = x.id; }
    if (id === 'no') { if (!a.request) return; const cr = STORY.crew[a.request.id]; a.said = { id: a.request.id, text: (bm(a.request.id) && cr.laterB) || cr.later }; a.request = null; if (sv.closing) { sv.closing.request = null; persist(); } sfx.tap(); return; } // 거절은 확정: 새로 고침해도 같은 제안이 돌아오지 않는다
    if (id === 'back') { a.mode = 'main'; sfx.tap(); return; }
    if (id === 'me') { openMe('after'); return; }
    if (id === 'shop') { openShop('after'); return; }
    if (id === 'hoesik') { if (a.hoesik && a.mode === 'main') { sfx.choice(); startHoesik(); } return; }
    if (!acts.some(x => x.id === id)) return;
    sfx.choice();
    if (id.startsWith('card_')) startCard(id); // 4단계: 내가 먼저 꺼내는 답, 다 같이 남은 장면
    else if (id.startsWith('ev')) startEvent(a.present[Number(id[2])]);
    else if (id === 'yes') startDate(a.request.id, a.request.type, false);
    else if (id === 'invite') { const can = canInvite(); if (can.length === 1) { a.who = can[0]; a.mode = 'type'; } else a.mode = 'who'; }
    else if (id.startsWith('w_')) { a.who = id.slice(2); a.mode = 'type'; }
    else if (id.startsWith('t_')) { const x = acts.find(y => y.id === id); if (x.locked) { a.said = { id: a.who, text: `${STORY.rel[x.type.rel].label} 단계부터 갈 수 있어요.`, sys: true }; return; } startDate(a.who, x.type.id, true); }
  },
  update(dt: number) { G.state.t += dt; },
  draw() {
    const a = G.state.after, sv = G.state.save, acts = afterActs();
    clear(UI.paper);
    header('마감 후', a.mode === 'main' ? '누구와 시간을 보낼까요?' : a.mode === 'who' ? '누구에게 제안할까요?' : `${STORY.crew[a.who].name}에게 뭘 하자고 할까요?`);
    const own = (x: Loose) => x.kind === 'card' && !!x.who; // 고백의 답, 화해처럼 한 사람에게 가는 카드: 이야기 카드만큼 크게
    const isRow = (x: Loose) => x.kind === 'hoesik' || (x.kind === 'card' && !x.who), PW = 262; // 낮은 줄, 큰 카드의 그림 칸 폭
    let y = 164;
    const fit = afterFit({ rows: acts.filter(isRow).length, big: acts.filter(x => own(x) || x.kind === 'event' || x.kind === 'request' || x.kind === 'who').length, invite: acts.some(x => x.kind === 'invite') }, y, a.said ? 1148 : 1262);
    const CH = fit.h; // 큰 카드의 높이: 몇 장이 떠도 화면 아래(한마디 창이 있으면 그 위)를 넘지 않는다 (render/after-layout.ts)
    if (a.mode === 'main') { uiBtn('me', 16, 72, 112, 60, GU().brief.me, 'ghost', { size: FS.sm }); uiBtn('shop', 592, 72, 112, 60, GU().brief.shop, 'ghost', { size: FS.sm }); }
    acts.forEach((x, i) => {
      const cr = x.who ? STORY.crew[x.who] : null, tx = 38 + PW + 22;
      enter(stagger(i));
      if (x.kind === 'hoesik') { // 회식 날: 맨 위의 낮은 줄
        const hd = incDef(a.hoesik)!, cast = castOf(hd, G.state.sum.plan.param, G.state.sum.partner, G.state.sum.rider), A = GU().after;
        uiRow('hoesik', 24, y, 672, 98, {}, () => {
          if (i < 7) menuNum(i + 1, 62, y + 49);
          cast.slice(0, TOUCH ? 4 : 3).forEach((id: string, k: number) => drawChibi(id, (TOUCH ? 64 : 120) + k * 54, y + 90, 70)); // 번호가 서는 기기에서는 셋까지
          const card = (STORY.incidents && STORY.incidents.hoesik && STORY.incidents.hoesik.card) || {}; // 회식 줄의 글자: 작성 담당의 것이 먼저
          text(card.go || A.hoesik, 300, y + 38, FS.lg, UI.ink, 'left', true); text(card.sub || A.hoesikSub, 300, y + 72, FS.xs, UI.ink2, 'left');
          uiTag(676, y + 49, A.hoesikTag, UI.brand, UI.ink, { align: 'right' });
        });
        y += 112;
      } else if (x.kind === 'card' && !x.who) { // 다인 장면: 회식 줄과 같은 낮은 줄. 나오는 크루의 치비와 장면의 문구
        uiRow(x.id, 24, y, 672, AFTER.row, {}, () => {
          if (i < 7) menuNum(i + 1, 62, y + 49);
          (x.cast || []).slice(0, 3).forEach((id: string, k: number) => drawChibi(id, 120 + k * 54, y + 90, 70));
          menuText(x.label || '', 300, y + 50, FS.md, UI.ink, 'left', true, 376);
        });
        y += AFTER.row + AFTER.gap;
      } else if (x.kind === 'card') { // 내가 먼저 꺼내는 답, 화해: 분홍 테두리의 큰 카드
        const A = GU().after, sc = pickArc(x.who, 'card'), sorry = sc ? sc.gate === 'conflict' || forTense(sc) : tense(x.who), lines = wrap(x.label || '', 672 - tx, FS.lg, true).slice(0, 2), ly = y + CH * 0.52 - (lines.length - 1) * 17;
        btn(x.id, 24, y, 672, CH, UI.card, null, () => {
          drawPortrait(x.who, sorry ? 'neutral' : 'shy', 38, y + 14, PW, CH - 28, null, { shadow: 0, r: R.md });
          if (i < 7) menuNum(i + 1, 62, y + 38);
          menuTag(tx, y + CH * 0.22, sorry ? A.sorryTag : A.answerTag, UI.pink, UI.ink, { icon: 'heart' });
          lines.forEach((l, j) => text(l, tx, ly + j * 34, FS.lg, UI.ink, 'left', true));
          relWith(x.who, tx, y + CH * 0.82);
        }, { r: R.lg, stroke: UI.pink, lw: LW.bold, hold: true });
        y += CH + AFTER.gap;
      } else if (x.kind === 'invite' && fit.slimInvite) { // 자리가 모자란 날의 제안하기: 낮은 줄
        const can = canInvite();
        uiRow('invite', 24, y, 672, AFTER.row, {}, () => {
          if (i < 7) menuNum(i + 1, 62, y + 49);
          can.slice(0, 2).forEach((id: string, k: number) => drawChibi(id, 130 + k * 62, y + 90, 76));
          text('내가 먼저 제안하기', 300, y + 36, FS.lg, UI.ink, 'left', true);
          menuText('커피 · 산책 · 밥 · 술 한잔', 300, y + 70, FS.xs, UI.ink2, 'left', false, 376);
        });
        y += AFTER.row + AFTER.gap;
      } else if (x.kind === 'back') { uiBtn('back', 190, y + 4, 340, 80, '돌아가기', 'ghost', { icon: 'left', size: FS.lg }); y += 100; }
      else if (x.kind === 'type') { // 약속 종류: 낮은 줄
        const went = sv.dates[x.who + ':' + x.type.id];
        uiRow(x.id, 24, y, 672, 98, { locked: x.locked }, () => {
          if (i < 7) menuNum(i + 1, 62, y + 49, x.locked ? UI.line : UI.brand, x.locked ? UI.ink2 : UI.ink);
          text(x.type.name, TOUCH ? 52 : 96, y + 50, FS.lg, x.locked ? UI.ink2 : UI.ink, 'left', true);
          if (x.locked) uiTag(676, y + 49, `${STORY.rel[x.type.rel].label} 단계부터`, UI.line, UI.ink2, { align: 'right', icon: 'lock' });
          else {
            const tw = went ? uiTag(676, y + 49, '가 본 적 있어요', UI.mintL, UI.ink, { align: 'right', icon: 'check' }) : uiTag(676, y + 49, '아직 안 가 봤어요', UI.paper2, UI.ink2, { align: 'right' });
            const cost = SHOP.dateCost[x.type.id] || 0; if (cost) text(cost.toLocaleString('en-US') + '원', 676 - tw - 12, y + 50, FS.xs, UI.ink2, 'right'); // 내가 청하면 전액. 모자라도 잠그지 않는다
          }
        });
        y += 112;
      } else { // 사람이 나오는 큰 카드
        const req = x.kind === 'request', rb = CH < 190 ? 52 : 60, talk = x.kind === 'event' ? afterScene(x.who).arc : null; // rb = 제안 버튼의 높이
        btn(x.id, 24, y, 672, CH, UI.card, null, () => {
          if (cr) drawPortrait(x.who, req ? 'smile' : 'neutral', 38, y + 14, PW, CH - 28, null, { shadow: 0, r: R.md });
          else { // 내가 먼저 제안하기: 오늘 제안할 수 있는 크루의 치비가 나란히 서고 그 위에 작은 하트가 떠 있다
            const can = canInvite(), bh = CH - 28, n = Math.max(1, can.length), ch = Math.min(bh * 0.8, PW / n * 1.15);
            rr(38, y + 14, PW, bh, R.md, UI.pinkL, null);
            ctx.save(); ctx.beginPath(); ctx.roundRect(38, y + 14, PW, bh, R.md); ctx.clip();
            rr(38, y + 14 + bh - 30, PW, 30, 0, '#ffd0de', null);
            can.forEach((id: Loose, k: Loose) => { const cx = 38 + PW * (k + 0.5) / n; if (ART.chibi && ART.chibi[id]) drawChibi(id, cx, y + 14 + bh - 8, ch); else drawPortrait(id, 'smile', cx - ch * 0.42, y + 14 + bh - ch * 0.84 - 10, ch * 0.84, ch * 0.84, null, { shadow: 0, r: R.sm }); });
            const hb = Math.sin(G.state.t * 2.2) * 3;
            if (can.length > 1) drawHeart(38 + PW / 2, y + 44 + hb, 1.1); else { drawHeart(38 + PW - 34, y + 46 + hb, 1.0); drawHeart(38 + 30, y + 70 - hb, 0.7); }
            ctx.restore();
          }
          menuNum(i + 1, 62, y + 38);
          if (x.kind === 'event') {
            const next = afterScene(x.who), lock = lockedStory(x.who), withName = pp(cr.name, '과', '와'); // 실제로 열릴 장면과 같은 판단으로 표시한다
            text(cr.rider ? `${withName} 뒷문에서` : `${withName} 마감 정리`, tx, y + CH * 0.26, FS.lg, UI.ink, 'left', true);
            const my = y + CH * (lock && CH >= AFTER.roomy ? 0.46 : 0.52);
            if (next.story) menuTag(tx, my, '새로운 이야기', UI.cherry, UI.white);
            else if (next.arc) menuTag(tx, my, next.arc.gate === 'conflict' ? GU().after.sorryTag : '할 말이 있어 보여요', UI.pink, UI.ink, { icon: 'heart' }); // 답·관계 진전·화해 장면이 기다린다 (내용은 알리지 않는다)
            else menuText(next.daily ? '소소한 일상' : '같이 퇴근하기', tx, my, FS.sm, UI.ink2, 'left', false, 672 - tx);
            if (lock && CH >= AFTER.roomy) menuText(`다음 이야기는 ${STORY.rel[lock.rel].label}부터`, tx, y + CH * 0.62, FS.xs, UI.ink2, 'left', false, 672 - tx);
            relWith(x.who, tx, y + CH * 0.82);
          } else if (req) {
            const D = STORY.dates[x.who][a.request.type], tn = STORY.dateTypes.find((t: Loose) => t.id === a.request.type).name;
            const tw = uiTag(tx, y + 38, '제안', UI.pink, UI.ink);
            text(`${cr.name} · ${tn}`, tx + tw + 10, y + 39, FS.lg, UI.ink, 'left', true);
            const room = Math.max(1, Math.floor((CH - rb - 18 - 68) / 28)); // 버튼 위에 들어가는 줄 수
            wrap('"' + ((bm(x.who) && D.askB) || D.ask) + '"', 672 - tx, FS.sm).slice(0, Math.min(3, room)).forEach((l, j) => text(l, tx, y + 82 + j * 28, FS.sm, UI.ink, 'left'));
          } else if (x.kind === 'invite') {
            text('내가 먼저 제안하기', tx, y + CH * 0.36, FS.lg, UI.ink, 'left', true);
            const can = canInvite();
            text(can.map((id: Loose) => STORY.crew[id].name).join(', ') + '한테 먼저 말 걸기', tx, y + CH * 0.55, FS.sm, UI.ink2, 'left');
            menuTag(tx, y + CH * 0.75, '커피 · 산책 · 밥 · 술 한잔', UI.pinkL, UI.ink, { maxW: 672 - tx });
          } else { // who
            text(`${cr.name}에게 제안하기`, tx, y + CH * 0.38, FS.lg, UI.ink, 'left', true);
            relWith(x.who, tx, y + CH * 0.62);
          }
        }, { r: R.lg, stroke: req || talk ? UI.pink : UI.line, lw: req || talk ? LW.base : LW.hair, hold: true });
        if (req) { // 제안 카드: 흰 카드에 분홍 테두리, 같은 크기의 버튼 둘 (카드 어디를 눌러도 같이 간다)
          uiBtn('yes', tx, y + CH - rb - 18, 150, rb, '같이 가기', 'pink', { size: FS.sm, lip: 4, zone: false });
          uiBtn('no', tx + 162, y + CH - rb - 18, 150, rb, '다음에', 'ghost', { size: FS.sm, lip: 4 });
        }
        y += CH + AFTER.gap;
      }
      enterEnd();
    });
    if (a.said) { // 아래 한마디: 크루의 대답이나 잠긴 약속 안내
      if (saidRef !== a.said) { saidRef = a.said; saidAt = fxClock; }
      const cr = STORY.crew[a.said.id], lines = wrap(a.said.sys ? a.said.text : `"${a.said.text}"`, 520, FS.sm).slice(0, 2);
      enter(easeOut((fxClock - saidAt) / tune.uiIn));
      panel(24, 1156, 672, 96, UI.rCard, UI.navy, null, { shadow: 0 });
      if (a.said.sys) uiIcon('lock', 82, 1204, 32, UI.white); else drawPortrait(a.said.id, 'smile', 40, 1168, 84, 72, null, { shadow: 0, r: R.md });
      if (!a.said.sys && lines.length < 2) { const w = uiTag(144, 1204, cr.name, cr.color, UI.white); text(lines[0], 144 + w + 12, 1205, FS.sm, UI.white, 'left'); }
      else lines.forEach((l, j, arr) => text(l, a.said.sys ? 122 : 144, 1205 + (j - (arr.length - 1) / 2) * 30, FS.sm, UI.white, 'left'));
      enterEnd();
    }
  },
};
