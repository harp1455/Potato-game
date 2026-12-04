import { STORY } from '../content/index';
import { tune } from '../config';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { W } from '../core/env';
import { ctx } from '../core/screen';
import { ART } from '../assets/art';
import { UI, clear, easeOut, fillRect, panel, rr, shade, text, uiBands, uiCard, uiIcon, uiTag, wrap } from '../render/art';
import { drawHeart, drawItem } from '../render/figures';
import { sfx } from '../audio/sfx';
import { fxClock } from '../render/fx';
import { PARTNERS, bm, relIdx, relOf } from '../relationship/rel';
import { riderOf, seasonOf, shiftOf } from '../shop/calendar';
import { startDay } from '../shop/day';
import { afterActs, lockedStory, nextStory, startBefore, startDate, startEvent } from '../narrative/vn';
import { btn, drawChibi, drawPortrait, enter, enterEnd, header, stagger, staminaRow, uiBtn } from '../render/widgets';
import { scenes } from './registry';
// 장면: 파트너 선택, 마감 후 선택 (+ 메뉴 화면이 같이 쓰는 작은 부품)
// ---- 메뉴 화면이 같이 쓰는 작은 부품 (정산·주간 평가·주말도 쓴다) ---------------------------------
// menuNum(n, x, y, bg, fg): 키 번호를 적은 작은 원(지름 28)
export function menuNum(n: Loose, x: number, y: number, bg = UI.card, fg = UI.ink) { ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill(); text(String(n), x, y + 1, 20, fg, 'center', true); }
// menuTop(title, sub, band, bandH): 색 띠가 깔린 화면 머리. 크림 바탕 위쪽에 옅은 색 띠(band)를 크게 깔고 제목(36)과 보조 문구(22)를 얹는다
export function menuTop(title: Loose, sub: Loose, band: Loose, bandH = 330) {
  clear(UI.paper); fillRect(0, 0, W, bandH, band);
  ctx.globalAlpha = 0.5; uiBands(0, 0, W, bandH, UI.paper, 0); ctx.globalAlpha = 1;
  text(title, 360, sub ? 56 : 72, 36, UI.ink, 'center', true);
  if (sub) text(sub, 360, 102, 22, UI.ink2, 'center');
}
// relLine(id, x, y): 관계 이모지 + 단계 이름 (20, 보조 글자)
export function relLine(id: string, x: number, y: number, align: CanvasTextAlign = 'left') { const R = relOf(id); text(`${R.e} ${R.label}`, x, y, 20, UI.ink2, align); }

scenes.pick = {
  keys: { Digit1: 'p0', Digit2: 'p1', Digit3: 'p2', Digit4: 'p3' },
  act(id: string) { const k = PARTNERS[Number(id[1])]; if (k) { startDay(k); sfx.choice(); startBefore(k); } },
  update(dt: number) { G.state.t += dt; },
  draw() {
    const sv = G.state.save, sh = shiftOf(sv), rid = riderOf(sv), rc = STORY.crew[rid], ss = seasonOf(sv);
    clear(UI.paper);
    header(`${sv.week}주차 ${sv.day}일 · ${sh.name}조 ${String(sh.hour).padStart(2, '0')}:00`, '오늘의 파트너를 선택하세요');
    // 오늘의 라이더와 시즌 메뉴: 카드 하나에 좌우로
    enter(stagger(0));
    uiCard(20, 156, 680, 88);
    drawChibi(rid, 70, 240, 74);
    text('오늘의 라이더', 118, 184, 20, UI.ink2, 'left'); text(rc.name, 118, 214, 26, UI.ink, 'left', true);
    uiTag(118 + 26 * rc.name.length + 12, 214, rc.station, UI.mintL, UI.mintD);
    fillRect(408, 174, 1.5, 52, UI.line);
    G.curSeason = ss;
    if (ss) { drawItem('season', 452, 200, 0.62); text('이번 주 시즌 메뉴', 494, 184, 20, UI.cherryD, 'left'); text(ss.name, 494, 214, 24, UI.ink, 'left', true); }
    else { text('시즌 메뉴', 430, 184, 20, UI.ink2, 'left'); text(`${tune.seasonWeek}주차부터 나와요`, 430, 214, 22, UI.ink3, 'left'); }
    enterEnd();
    PARTNERS.forEach((id, i) => {
      const cr = STORY.crew[id], x = 20 + (i % 2) * 350, y = 260 + Math.floor(i / 2) * 458;
      enter(stagger(i + 1));
      btn('p' + i, x, y, 330, 442, UI.card, null, () => {
        drawPortrait(id, 'neutral', x + 10, y + 10, 310, 262, null, { shadow: 0, r: 16, zoom: 1.5 });
        menuNum(i + 1, x + 34, y + 34);
        text(cr.full, x + 18, y + 306, 28, UI.ink, 'left', true); uiTag(x + 312, y + 306, cr.role, UI.paper2, UI.ink2, { align: 'right' });
        uiTag(x + 18, y + 350, cr.station, shade(cr.color, 0.8), shade(cr.color, -0.45), { size: 22 });
        fillRect(x + 18, y + 382, 294, 1.5, UI.line);
        relLine(id, x + 18, y + 410); text(`같이 근무 ${sv.count[id]}회`, x + 312, y + 410, 20, UI.ink2, 'right');
      }, { r: UI.rCard, stroke: UI.line, lw: 1.5 });
      enterEnd();
    });
    enter(stagger(5));
    const low = sv.stamina <= tune.staminaLow, sx = low ? 150 : 268;
    text('체력', sx, 1240, 22, UI.ink2, 'right'); staminaRow(sx + 34, 1240, sv.stamina, 1.2);
    if (low) uiTag(sx + 200, 1240, '지쳐서 조리가 느려져요', UI.cherryL, UI.cherryD);
    enterEnd();
  },
};

let saidRef: Loose = null, saidAt = 0; // 마감 후: 아래 한마디가 바뀐 때 (살짝 올라오는 연출용)
scenes.after = { // 마감 후: 누구와 시간을 보낼까
  keys: { Digit1: 'k1', Digit2: 'k2', Digit3: 'k3', Digit4: 'k4', Digit5: 'k5', Digit6: 'k6', KeyN: 'no', Escape: 'back' },
  act(id: string) {
    const a = G.state.after, sv = G.state.save, acts = afterActs();
    if (id[0] === 'k') { const x = acts[Number(id[1]) - 1]; if (!x) return; id = x.id; }
    if (id === 'no') { if (!a.request) return; const cr = STORY.crew[a.request.id]; a.said = { id: a.request.id, text: (bm(a.request.id) && cr.laterB) || cr.later }; a.request = null; sfx.tap(); return; }
    if (id === 'back') { a.mode = 'main'; sfx.tap(); return; }
    if (!acts.some(x => x.id === id)) return;
    sfx.choice();
    if (id.startsWith('ev')) startEvent(a.present[Number(id[2])]);
    else if (id === 'yes') startDate(a.request.id, a.request.type, false);
    else if (id === 'invite') { const can = a.present.filter((p: Loose) => relIdx(sv.aff[p]) >= 1); if (can.length === 1) { a.who = can[0]; a.mode = 'type'; } else a.mode = 'who'; }
    else if (id.startsWith('w_')) { a.who = id.slice(2); a.mode = 'type'; }
    else if (id.startsWith('t_')) { const x = acts.find(y => y.id === id); if (x.locked) { a.said = { id: a.who, text: `${STORY.rel[x.type.rel].label} 단계부터 갈 수 있어요.`, sys: true }; return; } startDate(a.who, x.type.id, true); }
  },
  update(dt: number) { G.state.t += dt; },
  draw() {
    const a = G.state.after, sv = G.state.save, acts = afterActs();
    clear(UI.paper);
    header('마감 후', a.mode === 'main' ? '누구와 시간을 보낼까요?' : a.mode === 'who' ? '누구에게 제안할까요?' : `${STORY.crew[a.who].name}에게 뭘 하자고 할까요?`);
    const CH = 232, PW = 262; // 큰 카드의 높이와 그림 칸의 폭
    let y = 164;
    acts.forEach((x, i) => {
      const cr = x.who ? STORY.crew[x.who] : null, tx = 38 + PW + 22;
      enter(stagger(i));
      if (x.kind === 'back') { uiBtn('back', 190, y + 4, 340, 80, '돌아가기', 'ghost', { icon: 'left', size: 26 }); y += 100; }
      else if (x.kind === 'type') { // 약속 종류: 낮은 줄
        const went = sv.dates[x.who + ':' + x.type.id];
        btn(x.id, 24, y, 672, 98, x.locked ? UI.paper2 : UI.card, null, () => {
          if (i < 6) menuNum(i + 1, 62, y + 49, x.locked ? UI.line : UI.brand, x.locked ? UI.ink2 : UI.ink);
          text(x.type.name, 96, y + 50, 28, x.locked ? UI.ink3 : UI.ink, 'left', true);
          if (x.locked) uiTag(676, y + 49, `${STORY.rel[x.type.rel].label} 단계부터`, UI.line, UI.ink2, { align: 'right', icon: 'lock' });
          else if (went) uiTag(676, y + 49, '가 본 적 있어요', UI.mintL, UI.mintD, { align: 'right', icon: 'check' });
          else uiTag(676, y + 49, '아직 안 가 봤어요', UI.cherryL, UI.cherryD, { align: 'right' });
        }, { r: UI.rBtn, stroke: UI.line, lw: 1.5, shadow: x.locked ? 0 : 6 });
        y += 112;
      } else { // 사람이 나오는 큰 카드
        const req = x.kind === 'request';
        btn(x.id, 24, y, 672, CH, req ? UI.pinkL : UI.card, null, () => {
          if (cr) drawPortrait(x.who, req ? 'smile' : 'neutral', 38, y + 14, PW, CH - 28, null, { shadow: 0, r: 16 });
          else { // 내가 먼저 제안하기: 오늘 제안할 수 있는 크루의 치비가 나란히 서고 그 위에 작은 하트가 떠 있다
            const can = a.present.filter((p: Loose) => relIdx(sv.aff[p]) >= 1), bh = CH - 28, n = Math.max(1, can.length), ch = Math.min(bh * 0.8, PW / n * 1.15);
            rr(38, y + 14, PW, bh, 16, UI.pinkL, null);
            ctx.save(); ctx.beginPath(); ctx.roundRect(38, y + 14, PW, bh, 16); ctx.clip();
            rr(38, y + 14 + bh - 30, PW, 30, 0, '#ffd0de', null);
            can.forEach((id: Loose, k: Loose) => { const cx = 38 + PW * (k + 0.5) / n; if (ART.chibi && ART.chibi[id]) drawChibi(id, cx, y + 14 + bh - 8, ch); else drawPortrait(id, 'smile', cx - ch * 0.42, y + 14 + bh - ch * 0.84 - 10, ch * 0.84, ch * 0.84, null, { shadow: 0, r: 14 }); });
            const hb = Math.sin(G.state.t * 2.2) * 3;
            if (can.length > 1) drawHeart(38 + PW / 2, y + 44 + hb, 1.1); else { drawHeart(38 + PW - 34, y + 46 + hb, 1.0); drawHeart(38 + 30, y + 70 - hb, 0.7); }
            ctx.restore();
          }
          menuNum(i + 1, 62, y + 38);
          if (x.kind === 'event') {
            const isNew = !!nextStory(x.who), lock = lockedStory(x.who);
            text(cr.rider ? `${cr.name}와 뒷문에서` : `${cr.name}와 마감 정리`, tx, y + 62, 28, UI.ink, 'left', true);
            if (isNew) uiTag(tx, y + 110, '새로운 이야기', UI.cherry, '#ffffff');
            else text('소소한 일상', tx, y + 110, 22, UI.ink2, 'left');
            if (lock) text(`다음 이야기는 ${STORY.rel[lock.rel].label}부터`, tx, y + 140, 20, UI.ink3, 'left');
            relLine(x.who, tx, y + 186);
          } else if (req) {
            const D = STORY.dates[x.who][a.request.type], tn = STORY.dateTypes.find((t: Loose) => t.id === a.request.type).name;
            const tw = uiTag(tx, y + 38, '제안', UI.pink, '#ffffff');
            text(`${cr.name} · ${tn}`, tx + tw + 10, y + 39, 26, UI.ink, 'left', true);
            wrap('"' + ((bm(x.who) && D.askB) || D.ask) + '"', 672 - tx, 22).slice(0, 3).forEach((l, j) => text(l, tx, y + 84 + j * 28, 22, UI.ink, 'left'));
            text('터치해서 같이 가기', tx, y + CH - 46, 20, UI.pinkD, 'left');
          } else if (x.kind === 'invite') {
            text('내가 먼저 제안하기', tx, y + 88, 28, UI.ink, 'left', true);
            const can = a.present.filter((p: Loose) => relIdx(sv.aff[p]) >= 1);
            text(can.map((id: Loose) => STORY.crew[id].name).join(', ') + '에게 약속을 청해요', tx, y + 130, 22, UI.ink2, 'left');
            uiTag(tx, y + 172, '커피 · 산책 · 밥 · 술 한잔', UI.pinkL, UI.pinkD, { size: 20 });
          } else { // who
            text(`${cr.name}에게 제안하기`, tx, y + 88, 28, UI.ink, 'left', true);
            relLine(x.who, tx, y + 132);
          }
        }, { r: UI.rCard, stroke: req ? false : UI.line, lw: 1.5 });
        if (req) uiBtn('no', 548, y + CH - 78, 132, 60, '다음에', 'ghost', { size: 22, lip: 4 });
        y += CH + 14;
      }
      enterEnd();
    });
    if (a.said) { // 아래 한마디: 크루의 대답이나 잠긴 약속 안내
      if (saidRef !== a.said) { saidRef = a.said; saidAt = fxClock; }
      const cr = STORY.crew[a.said.id], lines = wrap(a.said.sys ? a.said.text : `"${a.said.text}"`, 520, 22).slice(0, 2);
      enter(easeOut((fxClock - saidAt) / tune.uiIn));
      panel(24, 1156, 672, 96, UI.rCard, UI.navy, null, { shadow: 0 });
      if (a.said.sys) uiIcon('lock', 82, 1204, 32, '#ffffff'); else drawPortrait(a.said.id, 'smile', 40, 1168, 84, 72, null, { shadow: 0, r: 16 });
      if (!a.said.sys && lines.length < 2) { const w = uiTag(144, 1204, cr.name, cr.color, '#ffffff'); text(lines[0], 144 + w + 12, 1205, 22, '#ffffff', 'left'); }
      else lines.forEach((l, j, arr) => text(l, a.said.sys ? 122 : 144, 1205 + (j - (arr.length - 1) / 2) * 30, 22, '#ffffff', 'left'));
      enterEnd();
    }
  },
};
