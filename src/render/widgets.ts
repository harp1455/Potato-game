import { STORY } from '../content/index';
import { tune } from '../config';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { H, W } from '../core/env';
import { ctx } from '../core/screen';
import { ART } from '../assets/art';
import { getImg, imgFade } from '../assets/images';
import { UI, clamp, darkA, easeBack, easeOut, fillRect, hc, lerp, panel, rgbA, setContrast, setFont, shade, text, uiCard, uiIcon, uiScrim, uiTag } from './art';
import { drawBolt, drawCrewBust } from './figures';
import { held, press, zone } from '../input/input';
import { calmFx, highContrast, onSettings, uiText } from '../settings/index';
import { relStage } from '../relationship/rel';
import { routeTag } from '../narrative/arc';
import { fxClock } from './fx';
import { FS, LW, MOTION, R, SHADOW, SP, TAP_LOW } from './tokens';
// 표정 이름: neutral, smile, shy, surprised, flustered, happy, work, annoyed, angry, tears, scorn. 없는 표정은 가까운 것으로 대신한다.
const FACE_ALIAS: Record<string, string> = { surprised: 'flustered', flustered: 'surprised', happy: 'smile', work: 'neutral', annoyed: 'angry', angry: 'annoyed', tears: 'shy', scorn: 'annoyed' };
const BUST_FACE: Record<string, string> = { flustered: 'surprised', happy: 'smile', work: 'neutral', annoyed: 'neutral', angry: 'neutral', tears: 'shy', scorn: 'neutral' };
export function artKey(id: string, f: Loose) { const art = (ART && ART.crew[id]) || {}; return art[f] ? f : art[FACE_ALIAS[f]] ? FACE_ALIAS[f] : art.neutral ? 'neutral' : null; }
export function drawPortrait(id: string, f: Loose, x: number, y: number, w: number, h: number, cgId: Loose, o: Loose = {}) {
  const art = (ART && ART.crew[id]) || {}, key = artKey(id, f), cg = cgId && ART.cg[cgId];
  const im = getImg(cg || (key && art[key]));
  const F = !cg && key && ART.face && ART.face[id] && ART.face[id][key]; // 배경을 지운 스탠딩이면 얼굴 위치 [가운데 x, 가운데 y, 크기]
  // 그림 칸: 누구든 같은 크림색 바탕 위에 그림을 얹고, 가는 선 하나로 마감한다 (인물마다 다른 파스텔은 쓰지 않는다: 구분은 얼굴과 이름이 한다)
  panel(x, y, w, h, o.r || R.md, UI.paper2, null, { shadow: o.shadow === undefined ? SHADOW.y : o.shadow });
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, o.r || R.md); ctx.clip();
  if (im && F && h >= 300) { // 큰 칸: 전신을 위에 맞춰 그대로
    const k = h / im.naturalHeight * 1.04;
    ctx.drawImage(im, x + (w - im.naturalWidth * k) / 2, y, im.naturalWidth * k, im.naturalHeight * k);
  } else if (im && F) { // 작은 칸: 얼굴 쪽을 당겨서
    const fs = F[2] * im.naturalHeight, sh = fs * (o.zoom || (w / h > 1.3 ? 1.45 : 1.15)), sw = sh * w / h;
    ctx.drawImage(im, F[0] * im.naturalWidth - sw / 2, F[1] * im.naturalHeight - fs * 0.54, sw, sh, x, y, w, h);
  } else if (im) {
    const k = Math.max(w / im.naturalWidth, h / im.naturalHeight);
    ctx.drawImage(im, x + (w - im.naturalWidth * k) / 2, y + (h - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
  } else if (!key && !cg) drawCrewBust(id, x + w / 2, y + h * 0.68, h / 300, BUST_FACE[f] || f); // 스탠딩이 있는 크루는 불러오는 동안 빈 칸으로 둔다 (임시 그림이 먼저 비치지 않게)
  ctx.restore();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, o.r || R.md); ctx.strokeStyle = UI.line; ctx.lineWidth = LW.hair; ctx.stroke();
  if (!im && !key && h > 300) text('임시 그림 · 이미지 슬롯', x + w - 16, y + 24, FS.xs, UI.ink2, 'right');
}

// drawChar(id, f, cx, bottom, size, alpha): 배경 없는 스탠딩을 틀 없이 그대로 세운다. size = 한 변 길이, bottom = 아래 끝. 바깥에서 건 투명도에 alpha 를 곱한다
export function drawChar(id: string, f: Loose, cx: number, bottom: Loose, size: number, alpha = 1) {
  const art = (ART && ART.crew[id]) || {}, key = artKey(id, f), im = key ? getImg(art[key]) : null, a0 = ctx.globalAlpha;
  ctx.globalAlpha = a0 * alpha * (im ? imgFade(art[key!]) : 1); // 빈 자리로 보였다가 도착한 그림은 부드럽게 나타난다 (미리 받아 둔 그림은 그대로)
  if (im) ctx.drawImage(im, cx - size / 2, bottom - size, size, size);
  else if (!key) drawCrewBust(id, cx, bottom - size * 0.36, size / 420, BUST_FACE[f] || f);
  ctx.globalAlpha = a0;
}
// drawCharShadow(id, f, cx, bottom, size, a): 스탠딩 뒤에 깔아 배경에 붙여 주는 옅은 그림자. 그림마다 한 번만 작게 만들어 두고 늘려서 그린다 (프레임마다 번짐 효과를 쓰지 않는다)
const charShadows: Record<string, Loose> = {};
export function drawCharShadow(id: string, f: Loose, cx: number, bottom: Loose, size: number, a = 0.3) {
  const art = (ART && ART.crew[id]) || {}, key = artKey(id, f), path = key && art[key], im = path ? getImg(path) : null;
  if (!im) return;
  let cv = charShadows[path];
  if (!cv) {
    const n = 96, tmp = document.createElement('canvas'), g = tmp.getContext('2d')!; tmp.width = tmp.height = n;
    g.drawImage(im, 0, 0, n, n); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#0c1422'; g.fillRect(0, 0, n, n);
    cv = charShadows[path] = document.createElement('canvas'); cv.width = cv.height = n;
    const h = cv.getContext('2d')!; h.globalAlpha = 0.2; // 조금씩 어긋나게 겹쳐 가장자리를 무르게
    for (const [dx, dy] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [1.5, 1.5], [-1.5, 1.5], [1.5, -1.5], [-1.5, -1.5]]) h.drawImage(tmp, dx, dy);
  }
  const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * a;
  ctx.drawImage(cv, cx - size / 2 - size * 0.012, bottom - size + size * 0.014, size * 1.024, size * 1.024);
  ctx.globalAlpha = a0;
}
// 치비의 채도 맞춤: tune.chibiSat 이 1 이 아니면 그림을 한 번만 채도를 바꿔 구워 두고 그것을 쓴다 (프레임마다 필터를 쓰지 않는다)
const chibiBaked: Record<string, { sat: number; cv: HTMLCanvasElement }> = {};
function chibiSource(path: string, im: HTMLImageElement): CanvasImageSource {
  const sat = tune.chibiSat;
  if (sat === 1) return im;
  let b = chibiBaked[path];
  if (!b || b.sat !== sat) {
    const cv = document.createElement('canvas'), k = Math.min(1, 512 / im.naturalHeight); cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
    const g = cv.getContext('2d')!; g.filter = `saturate(${sat})`; g.drawImage(im, 0, 0, cv.width, cv.height);
    b = chibiBaked[path] = { sat, cv };
  }
  return b.cv;
}
export function drawChibi(id: string, cx: number, bottom: Loose, h: number) { // 2등신 작은 캐릭터. 없으면 얼굴 칸으로 대신한다
  const p = ART && ART.chibi && ART.chibi[id], im = getImg(p);
  if (im) { const w = h * im.naturalWidth / im.naturalHeight; ctx.drawImage(chibiSource(p, im), cx - w / 2, bottom - h, w, h); }
  else if (!p) drawPortrait(id, 'work', cx - h * 0.5, bottom - h * 0.94, h, h * 0.94, null, { shadow: 0, r: R.sm });
}

// ---- 메뉴의 글자 ---------------------------------------------------------------------------
/** fitSize(s, size, maxW, bold, min): 폭 maxW 에 들어갈 때까지 줄인 글자 크기 (min 아래로는 줄이지 않는다). */
export function fitSize(s: Loose, size: number, maxW: number, bold = false, min: number = FS.xs) {
  for (let k = size; ; k--) { setFont(k, bold); if (k <= min || ctx.measureText(String(s)).width <= maxW) return k; }
}
/** menuText(s, x, y, base, color, align, bold, maxW): 설정의 글자 크기를 따르는 메뉴 글자 한 줄. maxW 를 주면 그 폭을 넘지 않게 줄인다. 그린 폭을 돌려준다. */
export function menuText(s: Loose, x: number, y: number, base: number, color: Loose, align: CanvasTextAlign = 'left', bold = false, maxW = 0) {
  const want = uiText(base), size = maxW > 0 ? fitSize(s, want, maxW, bold, Math.min(base, FS.xs)) : want;
  text(s, x, y, size, color, align, bold);
  return ctx.measureText(String(s)).width;
}
const MIN_TAG = 18; // 자리가 모자란 꼬리표가 줄어들 수 있는 아래 한계
/** menuTag(x, y, label, bg, fg, o): 글자 크기 설정을 따르는 꼬리표 (uiTag 와 같다. o.maxW 를 넘으면 글자를 줄인다). 폭을 돌려준다. */
export function menuTag(x: number, y: number, label: string, bg = UI.paper2, fg = UI.ink, o: Loose = {}) {
  const size = uiText(o.size || FS.xs), room = (o.maxW || 0) - (size + 14) * 0.84 - 2 - (o.icon ? size + 6 : 0); // room = 안쪽 여백과 아이콘을 뺀 글자 자리
  return uiTag(x, y, label, bg, fg, { ...o, size: o.maxW ? fitSize(label, size, room, true, MIN_TAG) : size });
}

// ---- 버튼 ---------------------------------------------------------------------------------
// 눌리는 것은 전부 같은 규칙: 아래에 같은 색의 짙은 턱이 있고, 누르고 있는 동안 턱만큼 내려앉으며 살짝 어두워진다. 그 밖의 그림자는 없다.
// 메뉴의 버튼은 손을 뗄 때 실행된다(밖으로 끌고 나가 떼면 취소). 영업 중 조작은 누른 순간 실행되고 눌림은 잠깐 보인다.
/** 버튼이 눌린 정도 0~1: 손가락이 누르고 있으면 1, 막 실행됐으면 uiPress 초 동안 1 → 0. */
export function pressOf(id: string) { return held.id === id ? 1 : clamp((press[id] || 0) / tune.uiPress, 0, 1); }
const PRESS_SCALE = 0.03; // 눌렸을 때 줄어드는 폭
function pressBegin(x: number, y: number, w: number, h: number, lip: number, p: number) { const k = 1 - PRESS_SCALE * p; ctx.save(); ctx.translate(x + w / 2, y + h / 2 + lip * p); ctx.scale(k, k); ctx.translate(-(x + w / 2), -(y + h / 2)); }
function pressShade(x: number, y: number, w: number, h: number, r: Loose, p: number) { if (p <= 0) return; const a = ctx.globalAlpha; ctx.globalAlpha = a * p; ctx.fillStyle = UI.pressed; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.globalAlpha = a; }
/** 탭 영역: 보이는 칸이 작으면 가운데를 맞춰 TAP_LOW 까지 넓힌다. */
function tapZone(id: string, x: number, y: number, w: number, h: number, hold: boolean) {
  const zw = Math.max(w, TAP_LOW), zh = Math.max(h, TAP_LOW);
  zone(id, x - (zw - w) / 2, y - (zh - h) / 2, zw, zh, hold);
}
// btn(id, x, y, w, h, c1, c2, draw, o): 직접 그리는 버튼(카드 버튼). draw() 가 안쪽 내용을 그린다. c2 는 예전 호출용.
//   o.r(R.md) · o.shadow(턱 높이, 기본 6, 0 이면 없음) · o.stroke, o.lw(테두리) · o.hold(true 면 손을 뗄 때 실행: 메뉴의 카드) · o.zone === false 면 탭 영역을 따로 잡는다
export function btn(id: string, x: number, y: number, w: number, h: number, c1: Loose, c2: Loose, draw: Loose, o: Loose = {}) {
  const p = pressOf(id), lip = o.shadow === undefined ? SHADOW.y : Math.min(SHADOW.y, o.shadow), r = o.r || R.md;
  pressBegin(x, y, w, h, lip, p);
  panel(x, y, w, h, r, c1, c2, { shadow: 0, lip: lip * (1 - p), lipColor: o.lipColor, stroke: o.stroke, lw: o.lw });
  if (draw) draw();
  pressShade(x, y, w, h, r, p);
  ctx.restore();
  if (o.zone !== false) zone(id, x, y, w, h, !!o.hold);
}
// uiBtn(id, x, y, w, h, label, kind, o): 글자 버튼. 종류는 셋:
//   'primary' 주 버튼(브랜드 바탕 남색 글자: 그 화면에서 앞으로 가는 한 가지) · 'ghost' 보조(흰 바탕 가는 테두리) · 'danger' 위험(체리 바탕 흰 글자: 지우기, 덮어쓰기)
//   그 밖에 'pink' 는 호감도 행동(도와줘요!) 전용. 예전 이름 'accent' 는 primary 로 읽는다.
//   o.size(글자: 낮은 버튼 FS.sm · 보통 FS.lg · 큰 버튼은 FS.xl 을 준다) · o.icon(uiIcon 이름: 글자 왼쪽) · o.disabled(흐리게, 눌리지 않음) · o.r(기본 알약) · o.lip(턱 높이) · o.zone === false(탭 영역을 따로 잡았다) · o.now(true 면 누른 순간 실행: 영업 화면)
const BTN_KIND: Record<string, string[]> = {};
/** 버튼 종류별 [면, 턱, 글자] 색. 색 대비 설정이 UI 를 바꾸므로 바뀔 때 다시 만든다. */
function kinds() {
  BTN_KIND.primary = [UI.brand, UI.brandD, UI.ink]; BTN_KIND.danger = [UI.cherry, UI.cherryD, UI.white]; BTN_KIND.ghost = [UI.card, UI.lineD, UI.ink]; BTN_KIND.pink = [UI.pink, UI.pinkD, UI.ink]; // 분홍 위의 흰 글자는 대비가 2.7 뿐이라 남색으로 쓴다
  BTN_KIND.accent = BTN_KIND.primary;
}
kinds();
// 색 대비 높이기: 설정이 바뀔 때 UI 색과 버튼 색을 맞춘다
setContrast(highContrast()); kinds();
onSettings(s => { if (s.contrast !== hc.on) { setContrast(s.contrast); kinds(); } });
export function uiBtn(id: string, x: number, y: number, w: number, h: number, label: string, kind = 'primary', o: Loose = {}) {
  const K = BTN_KIND[kind] || BTN_KIND.primary, off = !!o.disabled, size = o.size || (h < 64 ? FS.sm : FS.lg), lip = o.lip === undefined ? (h < 60 ? SHADOW.ySm : SHADOW.y) : o.lip;
  const p = off ? 0 : pressOf(id), face = off ? UI.offBtn : K[0], fg = off ? UI.ink3 : K[2], r = o.r === undefined ? R.pill : o.r;
  pressBegin(x, y, w, h, lip, p);
  panel(x, y, w, h, r, face, null, { shadow: 0, lip: lip * (1 - p), lipColor: off ? UI.offLip : K[1], stroke: kind === 'ghost' && !off ? UI.line : null, lw: LW.hair, edge: false });
  setFont(size, true);
  const is = o.icon ? Math.round(size * 0.9) : 0, tw = ctx.measureText(label).width, x0 = x + w / 2 - (tw + (is ? is + SP.sm : 0)) / 2;
  if (is) uiIcon(o.icon, x0 + is / 2, y + h / 2, is, fg);
  text(label, x0 + (is ? is + SP.sm : 0), y + h / 2 + 1, size, fg, 'left', true);
  pressShade(x, y, w, h, r, p);
  ctx.restore();
  if (!off && o.zone !== false) tapZone(id, x, y, w, h, !o.now);
}
/** 아이콘만 있는 둥근 버튼 (닫기, 일시정지). kind 는 uiBtn 과 같다. 탭 영역은 TAP_LOW 이상. o.now 면 누른 순간 실행. */
export function uiIconBtn(id: string, x: number, y: number, w: number, h: number, icon: string, kind = 'ghost', o: Loose = {}) {
  const K = BTN_KIND[kind] || BTN_KIND.ghost, p = pressOf(id), lip = h < 60 ? SHADOW.ySm : SHADOW.y;
  pressBegin(x, y, w, h, lip, p);
  panel(x, y, w, h, R.pill, K[0], null, { shadow: 0, lip: lip * (1 - p), lipColor: K[1], stroke: kind === 'ghost' ? UI.line : null, lw: LW.hair, edge: false });
  uiIcon(icon, x + w / 2, y + h / 2, o.size || 26, K[2]);
  pressShade(x, y, w, h, R.pill, p);
  ctx.restore();
  tapZone(id, x, y, w, h, !o.now);
}

// ---- 패널, 창, 줄 ---------------------------------------------------------------------------
/** 어두운 알약 판: 그림이나 배경 위에 얹는 표시(장소, 관계, 알림 한 줄, 뜨는 글자)의 바탕. a = 불투명도. */
export function uiPill(x: number, y: number, w: number, h: number, a = tune.pillAlpha) { ctx.fillStyle = rgbA(UI.navy, darkA(a)); ctx.beginPath(); ctx.roundRect(x, y, w, h, R.pill); ctx.fill(); }
/** popIn(p, cx, cy) … popEnd(): 그 사이에 그린 것이 (cx, cy) 를 중심으로 살짝 작은 데서 커지며 나타난다 (팝업). p = 0~1. 반드시 짝으로 쓴다. */
export function popIn(p: Loose, cx: number, cy: number) {
  const k = calmFx() ? 1 : 1 - tune.popFrom * (1 - easeBack(clamp(p, 0, 1)));
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-cx, -cy); ctx.globalAlpha *= clamp(p * 1.6, 0, 1);
}
export function popEnd() { ctx.restore(); }
/** uiDialog(p, w, h, title, draw): 확인 창. 화면을 가리고 가운데에 흰 카드가 뜬다. p = 0~1(열림). draw(x, y) 가 제목 아래 내용과 버튼을 그린다. 창 밖은 눌리지 않는다. */
export function uiDialog(p: Loose, w: number, h: number, title: Loose, draw: (x: number, y: number) => void) {
  const x = (W - w) / 2, y = (H - h) / 2;
  uiScrim(clamp(p, 0, 1));
  zone('dlg_bg', 0, 0, W, H);
  popIn(p, W / 2, H / 2);
  uiCard(x, y, w, h);
  if (title) text(title, W / 2, y + 62, FS.xl, UI.ink, 'center', true);
  draw(x, y);
  popEnd();
}
/** uiRow(id, x, y, w, h, o, draw): 목록의 한 줄(누를 수 있는 낮은 카드). o.locked 면 잠긴 모습(구획 바탕, 턱 없음). draw() 가 안쪽을 그린다. */
export function uiRow(id: string, x: number, y: number, w: number, h: number, o: Loose, draw: Loose) {
  btn(id, x, y, w, h, o.locked ? UI.paper2 : UI.card, null, draw, { r: R.md, stroke: UI.line, lw: LW.hair, shadow: o.locked ? 0 : SHADOW.y, hold: true });
}
/** relMark(i, x, y, s): 관계 단계 표시. 하트 하나에 단계가 색으로 보인다 (0 직장동료: 빈 하트 · 그 뒤로 분홍이 짙어진다). (x, y) = 가운데, s = 한 변. */
export function relMark(i: number, x: number, y: number, s = 20, onDark = false) {
  if (i <= 0) { ctx.save(); ctx.translate(x, y); ctx.scale(s / 24, s / 24); ctx.beginPath(); ctx.moveTo(0, 9); ctx.bezierCurveTo(-16.5, -3, -9, -15, 0, -6.5); ctx.bezierCurveTo(9, -15, 16.5, -3, 0, 9); ctx.strokeStyle = onDark ? UI.inkSoft : UI.ink3; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore(); return; }
  uiIcon('heart', x, y, s, i === 1 ? shade(UI.pink, 0.35) : i === 2 ? UI.pink : UI.pinkD);
}
/** relLabel(id 또는 단계, x, y, o): 관계 표시 + 단계 이름 한 줄. o.size(FS.xs) · o.color(ink2) · o.align · o.bold · o.onDark · o.tag(false 면 '사귀는 중' 같은 꼬리표를 빼고 단계만). 폭을 돌려준다. */
export function relLabel(who: Loose, x: number, y: number, o: Loose = {}) {
  const tag = typeof who === 'string' && o.tag !== false ? routeTag(who) : null; // 4단계: 사귀는 중 · 친구 · 서운함 꼬리표 (narrative/arc.ts). o.tag === false 면 붙이지 않는다 (따로 딱지로 그리는 화면)
  const i = typeof who === 'number' ? who : relStage(who), label = STORY.rel[i].label + (tag ? ` · ${tag}` : ''), size = o.size || FS.xs, is = size, gap = 6;
  setFont(size, !!o.bold); const tw = ctx.measureText(label).width, w = is + gap + tw, x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
  relMark(i, x0 + is / 2, y, is, !!o.onDark);
  text(label, x0 + is + gap, y + 1, size, o.color || UI.ink2, 'left', !!o.bold);
  return w;
}

/** routeBadge(id, x, y, o): '사귀는 중 · 대답 대기 · 친구 · 절친 · 서운함' 딱지. 그림이나 카드 위에 따로 붙인다. 사귀는 사이만 분홍이다. 붙일 것이 없으면 0, 있으면 폭을 돌려준다. */
export function routeBadge(id: string, x: number, y: number, o: Loose = {}): number {
  const tag = routeTag(id), names: Loose = (STORY.arcUi && STORY.arcUi.routeTag) || {};
  if (!tag) return 0;
  const k = tag === names.dating ? 'dating' : tag === names.held ? 'held' : tag === names.strain ? 'strain' : 'friend';
  if (k === 'dating') return menuTag(x, y, tag, UI.pink, UI.ink, { icon: 'heart', ...o });
  if (k === 'held') return menuTag(x, y, tag, UI.pinkL, UI.ink, { stroke: UI.pink, ...o });
  if (k === 'strain') return menuTag(x, y, tag, UI.navy, UI.white, o);
  return menuTag(x, y, tag, UI.mintL, UI.ink, { stroke: UI.mint, ...o });
}
/** dating(id): 지금 사귀는 사이로 보이는가 (서운한 동안에는 아니다). 카드 테두리와 표정을 고를 때 쓴다. */
export function dating(id: string): boolean { const t = routeTag(id); return !!t && t === ((STORY.arcUi && STORY.arcUi.routeTag) || {}).dating; }

// ---- 움직임 ---------------------------------------------------------------------------------
/** 움직임의 세기: 설정의 '흔들림·번쩍임 줄이기'가 켜져 있으면 0, 아니면 1. 숨쉬기 · 튐 · 올라오는 거리에 곱한다. */
export function motionK() { return calmFx() ? 0 : 1; }
/** drawChibiLive(id, cx, bottom, h, o): 살아 있는 치비. 한 장짜리 그림을 발밑을 축으로 변형한다: 숨쉬기(세로로 아주 조금), o.work 면 일하는 까딱임, o.hop(0~1) 이면 폴짝. 시간은 fxClock. */
export function drawChibiLive(id: string, cx: number, bottom: Loose, h: number, o: Loose = {}) {
  const m = motionK(), ph = (o.phase || 0), t = fxClock;
  const breath = 1 + m * tune.chibiBreath * Math.sin(t * Math.PI * 2 / tune.chibiBreathSec + ph);
  const work = o.work ? m * Math.sin(t * Math.PI * 2 / tune.chibiWorkSec + ph) : 0;
  const hop = m * (o.hop || 0);
  ctx.save(); ctx.translate(cx, bottom - hop * tune.chibiHop);
  if (work) ctx.rotate(work * tune.chibiWorkTilt);
  ctx.scale(1 / Math.sqrt(breath), breath * (1 - 0.04 * Math.abs(work))); // 부피가 유지되게 가로는 조금 줄어든다
  drawChibi(id, 0, 0, h);
  ctx.restore();
}
// stagger(i, gap, dur): 장면에 들어온 뒤 i 번째 요소의 등장 진행값 0~1 (state.sceneT 기준, 0.04초 간격, 0.22초 동안)
export function stagger(i: Loose, gap = tune.uiGap, dur = tune.uiIn) { return easeOut((G.state.sceneT - i * gap) / dur); }
// enter(p) … enterEnd(): 그 사이에 그린 것이 아래 16px 에서 올라오며 나타난다. p = 0~1 (stagger 의 값). 반드시 짝으로 쓴다
export function enter(p: Loose) { ctx.save(); ctx.translate(0, (1 - p) * MOTION.rise * motionK()); ctx.globalAlpha *= clamp(p, 0, 1); }
export function enterEnd() { ctx.restore(); }
// popScale(t, dur, amp): 강조 튐. t = 강조가 시작된 뒤 흐른 시간. 0.3초 동안 1 → 살짝 커졌다 → 1 인 배율을 돌려준다 (amp = 커지는 폭, 기본 0.12)
export function popScale(t: Loose, dur = MOTION.pop, amp = 0.12) { return t < 0 || t >= dur ? 1 : 1 + amp * motionK() * Math.sin(Math.PI * t / dur); }
// rollNum(id, target, dur): 숫자 굴림. 같은 id 로 매 프레임 부르면 target 이 바뀔 때마다 0.6초 동안 따라가는 값을 돌려준다. uiNum 과 같이 쓴다
const rolls: Record<string, Loose> = {};
export function rollNum(id: string, target: Loose, dur = MOTION.count) {
  let r = rolls[id];
  if (!r) r = rolls[id] = { from: target, to: target, t0: -9 };
  if (r.to !== target) { r.from = lerp(r.from, r.to, easeOut((fxClock - r.t0) / dur)); r.to = target; r.t0 = fxClock; }
  return lerp(r.from, r.to, easeOut((fxClock - r.t0) / dur));
}
export function rollSet(id: string, value: Loose) { rolls[id] = { from: value, to: value, t0: -9 }; } // 굴리지 않고 바로 그 값에서 시작하게 한다 (장면에 들어올 때)
export function staminaRow(x: number, y: number, n: Loose, s = 1) { for (let i = 0; i < 5; i++) drawBolt(x + i * 28 * s, y, s, i < n); }
// header(title, sub): 메뉴 화면의 머리. 크림 바탕 위 남색 제목(36) + 보조 문구(22) + 아래 가는 선. 높이 140
export function header(title: Loose, sub?: Loose) {
  fillRect(0, 0, W, 140, UI.paper);
  text(title, 360, sub ? 56 : 72, FS.xl, UI.ink, 'center', true);
  if (sub) text(sub, 360, 102, FS.sm, UI.ink2, 'center');
  fillRect(0, 139, W, LW.hair, UI.line);
}
