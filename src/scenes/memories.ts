// 장면: 추억 (갤러리 · 다시보기). 시작 화면, 일시정지, 내 정보에서 들어오고 온 곳으로 돌아간다.
// 크루 탭 여섯 + '함께'. 탭마다 묶음(이야기 · 순간 장면 · 연애 길 · 사건 장면, 함께는 크루끼리)의 칸을 두 줄로 늘어놓고, 본 장면만 제목과 그림이 보인다.
// 안 본 칸은 제목 없이 자물쇠만. 칸을 누르면 그 장면을 읽기 전용으로 다시 튼다 (narrative/replay.ts).
// 대표 그림: 받은 CG 가 있으면 그것(ART.cg[장면 id]), 없으면 그 장면의 배경 위에 크루 스탠딩을 얹는다 (새 그림을 그리지 않는다. 공개 빌드는 기본 배경과 임시 흉상).
// 여기의 상태는 보이는 것에만 쓴다(모듈 변수): G.state 는 건드리지 않는다. 글자는 src/content/memories-ui.ts.
import { STORY } from '../content/index';
import { tune } from '../config';
import type { Loose, SaveData } from '../core/types';
import { G } from '../core/globals';
import { TOUCH, W } from '../core/env';
import { ctx } from '../core/screen';
import { ART } from '../assets/art';
import { getImg, imgFade } from '../assets/images';
import { UI, clamp, clear, easeOut, fillRect, setFont, text, uiBar, uiCard, uiIcon, uiTag, wrap } from '../render/art';
import { uiText } from '../settings/index';
import { btn, drawChar, drawPortrait, relLabel, uiBtn } from '../render/widgets';
import { sfx } from '../audio/sfx';
import { scenes } from './registry';
import { FS, LW, MOTION, R, SHADOW } from '../render/tokens';
import { CREW_IDS } from '../relationship/rel';
import { absorbSave, memCatalog, memHas, memOpen, memPersist, memReview } from '../save/memories';
import { countOpen } from '../game/memory';
import { fillWith } from '../game/fill';
import type { MemEntry, MemSection } from '../game/memory';
import { startReplay } from '../narrative/replay';
import { activeSlot, loadSave, newSave } from '../save/save';
import { makeScroller, scrollBar, scrollBy, scrollUpdate } from '../render/scroller';
import { zone } from '../input/input';

const T = (): Loose => STORY.p5Ui.memories;
/** 탭: 크루 여섯 + 함께. */
const TABS = [...CREW_IDS, 'together'];
// 자리: 탭 줄, 크루 카드, 목록 칸. 칸은 두 줄(폭 324), 그림 160 + 글자 76
const TAB_Y = 150, TAB_H = 84, CARD_Y = 250, CARD_H = 150, TILE = { w: 324, h: 236, img: 160, gap: 24, x0: 24 };
const scroller = makeScroller(CARD_Y, 1168);

/** 추억 화면의 상태. from = 돌아갈 장면, tab = 고른 탭, base = 다시보기에 쓸 저장의 바탕, inGame = 게임 중에 열었는가, contentH = 목록 높이, t = 연 뒤 시간. */
export const memUI: { from: string; tab: number; base: SaveData | null; inGame: boolean; contentH: number; t: number; scroll: number[] } =
  { from: 'title', tab: 0, base: null, inGame: false, contentH: 0, t: 0, scroll: [] };

/**
 * 추억 화면을 연다. from = 닫을 때 돌아갈 장면 ('title', 'pause', 'me').
 * 게임 중이면 지금 판을, 시작 화면이면 이어 할 판(없으면 빈 판)을 다시보기의 바탕으로 쓴다. 그 판에서 본 장면을 해금 기록에 합친다(저장은 읽기만).
 */
export function openMemories(from: string) {
  const ui = memUI;
  ui.from = from; ui.inGame = from !== 'title'; ui.t = 0;
  ui.base = ui.inGame ? G.state.save : (loadSave(activeSlot()) || newSave(G.state.save ? G.state.save.name : ''));
  absorbSave(ui.base);
  // 새로 열면 탭마다 맨 위(섹션 머리)부터 보인다. 다시보기에서 돌아올 때는 이 함수를 거치지 않아 보던 자리가 남는다
  ui.scroll = []; scroller.s.y = 0; scroller.s.v = 0;
  sfx.tap();
  G.scene = 'memories';
}
function close() { sfx.cancel(); memUI.scroll[memUI.tab] = scroller.s.y; G.scene = scenes[memUI.from] ? memUI.from : 'title'; }
function setTab(k: number) {
  const ui = memUI, to = (k + TABS.length) % TABS.length;
  if (to === ui.tab) return;
  ui.scroll[ui.tab] = scroller.s.y; ui.tab = to; scroller.s.y = ui.scroll[to] || 0; scroller.s.v = 0;
  sfx.tap();
}
/** 지금 탭의 묶음. */
function sections(): MemSection[] { const c = memCatalog(), id = TABS[memUI.tab]; return id === 'together' ? c.together : c.crew[id] || []; }
/** 목록 칸의 위 끝: 크루 탭이면 크루 카드 아래부터, 함께면 탭 바로 아래부터. */
function listTop() { return TABS[memUI.tab] === 'together' ? CARD_Y : CARD_Y + CARD_H + 16; }

/** 칸의 제목 (열린 칸만). */
export function entryTitle(e: MemEntry): string {
  const L = T();
  if (e.kind === 'story') return L.story.replace('{n}', String(e.n));
  if (e.date) { const dt = (STORY.dateTypes || []).find((x: Loose) => x.id === e.date); return L.date.replace('{type}', dt ? dt.name : e.date); }
  if (e.kind === 'inc') { const id = e.key.slice(4, e.key.indexOf('@')), inc = STORY.incidents && STORY.incidents[id]; return (inc && inc.title) || L.sections.inc; }
  return e.label || e.place || L.sections[e.kind];
}
/**
 * 칸 아래 작은 글자: 이야기·약속은 장소, 크루끼리는 등장 크루(그날 정해지면 첫 대사), 나머지(순간 장면·연애 길·사건)는 장면의 첫 대사.
 * 같은 장소 이름의 칸이 여럿이어도 부제로 갈린다.
 */
export function entrySub(e: MemEntry): string {
  if (e.kind === 'story' || e.date) return e.place;
  if (e.kind === 'ens') return e.cast ? e.cast.map(c => (STORY.crew[c] ? STORY.crew[c].name : c)).join(' · ') : e.line || e.place;
  return e.line || '';
}
/** 한 줄에 다 안 들어가면 말줄임표로 자른다. */
function oneLine(s: string, w: number, size: number): string {
  const lines = wrap(s, w, size);
  if (lines.length <= 1) return lines[0] || '';
  let l = lines[0]!;
  setFont(size, false);
  while (l.length > 1 && ctx.measureText(l + '…').width > w) l = l.slice(0, -1);
  return l.replace(/[\s,.…]+$/, '') + '…';
}

scenes.memories = {
  keys: { Escape: 'back', ArrowLeft: 'k_left', ArrowRight: 'k_right', ArrowUp: 'k_up', ArrowDown: 'k_down', PageUp: 'k_pgup', PageDown: 'k_pgdn', Digit1: 'tab0', Digit2: 'tab1', Digit3: 'tab2', Digit4: 'tab3', Digit5: 'tab4', Digit6: 'tab5', Digit7: 'tab6' },
  back() { close(); return true; },
  act(id: string) {
    if (id === 'back') close();
    else if (id === 'k_left' || id === 'k_right') setTab(memUI.tab + (id === 'k_left' ? -1 : 1));
    else if (id === 'k_up' || id === 'k_down') scrollBy(scroller, id === 'k_up' ? -120 : 120, memUI.contentH);
    else if (id === 'k_pgup' || id === 'k_pgdn') scrollBy(scroller, (id === 'k_pgup' ? -1 : 1) * (scroller.bottom - scroller.top - 80), memUI.contentH);
    else if (id.startsWith('tab')) setTab(Number(id.slice(3)));
    else if (id.startsWith('m:')) {
      const key = id.slice(2), e = sections().flatMap(s => s.entries).find(x => x.key === key);
      if (!e || !memOpen(e.key) || !memUI.base) return;
      memUI.scroll[memUI.tab] = scroller.s.y;
      sfx.confirm();
      startReplay(e, memUI.base, 'memories');
    }
  },
  update(dt: number) {
    memUI.t += dt;
    scroller.top = listTop();
    scrollUpdate(scroller, memUI.contentH, dt);
  },
  draw() {
    const ui = memUI, L = T(), p = easeOut(ui.t / MOTION.base), secs = sections(), all = memCatalog(), tabId = TABS[ui.tab];
    clear(UI.paper);
    ctx.save(); ctx.translate(0, (1 - p) * 16); ctx.globalAlpha *= clamp(p, 0, 1);
    // 목록 (칸 안에서만 보인다)
    const top = listTop(), off = scroller.s.y;
    ctx.save(); ctx.beginPath(); ctx.rect(0, top, W, scroller.bottom - top); ctx.clip();
    let y = top + 8;
    const cnt = countOpen(secs, memHas);
    if (cnt.open === 0 && !memReview()) { wrap(L.none, 600, FS.sm).forEach((l, j) => text(l, 360, y + 30 + j * 32 - off, FS.sm, UI.ink2, 'center')); y += 100; }
    for (const s of secs) {
      const c = countOpen([s], memHas);
      text(L.sections[s.kind], 36, y + 22 - off, uiText(FS.md), UI.ink, 'left', true);
      text(L.count.replace('{open}', String(c.open)).replace('{all}', String(c.all)), 684, y + 22 - off, uiText(FS.xs), UI.ink2, 'right');
      y += 48;
      s.entries.forEach((e, i) => {
        const col = i % 2, x = TILE.x0 + col * (TILE.w + TILE.gap), ty = y + Math.floor(i / 2) * (TILE.h + TILE.gap) - off;
        if (ty + TILE.h < top - 10 || ty > scroller.bottom + 10) return; // 보이지 않는 칸은 그리지 않는다
        tile(e, x, ty, top);
      });
      y += Math.ceil(s.entries.length / 2) * (TILE.h + TILE.gap) + 12;
    }
    ui.contentH = y - top + 8;
    ctx.restore();
    scrollBar(scroller, ui.contentH, W - 10);
    // 머리: 뒤로 · 제목 · 전체 열린 수
    fillRect(0, 0, W, top, UI.paper);
    uiBtn('back', 32, 52, 132, 64, L.back, 'ghost', { size: FS.md, icon: 'left' });
    text(L.title, 360, 86, FS.xl, UI.ink, 'center', true);
    const total = countOpen(Object.values(all.crew).flat().concat(all.together), memHas);
    text(L.count.replace('{open}', String(total.open)).replace('{all}', String(total.all)), 688, 86, FS.sm, UI.ink2, 'right', true);
    // 탭
    const tw = (672 - (TABS.length - 1) * 6) / TABS.length;
    TABS.forEach((id, i) => {
      const x = 24 + i * (tw + 6), on = i === ui.tab, nm = id === 'together' ? L.together : STORY.crew[id].name;
      btn('tab' + i, x, TAB_Y, tw, TAB_H, on ? UI.brand : UI.card, null, () => text(nm, x + tw / 2, TAB_Y + TAB_H / 2 + 1, uiText(FS.sm), UI.ink, 'center', true), { r: R.md, stroke: on ? UI.brandD : UI.line, lw: LW.hair, shadow: SHADOW.ySm, hold: true });
    });
    if (tabId !== 'together') crewCard(tabId);
    if (off > 2) fillRect(0, top - 1.5, W, LW.hair, UI.line);
    // 아래 안내
    if (memReview()) text(L.review, 360, 1200, uiText(FS.xs), UI.cherryD); // 출시 전 검수 모드: 안 본 장면도 열려 있다
    else text(memPersist() ? L.note : L.noStore, 360, 1200, uiText(FS.xs), memPersist() ? UI.ink2 : UI.cherryD);
    if (!TOUCH) text(L.keys, 360, 1236, uiText(FS.xs), UI.ink2);
    ctx.restore();
  },
};

/** 크루 카드: 얼굴, 이름, 관계, 세 갈래(신뢰 · 친밀 · 설렘). 시작 화면에서 열었으면 관계 대신 안내 한 줄. */
function crewCard(id: string) {
  const L = T(), cr = STORY.crew[id], sv: Loose = memUI.inGame ? G.state.save : null, b = sv && sv.bond && sv.bond[id];
  uiCard(24, CARD_Y, 672, CARD_H);
  drawPortrait(id, 'smile', 40, CARD_Y + 16, 118, 118, null, { shadow: 0, r: R.md });
  text(cr.name, 180, CARD_Y + 38, FS.lg, UI.ink, 'left', true);
  if (sv) relLabel(id, 180 + (setFont(FS.lg, true), ctx.measureText(cr.name).width) + 14, CARD_Y + 40, { size: FS.xs });
  if (!b) { wrap(L.axesNone, 480, FS.xs).slice(0, 2).forEach((l, j) => text(l, 180, CARD_Y + 84 + j * 28, FS.xs, UI.ink2, 'left')); return; }
  const axes: [string, number][] = [['trust', b.trust], ['close', b.close], ['heart', b.heart]], full = Math.max(Number(tune.rel3) || 36, b.trust + b.close + b.heart, 1);
  axes.forEach(([k, v], j) => {
    const yy = CARD_Y + 76 + j * 26;
    text(L.axes[k], 180, yy + 1, FS.xs, UI.ink2, 'left', true);
    uiBar(250, yy - 5, 360, 10, clamp(v / full, 0, 1), k === 'heart' ? UI.pink : UI.brand);
    text(String(Math.round(v)), 664, yy + 1, FS.xs, UI.ink, 'right', true);
  });
}

/** 칸 하나. 열렸으면 대표 그림과 제목, 아니면 잠긴 칸(자물쇠만). 목록 칸 밖으로 나간 부분은 눌리지 않게 탭 영역을 자른다. */
function tile(e: MemEntry, x: number, y: number, top: number) {
  const open = memOpen(e.key), unseen = !memHas(e.key), id = 'm:' + e.key;
  if (!open) {
    ctx.fillStyle = UI.off; ctx.beginPath(); ctx.roundRect(x, y, TILE.w, TILE.h, R.md); ctx.fill();
    ctx.strokeStyle = UI.line; ctx.lineWidth = LW.hair; ctx.stroke();
    uiIcon('lock', x + TILE.w / 2, y + TILE.h / 2, 30, UI.ink2); // 자물쇠는 ink2: 잠긴 칸 바탕과 3:1 이상
    return;
  }
  btn(id, x, y, TILE.w, TILE.h, UI.card, null, () => {
    thumb(e, x + 8, y + 8, TILE.w - 16, TILE.img - 8);
    const ts = uiText(FS.sm), ss = uiText(FS.xs), sub = fillWith(entrySub(e), (memUI.base && memUI.base.name) || '', e.owner && STORY.crew[e.owner] ? STORY.crew[e.owner].name : null, 1) /* 부제의 {name}·{partner}·{weeks} 를 채운다 */, title = wrap(entryTitle(e), TILE.w - 32, ts, true)[0] || '';
    text(title, x + 18, y + TILE.img + (sub ? 26 : 38), ts, UI.ink, 'left', true);
    if (sub) text(oneLine(sub, TILE.w - 32, ss), x + 18, y + TILE.img + 56, ss, UI.ink2, 'left');
    if (unseen) uiTag(x + 18, y + 30, T().unseen, UI.cherry, UI.white); // 검수 모드에서 아직 안 본 장면
  }, { r: R.md, stroke: UI.line, lw: LW.hair, shadow: SHADOW.ySm, hold: true, zone: false });
  const y0 = Math.max(y, top), y1 = Math.min(y + TILE.h, scroller.bottom);
  if (y1 - y0 > 24) zoneHold(id, x, y0, TILE.w, y1 - y0);
}
function zoneHold(id: string, x: number, y: number, w: number, h: number) { zone(id, x, y, w, h, true); }

/** 대표 그림: CG 가 있으면 그것, 없으면 장면 배경 + 크루 스탠딩 (크루끼리 장면은 둘까지). 그림은 받은 것만 쓴다. */
function thumb(e: MemEntry, x: number, y: number, w: number, h: number) {
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, R.sm); ctx.clip();
  fillRect(x, y, w, h, UI.paper2);
  const cg = ART.cg && ART.cg[e.key];
  if (cg) { const im = getImg(cg); if (im) cover(im, x, y, w, h, imgFade(cg)); ctx.restore(); return; }
  let loc = e.loc;
  if (ART.bg && !ART.bg[loc] && ART.bgAlias && ART.bgAlias[loc]) loc = ART.bgAlias[loc];
  const bp = ART.bg && ART.bg[loc], bi = bp ? getImg(bp) : null;
  if (bi) cover(bi, x, y, w, h, imgFade(bp));
  // 표정은 그 장면에서 처음 짓는 것 (없으면 웃는 얼굴). 둘이면 조금 작게, 양 끝으로 벌려 얼굴이 겹치지 않게
  const who = e.owner ? [e.owner] : (e.cast || []).slice(0, 2), two = who.length > 1, size = h * (two ? 1.5 : 1.9);
  who.forEach((c, i) => drawChar(c, (e.faces && e.faces[c]) || 'smile', two ? x + w * (i ? 0.76 : 0.24) : x + w / 2, y + h + size * 0.42, size));
  ctx.restore();
}
function cover(im: HTMLImageElement, x: number, y: number, w: number, h: number, a: number) {
  const k = Math.max(w / im.naturalWidth, h / im.naturalHeight), a0 = ctx.globalAlpha;
  ctx.globalAlpha = a0 * a;
  ctx.drawImage(im, x + (w - im.naturalWidth * k) / 2, y + (h - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
  ctx.globalAlpha = a0;
}
