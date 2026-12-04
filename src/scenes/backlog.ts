// 장면: 대화 기록 (백로그). 대화 중에 '기록' 버튼, L 키, 마우스 휠을 위로 굴리면 열린다. 대화 화면 위에 카드로 뜬다.
// 최근 대사(장면 경계, 화자 이름과 색, 고른 선택지 포함)를 아래에서부터 보여 주고, 끌기 · 휠 · 키보드로 넘긴다. 닫으면 대화가 그 자리에서 이어진다.
// 기록은 narrative/vnlog.ts 의 버퍼(메모리 상한, 저장하지 않음). 여기 상태는 보이는 것에만 쓴다: G.state 는 건드리지 않는다.
import { STORY } from '../content/index';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { TOUCH, W } from '../core/env';
import { ctx, fontEpoch } from '../core/screen';
import { onColor } from '../render/contrast';
import { UI, easeOut, fillRect, setFont, text, uiCard, uiIcon, uiScrim, wrap } from '../render/art';
import { popEnd, popIn, uiBtn } from '../render/widgets';
import { sfx } from '../audio/sfx';
import { scenes } from './registry';
import { FS, LW, MOTION, R } from '../render/tokens';
import { vnLog } from '../narrative/vnlog';
import { talkSize, uiText } from '../settings/index';
import { makeScroller, scrollBar, scrollBy, scrollToEnd, scrollUpdate } from '../render/scroller';

const T = (): Loose => STORY.p5Ui.backlog;
// 자리: 카드 24~696 × 96~1192, 목록 칸은 제목 아래부터 닫기 버튼 위까지
const CARD = { x: 24, y: 96, w: 672, h: 1096 }, LIST = { top: 176, bottom: 1060 }, TX = 64, TW = 592;
const scroller = makeScroller(LIST.top, LIST.bottom);
/** 줄 배치: 기록 한 줄마다 [위 끝, 높이, 줄바꿈한 글]. 기록 · 글자 크기 · 글꼴이 바뀔 때만 다시 한다. */
const layout: { key: string; rows: { y: number; h: number; lines: string[] }[]; size: number; lh: number; total: number } = { key: '', rows: [], size: 0, lh: 0, total: 0 };
const ui = { t: 0 };

/** 대화 기록을 연다 (대화 화면에서). 맨 아래(가장 최근 대사)에서 시작한다. */
export function openBacklog() {
  if (G.scene !== 'event') return;
  ui.t = 0; relayout(); scrollToEnd(scroller, layout.total);
  sfx.tap();
  G.scene = 'backlog';
}
function close() { sfx.cancel(); G.scene = 'event'; }

function relayout() {
  const ts = talkSize(false), size = Math.max(FS.sm, ts.size - 6), lh = Math.round(size * 1.5), key = `${vnLog.version()}:${size}:${fontEpoch}:${G.JUA ? 1 : 0}`;
  if (layout.key === key) return;
  layout.key = key; layout.size = size; layout.lh = lh; layout.rows.length = 0;
  let y = 8;
  for (const l of vnLog.lines()) {
    let h: number, lines: string[];
    if (l.kind === 'scene') { lines = [l.text]; h = 64; }
    else if (l.kind === 'pick') { lines = wrap(l.text, TW - 44, size); h = 40 + lines.length * lh + 12; }
    else { lines = wrap(l.text, TW, size); h = (l.kind === 'line' ? 44 : 8) + lines.length * lh + 16; }
    layout.rows.push({ y, h, lines }); y += h;
  }
  layout.total = y + 8;
}

scenes.backlog = {
  bleed: true,
  overlay: true, // 대화 화면 위에 뜬다: 오갈 때 화면 넘김 가림막을 쓰지 않고, 돌아가면 대화의 등장 연출을 다시 틀지 않는다 (main.ts)
  keys: { Escape: 'back', KeyL: 'back', Enter: 'back', ArrowUp: 'k_up', ArrowDown: 'k_down', PageUp: 'k_pgup', PageDown: 'k_pgdn', Home: 'k_home', End: 'k_end' },
  back() { close(); return true; },
  act(id: string) {
    const page = LIST.bottom - LIST.top - 60;
    if (id === 'back' || id === 'close') close();
    else if (id === 'k_up' || id === 'k_down') scrollBy(scroller, id === 'k_up' ? -layout.lh * 2 : layout.lh * 2, layout.total);
    else if (id === 'k_pgup' || id === 'k_pgdn') scrollBy(scroller, id === 'k_pgup' ? -page : page, layout.total);
    else if (id === 'k_home') scrollBy(scroller, -layout.total, layout.total);
    else if (id === 'k_end') scrollToEnd(scroller, layout.total);
  },
  update(dt: number) {
    ui.t += dt; // 대화의 시간은 멈춰 있다 (자동 넘김 · 넘기기도 멈춘다)
    relayout();
    scrollUpdate(scroller, layout.total, dt);
  },
  draw() {
    const L = T(), p = easeOut(ui.t / MOTION.base), off = scroller.s.y, rows = layout.rows, lines = vnLog.lines();
    scenes.event.draw(); G.zones.length = 0; G.zoneRects = {}; // 뒤의 대화 화면은 보이기만 한다
    uiScrim(p);
    popIn(p, W / 2, CARD.y + CARD.h / 2);
    uiCard(CARD.x, CARD.y, CARD.w, CARD.h);
    uiIcon('log', 64, 136, 26, UI.ink);
    text(L.title, 88, 137, FS.lg, UI.ink, 'left', true);
    ctx.save(); ctx.beginPath(); ctx.rect(CARD.x, LIST.top, CARD.w, LIST.bottom - LIST.top); ctx.clip();
    if (!rows.length) text(L.empty, 360, (LIST.top + LIST.bottom) / 2, FS.sm, UI.ink2, 'center');
    const size = layout.size, lh = layout.lh;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i], l = lines[i], y = LIST.top + r.y - off;
      if (!l || y + r.h < LIST.top || y > LIST.bottom) continue;
      if (l.kind === 'scene') { // 장면 경계: 가는 선 사이의 장소 이름
        setFont(FS.xs, true); const tw = ctx.measureText(r.lines[0]).width;
        fillRect(TX, y + 32, (TW - tw) / 2 - 16, LW.hair, UI.line); fillRect(TX + (TW + tw) / 2 + 16, y + 32, (TW - tw) / 2 - 16, LW.hair, UI.line);
        text(r.lines[0], 360, y + 33, FS.xs, UI.ink2, 'center', true);
      } else if (l.kind === 'pick') { // 고른 선택지: 브랜드색 체크와 '고른 답'
        uiIcon('check', TX + 12, y + 22, 22, UI.brandD);
        text(L.picked, TX + 34, y + 23, FS.xs, UI.ink2, 'left', true);
        r.lines.forEach((s, j) => text(s, TX + 34, y + 40 + lh / 2 + j * lh, size, UI.ink, 'left', true));
      } else if (l.kind === 'line') { // 대사: 화자의 색 이름표
        // 이름표: 크루 색을 흰 글자와 4.5:1 이 되게 어둡게 깎은 바탕 (render/contrast.ts). 글자는 글자 크기 설정을 따른다
        const cr = l.who ? STORY.crew[l.who] : null, nm = cr ? cr.name : '', col = cr ? onColor(cr.color) : UI.navy, ns = uiText(FS.xs);
        setFont(ns, true); const nw = ctx.measureText(nm).width + 28;
        ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(TX, y + 6, nw, 32, R.pill); ctx.fill();
        text(nm, TX + nw / 2, y + 23, ns, UI.white, 'center', true);
        r.lines.forEach((s, j) => text(s, TX, y + 44 + lh / 2 + j * lh, size, UI.ink, 'left'));
      } else r.lines.forEach((s, j) => text(s, TX, y + 8 + lh / 2 + j * lh, size, UI.ink2, 'left')); // 지문
    }
    ctx.restore();
    scrollBar(scroller, layout.total, CARD.x + CARD.w - 12);
    fillRect(CARD.x + 24, LIST.bottom, CARD.w - 48, LW.hair, UI.line);
    uiBtn('close', 200, 1084, 320, 84, L.close, 'primary', { size: FS.lg });
    if (!TOUCH) text(L.hint, 360, 1222, FS.xs, UI.white);
    popEnd();
  },
};
