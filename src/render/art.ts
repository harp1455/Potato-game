import type { Loose } from '../core/types';
import { FONT, FONT_DISPLAY, FONT_NUM, H, W } from '../core/env';
import { ctx, fontEpoch, view } from '../core/screen';
import { backdrop, backdropImage, backdropScrim } from '../core/backdrop';
import { tune } from '../config';
import { ART } from '../assets/art';
import { getImg, imgFade, imgLoading } from '../assets/images';
import { ALPHA_HC, COLOR, COLOR_HC, FS, LW, R, SHADOW } from './tokens';
// 그림: 색, 패널과 글자, 음식, 손님, 크루 임시 스탠딩, 배경. 전부 코드로 그린다.

// 화면의 색과 치수. 색마다 역할이 하나씩 있다: 한 화면에 강조색은 하나, 나머지는 크림 바탕 · 흰 카드 · 남색 글자.
// 보라 계열과 그라데이션은 쓰지 않는다.
export const UI: { [K in keyof typeof COLOR]: string } & { rCard: number; rBtn: number; rCell: number } = {
  ...COLOR,                                 // 색은 전부 tokens.ts 의 COLOR (역할별)
  rCard: R.lg, rBtn: R.md, rCell: R.sm,     // 반지름: 카드, 버튼 · 줄, 작은 칸 (예전 이름. 새 코드는 R.*)
};
/** 색 대비 높이기: on 이면 UI 의 보조 글자 · 선 · 지문 색을 COLOR_HC 로, 아니면 COLOR 로 되돌린다. 설정이 바뀔 때 widgets.ts 가 부른다. */
export function setContrast(on: boolean) {
  for (const k of Object.keys(COLOR_HC) as (keyof typeof COLOR_HC)[]) (UI as Record<string, unknown>)[k] = on ? COLOR_HC[k] : COLOR[k];
  hc.on = on;
}
/** 지금 색 대비 높이기가 켜져 있는가 (어두운 판의 불투명도를 고를 때). */
export const hc = { on: false };
/** 어두운 판의 불투명도: 색 대비 높이기면 ALPHA_HC(1), 아니면 a. */
export function darkA(a: number): number { return hc.on ? ALPHA_HC : a; }
// 예전 이름: 값만 위 토큰에 맞췄다. 새로 쓰는 코드는 UI.* 를 쓴다.
export const C = {
  ink: UI.ink, ink2: UI.ink2, white: UI.white, paper: UI.paper,
  sun: UI.brand, sunD: UI.brandD, cherry: UI.cherry, cherryD: UI.cherryD,
  mint: UI.mint, mintD: UI.mintD, sky: '#9bd4f7', skyD: UI.sky,
  pink: UI.pink, grape: UI.sky, wood: '#f7a55a', woodD: '#cf7430',
  steel: '#eef1f5', steelD: '#b9c4d1', gray: UI.ink3, green: UI.mint,
  bun: '#f2a640', bunL: '#ffd27a', patty: '#7a4226', cheese: '#ffd84a',
  pickle: '#7cc242', gold: '#ffb300', ketchup: '#e8323c', skin: '#f6c19c',
};

// ---- 기본 도형과 글자 ----------------------------------------------------------------------
export function clear(c: Loose) { ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); if (typeof c === 'string') backdrop(c); } // 무대 밖 띠도 같은 색으로 (core/backdrop.ts). 위아래가 다른 장면은 뒤에 backdrop() 을 따로 부른다
// 글꼴 문자열은 (크기, 굵기, 글꼴)마다 한 번만 만든다. 같은 값을 다시 넣는 것은 core/screen.ts 가 걸러 낸다
// 글꼴은 셋: 'body' 런드리고딕(보통 500 → Regular, 굵게 800 → Bold), 'display' 베이글팻, 'num' 파셜산스 (둘 다 한 굵기라 400 으로 둔다: 가짜 굵기를 막는다)
// face 를 주지 않으면 굵은 FS.xl(36) 이상 글자(화면 제목, 큰 버튼)는 'display', 나머지는 'body'.
export type FontRole = 'body' | 'display' | 'num';
const fontStr = new Map<string, string>();
/** 글꼴 정하기: 크기, 굵게, 글꼴(생략하면 크기·굵기로 고른다). */
export function setFont(size: number, bold: Loose, face?: FontRole) {
  const fc: FontRole = face || (bold && size >= FS.xl ? 'display' : 'body');
  const k = fc + (bold ? -size : size);
  let f = fontStr.get(k);
  if (!f) { f = fc === 'body' ? `${bold ? '800 ' : '500 '}${size}px ${FONT}` : `400 ${size}px ${fc === 'display' ? FONT_DISPLAY : FONT_NUM}`; fontStr.set(k, f); }
  ctx.font = f;
}
export function text(s: Loose, x: number, y: number, size: number, c: Loose, align: CanvasTextAlign = 'center', bold = false) {
  setFont(size, bold); ctx.fillStyle = c; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
// textO(s, x, y, size, c, o, lw, align): 그림 위에 올리는 글자. 외곽선 없이 단색 글자 + 아래 2px(큰 글자 3px) 단색 그림자(o 색, 55%). lw 는 예전 호출용: 0 이면 그림자도 없다
export function textO(s: Loose, x: number, y: number, size: number, c = C.white, o = C.ink, lw = 6, align: CanvasTextAlign = 'center') {
  setFont(size, true); ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (o && lw) { const a = ctx.globalAlpha; ctx.globalAlpha = a * 0.55; ctx.fillStyle = o; ctx.fillText(s, x, y + (size >= 40 ? 3 : 2)); ctx.globalAlpha = a; }
  ctx.fillStyle = c; ctx.fillText(s, x, y);
}
// 줄바꿈 결과는 (글자 크기, 굵기, 폭, 문장)마다 기억해 둔다: 같은 문장을 프레임마다 다시 재지 않는다. 글꼴이 도착하면(fontEpoch) 비운다.
// 돌려준 배열은 여러 프레임이 같이 쓴다: 받은 쪽에서 고치지 말 것 (slice, forEach 는 괜찮다)
let wraps = new Map<string, string[]>(), wrapsOld = new Map<string, string[]>(), wrapEpoch = -1;
export function wrap(s: Loose, maxW: Loose, size: number, bold = false) { // 띄어쓰기 단위로 줄바꿈. 한 단어가 너무 길 때만 글자 단위로 자른다
  setFont(size, bold);
  if (wrapEpoch !== fontEpoch) { wrapEpoch = fontEpoch; wraps.clear(); wrapsOld.clear(); }
  const key = (bold ? -size : size) + '|' + maxW + '|' + s;
  let out = wraps.get(key);
  if (out) return out;
  out = wrapsOld.get(key) || wrapLines(String(s), maxW);
  if (wraps.size >= tune.wrapCacheMax) { wrapsOld = wraps; wraps = new Map(); } // 두 세대: 요즘 쓴 것만 남는다
  wraps.set(key, out);
  return out;
}
function wrapLines(s: string, maxW: Loose) {
  const out: string[] = []; let line = '';
  for (const word of s.split(' ')) {
    const t = line ? line + ' ' + word : word;
    if (ctx.measureText(t).width <= maxW) { line = t; continue; }
    if (line) { out.push(line); line = ''; }
    let w = word;
    while (ctx.measureText(w).width > maxW) { let k = w.length - 1; while (k > 1 && ctx.measureText(w.slice(0, k)).width > maxW) k--; out.push(w.slice(0, k)); w = w.slice(k); }
    line = w;
  }
  if (line) out.push(line);
  if (out.length > 1) { // 마지막 줄에 한두 글자만 남으면 앞줄에서 한 단어를 내려 균형을 맞춘다
    const a = out[out.length - 2], b = out[out.length - 1], i = a.lastIndexOf(' ');
    if (b.length <= 3 && i > 0 && ctx.measureText(a.slice(i + 1) + ' ' + b).width <= maxW) { out[out.length - 2] = a.slice(0, i); out[out.length - 1] = a.slice(i + 1) + ' ' + b; }
  }
  return out;
}
// 면이 있는 도형의 테두리: 굵은 남색 대신 그 면보다 한 톤 어두운 같은 색, 2.5px 이하. 테두리를 빼려면 stroke 에 null.
// (면 없이 선만 그릴 때는 준 색과 굵기 그대로)
const EDGE = 'edge';
function edgeOf(fill: Loose) { return luma(fill) > 0.86 ? UI.lineD : shade(fill, -0.26); }
function strokeLike(fill: Loose, stroke: Loose, lw: number) {
  if (!stroke) return;
  const soft = fill && (stroke === EDGE || stroke === C.ink);
  ctx.strokeStyle = soft ? edgeOf(fill) : stroke === EDGE ? C.ink : stroke;
  ctx.lineWidth = soft ? Math.min(lw || 2, 2.5) : lw || 4; ctx.stroke();
}
export function rr(x: number, y: number, w: number, h: number, r: Loose, fill: Loose, stroke: Loose = EDGE, lw?: Loose) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  strokeLike(fill, stroke, lw);
}
export function ell(x: number, y: number, rx: Loose, ry: Loose, fill: Loose, stroke: Loose = EDGE, lw?: Loose) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  strokeLike(fill, stroke, lw);
}
export function poly(pts: Loose, fill: Loose, stroke: Loose = EDGE, lw?: Loose, close = true) {
  ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  if (close) ctx.closePath();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  strokeLike(fill, stroke, lw);
}
export function line(x1: number, y1: number, x2: Loose, y2: Loose, c = C.ink, lw = 4) { poly([x1, y1, x2, y2], null, c, lw, false); }
export function won(n: Loose) { return '₩' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
export function at(x: number, y: number, s: Loose, fn: Loose, rot = 0) { ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(s, s); fn(); ctx.restore(); }
export function fillRect(x: number, y: number, w: number, h: number, c: Loose) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
export const clamp = (v: Loose, a: Loose, b: Loose) => Math.max(a, Math.min(b, v));
export const lerp = (a: Loose, b: Loose, t: Loose) => a + (b - a) * t;
export const easeOut = (t: Loose) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);                                  // 등장: 빨리 나와서 부드럽게 멈춘다
export const easeInOut = (t: Loose) => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }; // 화면 전환
export function easeBack(t: Loose) { t = clamp(t, 0, 1); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); } // 강조: 살짝 넘쳤다 돌아온다

export function rgbA(c: Loose, a: Loose) { // '#rrggbb' 를 투명도 a 의 색으로
  if (typeof c !== 'string' || c[0] !== '#' || c.length !== 7) return c;
  const n = parseInt(c.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
export function shade(c: Loose, f: Loose) { // f < 0 어둡게, f > 0 밝게
  if (typeof c !== 'string' || c[0] !== '#' || c.length !== 7) return c;
  const n = parseInt(c.slice(1), 16), t = f < 0 ? 0 : 255, k = Math.abs(f), m = (v: Loose) => Math.round(v + (t - v) * k);
  return `rgb(${m(n >> 16)},${m((n >> 8) & 255)},${m(n & 255)})`;
}
export function luma(c: Loose) {
  if (typeof c !== 'string' || c[0] !== '#' || c.length !== 7) return 0.5;
  const n = parseInt(c.slice(1), 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}
// ---- 화면 부품 -----------------------------------------------------------------------------
// 모든 면은 단색. 깊이는 그림자 규칙 하나로만: 아래 6px 남색 12% 한 겹 + 아래 2px 6% 한 겹 (번짐 없음).
// panel(x, y, w, h, r, c1, c2, o): 단색 면. c2 는 예전 호출용(쓰지 않는다). o.shadow(기본 6, 0 이면 없음) · o.lip(아래 턱의 높이: 버튼 전용, 그림자 대신 그린다) · o.stroke, o.lw(테두리) · o.edge === false 면 흰 면의 가는 테두리도 뺀다
export function panel(x: number, y: number, w: number, h: number, r: Loose, c1: Loose, c2: Loose = c1, o: Loose = {}) {
  const sh = o.shadow === undefined ? SHADOW.y : Math.min(SHADOW.y, o.shadow), light = luma(c1) > 0.93, lip = o.lip === true ? SHADOW.y : o.lip || 0;
  if (lip > 0) { ctx.fillStyle = o.lipColor || (light ? UI.lineD : shade(c1, -0.2)); ctx.beginPath(); ctx.roundRect(x, y + lip, w, h, r); ctx.fill(); }
  else if (sh > 0) {
    ctx.fillStyle = SHADOW.color; ctx.beginPath(); ctx.roundRect(x, y + sh, w, h, r); ctx.fill();
    ctx.fillStyle = SHADOW.color2; ctx.beginPath(); ctx.roundRect(x, y + Math.min(2, sh), w, h, r); ctx.fill();
  }
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = c1; ctx.fill();
  const edge = o.stroke || (light && o.edge !== false ? UI.line : null);
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = o.lw || (o.stroke ? LW.base : LW.hair); ctx.stroke(); }
}
// uiCard(x, y, w, h, o): 흰 카드. o.r(24) · o.fill(card) · o.shadow(false 나 0 이면 없음) · o.stroke(테두리색. false 면 없음) · o.lw
export function uiCard(x: number, y: number, w: number, h: number, o: Loose = {}) {
  panel(x, y, w, h, o.r === undefined ? UI.rCard : o.r, o.fill || UI.card, null, { shadow: o.shadow === false ? 0 : o.shadow, stroke: o.stroke || null, lw: o.lw, edge: o.stroke !== false });
}
// uiBar(x, y, w, h, frac, color, o): 둥근 진행 막대. frac 0~1 · o.back = 바탕색(기본 line)
export function uiBar(x: number, y: number, w: number, h: number, frac: Loose, color = UI.brand, o: Loose = {}) {
  ctx.fillStyle = o.back || UI.line; ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  const f = clamp(frac || 0, 0, 1); if (f <= 0.004) return;
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * f), h, h / 2); ctx.fill();
}
// uiScrim(a): 화면 전체를 어둡게 가린다. a = 세기 0~1 (기본 1). 한 프레임에 한 번만
export function uiScrim(a = 1) { const g = ctx.globalAlpha; ctx.globalAlpha = g * clamp(a, 0, 1); ctx.fillStyle = UI.scrim; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = g; backdropScrim(g * clamp(a, 0, 1)); } // 무대 밖 띠도 같은 세기로 가린다
// uiTag(x, y, label, bg, fg, o): 알약 태그. x = 왼쪽 끝(o.align 이 'center' · 'right' 면 가운데 · 오른쪽 끝), y = 세로 가운데. o.size(20) · o.h(size+14) · o.icon(uiIcon 이름) · o.pad · o.stroke. 폭을 돌려준다
export function uiTag(x: number, y: number, label: string, bg = UI.paper2, fg = UI.ink, o: Loose = {}) {
  const size = o.size || FS.xs, h = o.h || size + 14, pad = o.pad === undefined ? Math.round(h * 0.42) : o.pad, is = o.icon ? size : 0;
  setFont(size, true);
  const w = Math.ceil(ctx.measureText(label).width + pad * 2 + (is ? is + 6 : 0)), x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x0, y - h / 2, w, h, h / 2); ctx.fill();
  if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = LW.hair; ctx.stroke(); }
  if (is) uiIcon(o.icon, x0 + pad + is / 2, y, is, fg);
  text(label, x0 + pad + (is ? is + 6 : 0), y + 1, size, fg, 'left', true);
  return w;
}
/** uiNum 의 글자: 수를 주면 천 단위 쉼표를 붙인다(글자는 그대로). */
function numStr(value: Loose): string { return typeof value === 'number' ? Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') : String(value); }
/** 숫자의 글꼴: FS.lg(28) 이상의 큰 숫자(합계, 점수, 주급)는 파셜산스, 작은 숫자(상단 막대, 배지, 가격표)는 본문 굵게. 파셜산스는 폭이 넓어 좁은 칸에 넘친다. */
function numFace(size: number): FontRole { return size >= FS.lg ? 'num' : 'body'; }
/** uiNum 이 그릴 폭 (자리마다 같은 폭). 칸 크기를 숫자에 맞출 때 쓴다. */
export function numWidth(value: Loose, size: number): number {
  const s = numStr(value); setFont(size, true, numFace(size));
  const dw = ctx.measureText('0').width; let w = 0;
  for (const ch of s) w += ch >= '0' && ch <= '9' ? dw : ctx.measureText(ch).width;
  return w;
}
// uiNum(value, x, y, size, color, align, maxW): 숫자. 자리마다 폭이 같아서 굴러도 흔들리지 않는다. 폭을 돌려준다
// maxW 를 주면 그 폭을 넘을 때 글자 크기를 줄여 칸 밖으로 나가지 않게 한다 (숫자 글꼴이 넓다)
export function uiNum(value: Loose, x: number, y: number, size: number, color = UI.ink, align = 'center', maxW = 0) {
  const s = numStr(value);
  if (maxW > 0) { const w0 = numWidth(s, size); if (w0 > maxW) size = Math.max(8, Math.floor(size * maxW / w0)); }
  setFont(size, true, numFace(size)); ctx.fillStyle = color; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  const dw = ctx.measureText('0').width, ws = []; let w = 0;
  for (const ch of s) { const cw = ch >= '0' && ch <= '9' ? dw : ctx.measureText(ch).width; ws.push(cw); w += cw; }
  let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x, i = 0;
  for (const ch of s) { ctx.fillText(ch, cx + ws[i] / 2, y); cx += ws[i++]; }
  return w;
}
// uiIcon(name, x, y, s, color): 한 가지 색의 작은 아이콘. (x, y) = 가운데, s = 한 변.
// name: pin heart bolt clock coin star check lock skip auto log pause close arrow(오른쪽) left up down plus
export function uiIcon(name: Loose, x: number, y: number, s: Loose, color = UI.ink) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 24, s / 24);
  ctx.fillStyle = ctx.strokeStyle = color; ctx.lineWidth = 2.6; ctx.lineCap = ctx.lineJoin = 'round';
  const P = (pts: Loose, close?: Loose) => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); if (close) ctx.closePath(); };
  const solid = (pts?: Loose) => { P(pts, true); ctx.fill(); ctx.lineWidth = 1.6; ctx.stroke(); };
  ctx.beginPath();
  if (name === 'pin') { ctx.arc(0, -3, 7.5, Math.PI * 0.85, Math.PI * 0.15); ctx.lineTo(0, 11); ctx.closePath(); ctx.moveTo(3, -3); ctx.arc(0, -3, 3, 0, Math.PI * 2); ctx.fill('evenodd'); }
  else if (name === 'heart') { ctx.moveTo(0, 10); ctx.bezierCurveTo(-18.5, -3.5, -10, -17, 0, -7); ctx.bezierCurveTo(10, -17, 18.5, -3.5, 0, 10); ctx.fill(); }
  else if (name === 'bolt') solid([3, -11, -7, 2, -1, 2, -3, 11, 7, -2, 1, -2]);
  else if (name === 'clock') { ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.stroke(); P([0, -5, 0, 0, 4, 2.5]); ctx.stroke(); }
  else if (name === 'coin') { ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 2; P([-4.5, -3.5, -2.2, 4, 0, -1.5, 2.2, 4, 4.5, -3.5]); ctx.stroke(); }
  else if (name === 'star') { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 4.8 : 10.5; p.push(Math.cos(a) * q, Math.sin(a) * q); } solid(p); }
  else if (name === 'check') { ctx.lineWidth = 3.2; P([-8, 0.5, -2.5, 6, 8.5, -6]); ctx.stroke(); }
  else if (name === 'lock') { ctx.roundRect(-7.5, -1.5, 15, 11.5, 3); ctx.fill(); ctx.beginPath(); ctx.moveTo(-4.5, -1); ctx.lineTo(-4.5, -5); ctx.arc(0, -5, 4.5, Math.PI, 0); ctx.lineTo(4.5, -1); ctx.stroke(); }
  else if (name === 'skip') { solid([-10, -7, -1, 0, -10, 7]); solid([1, -7, 10, 0, 1, 7]); }
  else if (name === 'auto') solid([-5.5, -8, 8, 0, -5.5, 8]);
  else if (name === 'log') { P([-8, -6, 8, -6]); ctx.stroke(); P([-8, 0, 8, 0]); ctx.stroke(); P([-8, 6, 3, 6]); ctx.stroke(); }
  else if (name === 'pause') { ctx.roundRect(-7.5, -8.5, 5.5, 17, 1.8); ctx.roundRect(2, -8.5, 5.5, 17, 1.8); ctx.fill(); }
  else if (name === 'close') { ctx.lineWidth = 3; P([-7, -7, 7, 7]); ctx.stroke(); P([7, -7, -7, 7]); ctx.stroke(); }
  else if (name === 'plus') { ctx.lineWidth = 3; P([-8, 0, 8, 0]); ctx.stroke(); P([0, -8, 0, 8]); ctx.stroke(); }
  else { // 화살표 (꺾쇠)
    ctx.rotate(({ left: Math.PI, up: -Math.PI / 2, down: Math.PI / 2 } as Record<string, number>)[name] || 0); ctx.lineWidth = 3; P([-4, -8, 4, 0, -4, 8]); ctx.stroke();
  }
  ctx.restore();
}
// uiBands(x0, y0, x1, y1, c, t): 아주 옅은 큰 사선 띠 셋. t 를 주면 천천히 흐른다 (바탕 장식은 이것 하나만 쓴다)
export function uiBands(x0: number, y0: number, x1: number, y1: number, c: Loose, t = 0) {
  const w = x1 - x0, h = y1 - y0, span = w + h, lean = h * 0.5;
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip(); ctx.fillStyle = c;
  [[0.02, 0.16], [0.4, 0.07], [0.62, 0.24]].forEach(([at0, bw]) => {
    const bx = x0 - lean + ((at0 * span + t * 14) % span), ww = bw * span;
    for (const dx of [0, -span]) { ctx.beginPath(); ctx.moveTo(bx + dx + lean, y0); ctx.lineTo(bx + dx + lean + ww, y0); ctx.lineTo(bx + dx + ww, y1); ctx.lineTo(bx + dx, y1); ctx.closePath(); ctx.fill(); }
  });
  ctx.restore();
}

// ---- 아이콘 --------------------------------------------------------------------------------
// 일러스트 이미지: config.js 의 ART.img 에 있으면 그것을 쓰고, 없으면 아래의 선 그림으로 대신한다
export const ITEM_IMG: Record<string, string> = { burger: 'hamburger', burger_np: 'hamburger', double: 'hamburger', season: 'hamburger', fries: 'french_fries', drink: 'cup_with_straw', cone: 'soft_ice_cream',
  bun: 'bread', patty: 'cut_of_meat', cheese: 'cheese_wedge', pickle: 'cucumber', gold: 'honey_pot', ketchup: 'tomato', trash: 'wastebasket', bag: 'takeout_box' };
export const SPECIAL_IMG: Record<string, string> = { chicken: 'poultry_leg', bulgogi: 'pot_of_food', egg: 'cooking', jalapeno: 'hot_pepper' };
export const PEOPLE = ['man_student', 'man_office_worker', 'old_woman', 'man_singer', 'woman', 'old_man', 'man_artist', 'woman_office_worker', 'man_technologist', 'woman_student'];
export function pic(name: Loose) { const p = ART && ART.img && ART.img[name]; return p ? getImg(p) : null; }
export function drawPic(im: Loose, x: number, y: number, size: number) { const k = size / Math.max(im.naturalWidth, im.naturalHeight); ctx.drawImage(im, x - im.naturalWidth * k / 2, y - im.naturalHeight * k / 2, im.naturalWidth * k, im.naturalHeight * k); }

// ---- 손님 ----------------------------------------------------------------------------------
export const CUSTOMER_NAMES = ['학생', '회사원', '할머니', '클러버', '관광객'];

// ---- 크루 임시 스탠딩 (NAI 이미지가 들어오기 전까지) ------------------------------------------
export const CREW_LOOK: Record<string, Loose> = {
  seongdo: { sw: 128, hw: 60, hair: '#1b1e24', eye: '#d92b3a', brow: 5, top: 'uniform', smiley: true,
    hairPts: [-64, -80, -66, -124, -44, -152, 0, -160, 46, -152, 66, -124, 64, -80, 48, -110, 8, -126, -28, -116] },
  minjun: { sw: 150, hw: 66, hair: '#1b1e24', eye: '#1b1e24', brow: 7, top: 'uniform', flat: true,
    hairPts: [-70, -84, -74, -128, -52, -168, -34, -148, -16, -182, 2, -150, 22, -184, 36, -150, 56, -170, 74, -126, 70, -84, 50, -112, 10, -122, -30, -116] },
  gwangsik: { sw: 136, hw: 62, hair: '#2a2d33', eye: '#e3a917', brow: 6, top: 'uniform', flat: true, streak: true, aged: true,
    hairPts: [-66, -84, -68, -128, -42, -158, 10, -168, 54, -152, 70, -118, 66, -84, 56, -118, 22, -138, -30, -132, -54, -110] },
  gwancheol: { sw: 152, hw: 66, hair: '#20232a', eye: '#4a3324', brow: 6, top: 'uniform', smiley: true, aged: true,
    hairPts: [-70, -88, -72, -128, -48, -156, 0, -164, 48, -156, 72, -128, 70, -88, 58, -120, 0, -132, -58, -120] },
  daeheon: { sw: 146, hw: 62, hair: '#d2362f', eye: '#4a3324', brow: 6, top: 'jacket', sharp: true, skin: '#eab084',
    hairPts: [-68, -84, -72, -130, -50, -166, -10, -180, 30, -172, 62, -150, 74, -112, 68, -84, 58, -110, 42, -96, 30, -124, -6, -136, -42, -120] },
  taebeom: { sw: 158, hw: 66, hair: '#6f4628', eye: '#4a3324', brow: 7, top: 'tank', sharp: true, beard: true, aged: true, skin: '#e3a475',
    hairPts: [-70, -90, -72, -130, -52, -152, 0, -158, 52, -152, 72, -130, 70, -90, 58, -122, 0, -130, -58, -122] },
};

// ---- 배경 ----------------------------------------------------------------------------------
// checker(x0, y0, x1, y1, size, c1, c2): 화면 바탕. 단색(c1) 위에 아주 옅은 큰 사선 띠(c2, 정지). 무늬는 없다. size 는 예전 호출용
function checker(x0: number, y0: number, x1: number, y1: number, size: number, c1: Loose, c2: Loose) {
  fillRect(x0, y0, x1 - x0, y1 - y0, c1);
  if (c2 && c2 !== c1) uiBands(x0, y0, x1, y1, c2);
}
/** 배경 그림이 오는 동안 까는 바탕색. */
const BG_WAIT = '#1b2130';
/** drawLoc(loc, t, full): 이벤트 배경. full 이면 무대가 아니라 화면 전체(view 범위)에 한 번에 깐다: 무대 밖 띠와 경계가 생기지 않는다 (scene.bleed 장면용). */
export function drawLoc(loc: Loose, t: Loose, full = false) {
  const X0 = full ? view.x0 : 0, Y0 = full ? view.y0 : 0, RW = full ? view.x1 - view.x0 : W, RH = full ? view.y1 - view.y0 : H;
  if (ART && ART.bg && !ART.bg[loc] && ART.bgAlias && ART.bgAlias[loc]) loc = ART.bgAlias[loc]; // 그림이 없는 장소는 비슷한 배경으로
  const bp = ART && ART.bg && ART.bg[loc], bi = bp ? getImg(bp) : null, fade = bi ? imgFade(bp) : 0;
  if (bi) {
    if (fade < 1) { fillRect(X0, Y0, RW, RH, BG_WAIT); backdrop(BG_WAIT); } // 막 도착한 그림: 어두운 바탕 위로 살짝 떠오른다
    ctx.save(); ctx.globalAlpha *= fade;
    backdropImage(bi); // 무대 밖 띠: 같은 그림을 넓혀 깔고 어둡게 덮는다
    const k = Math.max(RW / bi.naturalWidth, RH / bi.naturalHeight);
    ctx.drawImage(bi, X0 + (RW - bi.naturalWidth * k) / 2, Y0 + (RH - bi.naturalHeight * k) / 2, bi.naturalWidth * k, bi.naturalHeight * k);
    ctx.restore();
    if (loc === 'eaves') for (let i = 0; i < 44; i++) { const x = (i * 61 + t * 40) % W, y = (i * 97 + t * 900) % H; line(x, y, x - 6, y + 26, 'rgba(190,214,240,0.55)', 3); }
    return;
  }
  const L = ({
    crewroom: ['#dff3ff', '#cdeafb'], alley: ['#2b3a4d', '#243242'], hall: ['#2a3b52', '#233347'], grill: ['#e9eef3', '#dbe3ea'],
    freezer: ['#d9f4ff', '#c4ebfb'], eaves: ['#33455c', '#2b3b50'], counter: ['#fff3da', '#ffe9be'], street: ['#1f2e45', '#1a273b'],
  } as Record<string, string[]>)[loc] || ['#eee', '#ddd'];
  if (bp && imgLoading(bp)) { fillRect(X0, Y0, RW, RH, BG_WAIT); backdrop(BG_WAIT); return; } // 그림이 오는 중: 임시 그림을 먼저 보이지 않고 어두운 바탕만 (설계: 배경은 그림이 오면 바로 나타난다)
  checker(X0, Y0, X0 + RW, Y0 + RH, 60, L[0], L[1]);
  backdrop(L[0]);
  if (loc === 'crewroom') for (let i = 0; i < 5; i++) { panel(30 + i * 134, 60, 120, 540, 10, '#8fb7d9', '#6f9cc4', { shadow: 4 }); rr(52 + i * 134, 100, 76, 14, 4, C.ink, null); ell(132 + i * 134, 330, 6, 6, C.sun); }
  if (loc === 'alley') {
    panel(470, 40, 200, 150, 12, C.steel, C.steelD); for (let i = 0; i < 5; i++) line(492, 66 + i * 26, 648, 66 + i * 26, C.ink2, 4);
    panel(40, 400, 140, 210, 12, C.mint, C.mintD); ell(600, 300, 60, 60, 'rgba(255,210,63,0.18)', null); ell(600, 300, 16, 16, C.sun);
  }
  if (loc === 'hall') { panel(40, 50, 640, 300, 14, '#16233a', '#16233a', { lip: false }); ell(560, 130, 30, 30, '#fff1b0', null); for (let i = 0; i < 3; i++) { rr(60 + i * 220, 500, 160, 20, 6, C.wood); panel(90 + i * 220, 440, 100, 60, 10, C.cherry, C.cherryD, { shadow: 0 }); } }
  if (loc === 'grill') { poly([60, 30, 660, 30, 600, 140, 120, 140], C.steelD); panel(60, 470, 600, 140, 12, '#6b7f91', '#4b5a68'); for (let i = 0; i < 6; i++) line(100 + i * 100, 492, 100 + i * 100, 590, C.ink, 6); }
  if (loc === 'freezer') { for (let i = 0; i < 6; i++) panel(40 + (i % 3) * 220, 70 + Math.floor(i / 3) * 270, 190, 230, 10, '#e2b97d', '#c99a5b', { shadow: 4 }); for (let i = 0; i < 20; i++) ell(40 + (i * 97) % 640, 30 + (i * 53 + t * 20) % 600, 4, 4, C.white, null); }
  if (loc === 'eaves') { fillRect(0, 0, W, 70, '#1c2338'); for (let i = 0; i < 44; i++) { const x = (i * 61 + t * 40) % W, y = (i * 97 + t * 900) % 620 + 70; line(x, y, x - 6, y + 26, '#9fc8ef', 3); } }
  if (loc === 'counter') { panel(60, 440, 600, 170, 12, C.wood, C.woodD); panel(420, 330, 180, 130, 12, C.steel, C.steelD); rr(440, 350, 140, 60, 6, C.ink); text('₩', 510, 380, 34, C.mint, 'center', true); }
  if (loc === 'street') {
    for (let i = 0; i < 16; i++) fillRect(20 + (i * 139) % 680, 30 + (i * 71) % 360, 4, 4, 'rgba(255,255,255,0.8)');
    for (let i = 0; i < 5; i++) { fillRect(i * 150, 380 - (i % 3) * 60, 130, 260, '#0f1a2b'); ctx.fillStyle = C.sun; for (let k = 0; k < 6; k++) ctx.fillRect(i * 150 + 18 + (k % 3) * 36, 400 - (i % 3) * 60 + Math.floor(k / 3) * 50, 14, 20); }
    panel(520, 250, 150, 60, 10, C.mint, C.mintD); text('BUS', 595, 281, 26, C.white, 'center', true); line(595, 310, 595, 600, C.steelD, 8);
  }
}
