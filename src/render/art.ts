import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { FONT, H, W } from '../core/env';
import { ctx } from '../core/screen';
import { ART } from '../assets/art';
import { getImg } from '../assets/images';
// 그림: 색, 패널과 글자, 음식, 손님, 크루 임시 스탠딩, 배경. 전부 코드로 그린다.

// 화면의 색과 치수. 색마다 역할이 하나씩 있다: 한 화면에 강조색은 하나, 나머지는 크림 바탕 · 흰 카드 · 남색 글자.
// 보라 계열과 그라데이션은 쓰지 않는다.
export const UI = {
  ink: '#1d2a3c', ink2: '#66728a', ink3: '#a6afbf', line: '#e8dfd0',            // 글자, 보조 글자, 비활성, 가는 선
  paper: '#fff7e8', paper2: '#fdeed2', card: '#ffffff',                          // 화면 바탕, 구획 바탕, 카드
  brand: '#ffc62e', brandD: '#e5a400', brandL: '#ffe9a8',                        // 브랜드 버터 옐로
  cherry: '#f0485a', cherryD: '#c8323f', cherryL: '#ffe1e4',                     // 경고, 피크타임, 주요 강조
  mint: '#12b596', mintD: '#0a8f76', mintL: '#d6f5ee',                           // 성공, 완료, 배달
  sky: '#3b9fe6', skyL: '#dcefff',                                               // 정보
  pink: '#ff6b9a', pinkD: '#e04a7d', pinkL: '#ffe0ea',                           // 호감도 전용
  navy: '#1b2638', scrim: 'rgba(16,24,38,0.62)',                                 // 어두운 판과 대사 창, 화면 가림
  rCard: 24, rBtn: 20, rCell: 12,                                                // 반지름: 카드, 버튼, 작은 칸
};
// 예전 이름: 값만 위 토큰에 맞췄다. 새로 쓰는 코드는 UI.* 를 쓴다.
export const C = {
  ink: UI.ink, ink2: UI.ink2, white: '#ffffff', paper: UI.paper,
  sun: UI.brand, sunD: UI.brandD, cherry: UI.cherry, cherryD: UI.cherryD,
  mint: UI.mint, mintD: UI.mintD, sky: '#9bd4f7', skyD: UI.sky,
  pink: UI.pink, grape: UI.sky, wood: '#f7a55a', woodD: '#cf7430',
  steel: '#eef1f5', steelD: '#b9c4d1', gray: UI.ink3, green: UI.mint,
  bun: '#f2a640', bunL: '#ffd27a', patty: '#7a4226', cheese: '#ffd84a',
  pickle: '#7cc242', gold: '#ffb300', ketchup: '#e8323c', skin: '#f6c19c',
};

// ---- 기본 도형과 글자 ----------------------------------------------------------------------
export function clear(c: Loose) { ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); }
export function setFont(size: number, bold: Loose) { ctx.font = `${G.JUA ? '' : bold ? '800 ' : '500 '}${size}px ${FONT}`; }
export function text(s: Loose, x: number, y: number, size: number, c: Loose, align: CanvasTextAlign = 'center', bold = false) {
  setFont(size, bold); ctx.fillStyle = c; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
// textO(s, x, y, size, c, o, lw, align): 그림 위에 올리는 글자. 외곽선 없이 단색 글자 + 아래 2px(큰 글자 3px) 단색 그림자(o 색, 55%). lw 는 예전 호출용: 0 이면 그림자도 없다
export function textO(s: Loose, x: number, y: number, size: number, c = C.white, o = C.ink, lw = 6, align: CanvasTextAlign = 'center') {
  setFont(size, true); ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (o && lw) { const a = ctx.globalAlpha; ctx.globalAlpha = a * 0.55; ctx.fillStyle = o; ctx.fillText(s, x, y + (size >= 40 ? 3 : 2)); ctx.globalAlpha = a; }
  ctx.fillStyle = c; ctx.fillText(s, x, y);
}
export function wrap(s: Loose, maxW: Loose, size: number, bold = false) { // 띄어쓰기 단위로 줄바꿈. 한 단어가 너무 길 때만 글자 단위로 자른다
  setFont(size, bold);
  const out = []; let line = '';
  for (const word of String(s).split(' ')) {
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
function para(s: Loose, x: number, y: number, maxW: Loose, size: number, c: Loose, lh: Loose, align: CanvasTextAlign = 'left', bold = false) {
  const lines = wrap(s, maxW, size, bold);
  lines.forEach((l, i) => text(l, x, y + i * lh, size, c, align, bold));
  return lines.length;
}
// 면이 있는 도형의 테두리: 굵은 남색 대신 그 면보다 한 톤 어두운 같은 색, 2.5px 이하. 테두리를 빼려면 stroke 에 null.
// (면 없이 선만 그릴 때는 준 색과 굵기 그대로)
const EDGE = 'edge';
function edgeOf(fill: Loose) { return luma(fill) > 0.86 ? '#dcd2c0' : shade(fill, -0.26); }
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
function vgrad(y0: number, y1: number, c1: Loose, _c2?: Loose) { return c1; } // 그라데이션은 쓰지 않는다: 언제나 한 가지 색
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
  const sh = o.shadow === undefined ? 6 : Math.min(6, o.shadow), light = luma(c1) > 0.93, lip = o.lip === true ? 6 : o.lip || 0;
  if (lip > 0) { ctx.fillStyle = o.lipColor || (light ? '#e0d6c4' : shade(c1, -0.2)); ctx.beginPath(); ctx.roundRect(x, y + lip, w, h, r); ctx.fill(); }
  else if (sh > 0) {
    ctx.fillStyle = 'rgba(29,42,60,0.12)'; ctx.beginPath(); ctx.roundRect(x, y + sh, w, h, r); ctx.fill();
    ctx.fillStyle = 'rgba(29,42,60,0.06)'; ctx.beginPath(); ctx.roundRect(x, y + Math.min(2, sh), w, h, r); ctx.fill();
  }
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = c1; ctx.fill();
  const edge = o.stroke || (light && o.edge !== false ? UI.line : null);
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = o.lw || (o.stroke ? 2 : 1.5); ctx.stroke(); }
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
function bar(x: number, y: number, w: number, h: number, frac: Loose, c: Loose, back: Loose) { uiBar(x, y, w, h, frac, c, { back }); } // 예전 이름
// uiScrim(a): 화면 전체를 어둡게 가린다. a = 세기 0~1 (기본 1). 한 프레임에 한 번만
export function uiScrim(a = 1) { const g = ctx.globalAlpha; ctx.globalAlpha = g * clamp(a, 0, 1); ctx.fillStyle = UI.scrim; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = g; }
// uiTag(x, y, label, bg, fg, o): 알약 태그. x = 왼쪽 끝(o.align 이 'center' · 'right' 면 가운데 · 오른쪽 끝), y = 세로 가운데. o.size(20) · o.h(size+14) · o.icon(uiIcon 이름) · o.pad · o.stroke. 폭을 돌려준다
export function uiTag(x: number, y: number, label: string, bg = UI.paper2, fg = UI.ink, o: Loose = {}) {
  const size = o.size || 20, h = o.h || size + 14, pad = o.pad === undefined ? Math.round(h * 0.42) : o.pad, is = o.icon ? size : 0;
  setFont(size, true);
  const w = Math.ceil(ctx.measureText(label).width + pad * 2 + (is ? is + 6 : 0)), x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x0, y - h / 2, w, h, h / 2); ctx.fill();
  if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
  if (is) uiIcon(o.icon, x0 + pad + is / 2, y, is, fg);
  text(label, x0 + pad + (is ? is + 6 : 0), y + 1, size, fg, 'left', true);
  return w;
}
// uiNum(value, x, y, size, color, align): 숫자. 자리마다 폭이 같아서 굴러도 흔들리지 않는다. 수를 주면 천 단위 쉼표를 붙인다(글자는 그대로). 폭을 돌려준다
export function uiNum(value: Loose, x: number, y: number, size: number, color = UI.ink, align = 'center') {
  const s = typeof value === 'number' ? Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') : String(value);
  setFont(size, true); ctx.fillStyle = color; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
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
function drawBunny_unused(x: number, y: number, s: Loose, rot = 0) { // 번 모양 토끼 '버니'
  at(x, y, s, () => {
    ell(-14, -34, 9, 24, C.paper); ell(14, -34, 9, 24, C.paper);
    ell(-14, -32, 4, 14, C.pink, null); ell(14, -32, 4, 14, C.pink, null);
    ctx.beginPath(); ctx.moveTo(-40, 14); ctx.quadraticCurveTo(-40, -26, 0, -26); ctx.quadraticCurveTo(40, -26, 40, 14);
    ctx.closePath(); ctx.fillStyle = C.bun; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.stroke();
    rr(-40, 14, 80, 14, 6, C.bunL);
    ell(-12, -2, 3.5, 4.5, C.ink, null); ell(12, -2, 3.5, 4.5, C.ink, null);
    ell(-21, 5, 5, 3, C.pink, null); ell(21, 5, 5, 3, C.pink, null);
    ctx.beginPath(); ctx.arc(0, 4, 5, 0.1, Math.PI - 0.1); ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.stroke();
    ell(-22, -14, 3, 1.5, C.paper, null); ell(4, -18, 3, 1.5, C.paper, null); ell(24, -10, 3, 1.5, C.paper, null);
  }, rot);
}
function bunTop(y: number, w: number) {
  ctx.beginPath(); ctx.moveTo(-w, y); ctx.quadraticCurveTo(-w, y - w * 0.8, 0, y - w * 0.8); ctx.quadraticCurveTo(w, y - w * 0.8, w, y);
  ctx.closePath(); ctx.fillStyle = C.bun; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.stroke();
  ell(-w * 0.4, y - w * 0.45, 4, 2, C.paper, null); ell(w * 0.1, y - w * 0.6, 4, 2, C.paper, null); ell(w * 0.5, y - w * 0.35, 4, 2, C.paper, null);
}
function bottle(c: Loose, label: string) { // 소스 통
  poly([-8, -40, 8, -40, 5, -28, -5, -28], c);
  rr(-20, -28, 40, 62, 12, c); rr(-14, -8, 28, 22, 6, C.white, C.ink, 3);
  ell(0, 3, 6, 6, label, null);
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.roundRect(-14, -22, 6, 20, 3); ctx.fill();
}
// 일러스트 이미지: config.js 의 ART.img 에 있으면 그것을 쓰고, 없으면 아래의 선 그림으로 대신한다
export const ITEM_IMG: Record<string, string> = { burger: 'hamburger', burger_np: 'hamburger', double: 'hamburger', season: 'hamburger', fries: 'french_fries', drink: 'cup_with_straw', cone: 'soft_ice_cream',
  bun: 'bread', patty: 'cut_of_meat', cheese: 'cheese_wedge', pickle: 'cucumber', gold: 'honey_pot', ketchup: 'tomato', trash: 'wastebasket', bag: 'takeout_box' };
export const SPECIAL_IMG: Record<string, string> = { chicken: 'poultry_leg', bulgogi: 'pot_of_food', egg: 'cooking', jalapeno: 'hot_pepper' };
export const PEOPLE = ['man_student', 'man_office_worker', 'old_woman', 'man_singer', 'woman', 'old_man', 'man_artist', 'woman_office_worker', 'man_technologist', 'woman_student'];
export function pic(name: Loose) { const p = ART && ART.img && ART.img[name]; return p ? getImg(p) : null; }
export function drawPic(im: Loose, x: number, y: number, size: number) { const k = size / Math.max(im.naturalWidth, im.naturalHeight); ctx.drawImage(im, x - im.naturalWidth * k / 2, y - im.naturalHeight * k / 2, im.naturalWidth * k, im.naturalHeight * k); }
function drawItem_unused(id: string, x: number, y: number, s: Loose) { // 음식과 재료, 기준 크기 약 80px
  const spName = SPECIAL_IMG[G.curSeason ? G.curSeason.special : 'chicken'], im = pic(id === 'special' ? spName : ITEM_IMG[id]);
  if (im) {
    const z = 88 * s;
    if (id === 'double') { drawPic(im, x - 7 * s, y + 9 * s, z * 0.84); drawPic(im, x + 7 * s, y - 9 * s, z * 0.84); } else drawPic(im, x, y, z);
    if (id === 'burger_np') at(x + 28 * s, y + 24 * s, s, () => { ell(0, 0, 18, 18, C.white, C.cherry, 3); const c = pic('cucumber'); if (c) drawPic(c, 0, 0, 24); line(-11, 11, 11, -11, C.cherry, 5); });
    if (id === 'season') at(x + 28 * s, y + 24 * s, s, () => { ell(0, 0, 19, 19, C.white, C.sunD, 3); const c = pic(spName); if (c) drawPic(c, 0, 0, 28); });
    return;
  }
  at(x, y, s, () => {
    if (id === 'burger' || id === 'double' || id === 'burger_np') {
      const dbl = id === 'double'; let yy = 32;
      rr(-34, yy - 12, 68, 14, 6, C.bunL); yy -= 12;
      rr(-36, yy - 12, 72, 12, 5, C.patty); yy -= 12;
      if (dbl) { poly([-38, yy, 38, yy, 30, yy - 8, -30, yy - 8], C.cheese); yy -= 8; rr(-36, yy - 12, 72, 12, 5, C.patty); yy -= 12; }
      if (id !== 'burger_np') { for (let i = -1; i <= 1; i++) ell(i * 22, yy - 3, 11, 5, C.pickle, C.ink, 3); yy -= 6; }
      rr(-34, yy - 6, 68, 7, 3, dbl ? C.ketchup : C.gold, C.ink, 3); yy -= 6;
      bunTop(yy, 36);
      if (id === 'burger_np') { // 피클 빼기 표시
        ell(30, 22, 17, 17, C.white); ell(30, 22, 9, 5, C.pickle, C.ink, 2); line(19, 33, 41, 11, C.cherry, 5);
      }
    } else if (id === 'fries') {
      for (let i = -3; i <= 3; i++) rr(i * 8 - 4, -34 + Math.abs(i) * 5, 8, 44, 2, C.sun, C.ink, 3);
      poly([-30, -4, 30, -4, 22, 34, -22, 34], C.cherry);
      ell(0, 14, 9, 7, C.sun, C.ink, 3);
    } else if (id === 'drink') {
      line(8, -40, 14, -18, C.cherry, 5);
      poly([-22, -18, 22, -18, 16, 34, -16, 34], C.white);
      poly([-20, 0, 20, 0, 18, 14, -18, 14], C.mint, null);
      rr(-26, -24, 52, 10, 4, C.white);
    } else if (id === 'cone') {
      poly([-16, 0, 16, 0, 0, 38], '#eaa860');
      line(-8, 6, 6, 22, C.woodD, 2); line(8, 6, -6, 22, C.woodD, 2);
      ell(0, -6, 20, 10, C.white); ell(0, -18, 15, 9, C.white); ell(0, -29, 9, 7, C.white);
      poly([0, -42, 5, -34, -3, -33], C.white, C.ink, 3);
    } else if (id === 'bun') {
      rr(-34, 12, 68, 14, 6, C.bunL); bunTop(6, 34);
    } else if (id === 'patty') {
      ell(0, 6, 36, 14, C.patty); line(-18, 2, 14, 2, '#9c5a36', 3); line(-10, 10, 20, 10, '#9c5a36', 3);
    } else if (id === 'cheese') {
      poly([-30, 6, 0, -16, 30, 6, 0, 28], C.cheese); ell(-6, 4, 4, 3, C.sunD, null); ell(10, 10, 3, 2, C.sunD, null);
    } else if (id === 'pickle') {
      ell(-12, 2, 18, 14, C.pickle); ell(14, 8, 16, 12, C.pickle);
      ell(-12, 2, 9, 6, '#a8dd6f', null); ell(14, 8, 8, 5, '#a8dd6f', null);
    } else if (id === 'gold') { bottle(C.gold, C.sunD);
    } else if (id === 'ketchup') { bottle(C.ketchup, C.cherryD);
    } else if (id === 'trash') {
      poly([-22, -14, 22, -14, 16, 32, -16, 32], C.steelD); rr(-28, -24, 56, 10, 4, C.steelD); rr(-8, -32, 16, 8, 3, C.steelD);
      line(-8, -4, -6, 24, C.ink, 3); line(8, -4, 6, 24, C.ink, 3);
    } else if (id === 'season') { // 이번 주 시즌 메뉴: 재료에 따라 속이 달라지고 위에 깃발이 꽂힌다
      const k = G.curSeason ? G.curSeason.special : 'chicken'; let yy = 32;
      rr(-34, yy - 12, 68, 14, 6, C.bunL); yy -= 12;
      if (k === 'chicken') { rr(-38, yy - 18, 76, 18, 8, '#e39a2e'); for (let i = -2; i <= 2; i++) ell(i * 15, yy - 18, 7, 4, '#f3b54a', null); yy -= 18; }
      else if (k === 'egg') { ell(0, yy - 7, 38, 9, C.white); ell(4, yy - 9, 11, 6, C.sun, C.ink, 3); yy -= 12; }
      else { rr(-36, yy - 12, 72, 12, 5, C.patty); yy -= 12; if (k === 'bulgogi') { rr(-34, yy - 6, 68, 7, 3, '#7a3b1e', C.ink, 3); yy -= 6; } else { for (let i = -1; i <= 1; i++) ell(i * 22, yy - 3, 10, 5, '#3f9d3a', C.ink, 3); yy -= 6; } }
      poly([-38, yy, 38, yy, 30, yy - 7, -30, yy - 7], C.cheese); yy -= 7;
      bunTop(yy, 36);
      line(0, yy - 30, 0, yy - 56, C.ink, 3); poly([0, yy - 56, 22, yy - 49, 0, yy - 42], C.cherry, C.ink, 3);
    } else if (id === 'special') { // 시즌 재료
      const k = G.curSeason ? G.curSeason.special : 'chicken';
      if (k === 'chicken') { ell(0, 4, 36, 20, '#e39a2e'); for (let i = -2; i <= 2; i++) ell(i * 14, -6 + Math.abs(i) * 3, 7, 5, '#f3b54a', null); }
      else if (k === 'bulgogi') bottle('#7a3b1e', '#4f2410');
      else if (k === 'egg') { ell(0, 4, 34, 24, C.white); ell(6, 0, 13, 12, C.sun, C.ink, 3); }
      else { ell(-12, 0, 17, 13, '#3f9d3a'); ell(14, 8, 15, 11, '#3f9d3a'); ell(-12, 0, 7, 5, '#a8dd6f', null); ell(14, 8, 6, 4, '#a8dd6f', null); }
    } else if (id === 'bag') { // 배달 가방
      rr(-34, -30, 68, 64, 10, C.mint); rr(-34, -30, 68, 18, 8, C.mintD);
      rr(-12, -40, 24, 14, 6, null, C.ink, 4);
      ell(0, 10, 15, 12, C.bunL, C.ink, 3); ell(-5, 8, 2, 2.5, C.ink, null); ell(5, 8, 2, 2.5, C.ink, null);
    }
  });
}
function drawStar_unused(x: number, y: number, r: Loose, fill = C.sun, rot = 0) {
  const p = [];
  for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; p.push(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  poly(p, fill, C.ink, Math.max(2, r * 0.12));
}
function drawBolt_unused(x: number, y: number, s: Loose, on: Loose) { // 체력 한 칸
  const im = pic('high_voltage'); if (im) { ctx.globalAlpha = on ? 1 : 0.28; drawPic(im, x, y, 30 * s); ctx.globalAlpha = 1; return; }
  at(x, y, s, () => poly([4, -16, -10, 2, -1, 2, -5, 16, 10, -3, 1, -3], on ? C.sun : '#d93a50', on ? '#a86a00' : '#b32a40', 2.5));
}
function drawCoin_unused(x: number, y: number, r: Loose) {
  const im = pic('coin'); if (im) { drawPic(im, x, y, r * 2.5); return; } ell(x, y, r, r, C.sun, C.ink, Math.max(2, r * 0.2)); ell(x, y, r * 0.55, r * 0.55, null, C.sunD, Math.max(1.5, r * 0.16)); }
function drawHeart_unused(x: number, y: number, s: Loose, c = C.pink) {
  const im = pic('sparkling_heart'); if (im) { drawPic(im, x, y, 34 * s); return; }
  at(x, y, s, () => {
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.bezierCurveTo(-22, -4, -12, -20, 0, -8); ctx.bezierCurveTo(12, -20, 22, -4, 0, 12); ctx.closePath();
    ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.stroke();
  });
}

// ---- 손님 ----------------------------------------------------------------------------------
export const CUSTOMER_NAMES = ['학생', '회사원', '할머니', '클러버', '관광객'];
function mouth(mood: Loose, y: number, c = C.ink) {
  ctx.beginPath();
  if (mood === 'happy') ctx.arc(0, y - 4, 9, 0.15, Math.PI - 0.15);
  else if (mood === 'angry') ctx.arc(0, y + 8, 9, Math.PI + 0.3, -0.3);
  else { ctx.moveTo(-7, y); ctx.lineTo(7, y); }
  ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
}
function face(mood: Loose, eyeY: Loose, mouthY: Loose) {
  if (mood === 'angry') { line(-16, eyeY - 12, -5, eyeY - 7, C.ink, 4); line(16, eyeY - 12, 5, eyeY - 7, C.ink, 4); }
  ell(-10, eyeY, 3.5, 4.5, C.ink, null); ell(10, eyeY, 3.5, 4.5, C.ink, null);
  if (mood === 'happy') { ell(-19, eyeY + 9, 6, 3.5, C.pink, null); ell(19, eyeY + 9, 6, 3.5, C.pink, null); }
  mouth(mood, mouthY);
}
function drawCustomer_unused(kind: Loose, x: number, y: number, mood: Loose, s = 1) { // 발밑이 (x, y), 카운터가 아래를 가린다
  const im = pic(PEOPLE[kind % PEOPLE.length]);
  if (!im) kind = kind % 5; // 선 그림 손님은 다섯 가지
  if (im) {
    drawPic(im, x, y - 104 * s, 150 * s);
    const fm = mood === 'angry' ? pic('angry_face') : mood === 'happy' ? pic('grinning_face_with_smiling_eyes') : null;
    if (fm) drawPic(fm, x + 54 * s, y - 160 * s, 42 * s);
    return;
  }
  at(x, y, s, () => {
    if (kind === 0) { // 학생: 모자와 가방끈
      rr(-52, -96, 104, 110, 30, C.skyD);
      line(-30, -92, -22, 0, C.ink, 7); line(30, -92, 22, 0, C.ink, 7);
      ell(0, -128, 38, 38, C.skin);
      ctx.beginPath(); ctx.arc(0, -134, 39, Math.PI, 0); ctx.closePath(); ctx.fillStyle = C.cherry; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.stroke();
      rr(-4, -140, 62, 12, 6, C.cherry);
      face(mood, -122, -104);
    } else if (kind === 1) { // 회사원: 각진 어깨와 넥타이
      poly([-62, 14, -58, -84, -22, -98, 22, -98, 58, -84, 62, 14], '#6e78a6');
      poly([-16, -98, 0, -74, 16, -98], C.white); poly([-6, -86, 6, -86, 9, -40, 0, -28, -9, -40], C.sun);
      rr(-33, -168, 66, 76, 22, C.skin);
      poly([-35, -146, -30, -176, 34, -176, 36, -150, 10, -160, -20, -158], C.ink);
      face(mood, -130, -108);
    } else if (kind === 2) { // 할머니: 올림머리와 안경
      ell(0, -40, 64, 58, C.grape);
      ell(0, -112, 40, 36, C.skin);
      ell(0, -150, 22, 18, '#eef1f4');
      ctx.beginPath(); ctx.arc(0, -118, 41, Math.PI * 1.08, Math.PI * 1.92); ctx.strokeStyle = '#eef1f4'; ctx.lineWidth = 14; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -118, 47, Math.PI * 1.08, Math.PI * 1.92); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.stroke();
      ell(-12, -110, 11, 9, null, C.ink, 3); ell(12, -110, 11, 9, null, C.ink, 3);
      face(mood, -110, -90);
    } else if (kind === 3) { // 클러버: 뾰족한 머리와 선글라스
      poly([-56, 14, -50, -100, 50, -100, 56, 14], '#2c3a4a'); poly([-14, -100, 0, -60, 14, -100], C.mint);
      rr(-30, -176, 60, 80, 24, '#e2a273');
      poly([-30, -160, -24, -206, -10, -180, 0, -214, 10, -180, 24, -206, 30, -160], C.pink);
      rr(-28, -146, 56, 16, 6, C.ink);
      mouth(mood, -112);
    } else { // 관광객: 챙 넓은 모자와 카메라
      rr(-50, -92, 100, 106, 26, C.mint);
      for (let i = -1; i <= 1; i++) ell(i * 26, -50 + Math.abs(i) * 14, 9, 9, C.sun, null);
      ell(0, -124, 36, 36, '#f3d2b3');
      ell(0, -150, 60, 12, C.sun); ctx.beginPath(); ctx.arc(0, -150, 32, Math.PI, 0); ctx.closePath(); ctx.fillStyle = C.sun; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.stroke();
      rr(-22, -66, 44, 30, 6, C.ink2); ell(0, -51, 9, 9, C.sky, C.ink, 3);
      line(-22, -60, -30, -92, C.ink, 3); line(22, -60, 30, -92, C.ink, 3);
      face(mood, -120, -102);
    }
    if (mood === 'angry') { line(44, -190, 52, -206, C.cherry, 5); line(56, -180, 70, -190, C.cherry, 5); }
  });
}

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
function drawCrewBust_unused(id: string, cx: number, cy: number, s: Loose, f = 'neutral') {
  const L = CREW_LOOK[id] || CREW_LOOK.seongdo, sk = L.skin || C.skin, sw = L.sw, hw = L.hw, skD = '#d9925f';
  at(cx, cy, s, () => {
    const sh = [-sw, 150, -sw + 14, 62, -44, 34, 44, 34, sw - 14, 62, sw, 150];
    if (L.top === 'uniform') {
      poly(sh, C.sun); poly([-44, 34, 0, 78, 44, 34, 30, 28, 0, 54, -30, 28], C.cherry);
      rr(46, 84, 54, 26, 6, C.white, C.ink, 3); ell(58, 97, 5, 5, C.bun, null);
    } else if (L.top === 'jacket') { // 검은 나시 위에 가죽 재킷
      poly(sh, sk); poly([-46, 150, -40, 50, 0, 80, 40, 50, 46, 150], '#24282e');
      poly([-sw, 150, -sw + 14, 62, -44, 34, -34, 150], '#3a4048'); poly([sw, 150, sw - 14, 62, 44, 34, 34, 150], '#3a4048');
      line(-40, 60, -36, 150, C.steelD, 3); line(40, 60, 36, 150, C.steelD, 3);
    } else { // 흰 나시
      poly(sh, sk); poly([-56, 150, -42, 50, -24, 42, 0, 72, 24, 42, 42, 50, 56, 150], C.white);
      line(-sw + 30, 96, -sw + 52, 118, skD, 3); // 흉터
    }
    rr(-26, -8, 52, 50, 10, skD); // 목
    rr(-hw, -134, hw * 2, 140, 46, sk);
    ell(-hw - 2, -62, 10, 18, sk); ell(hw + 2, -62, 10, 18, sk);
    if (L.beard) { // 까칠한 수염
      ctx.save(); ctx.beginPath(); ctx.roundRect(-hw, -134, hw * 2, 140, 46); ctx.clip();
      ctx.fillStyle = 'rgba(111,70,40,0.45)'; ctx.beginPath(); ctx.ellipse(0, 4, hw + 4, 46, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    poly(L.hairPts, L.hair);
    if (L.streak) { line(-30, -150, -8, -134, '#cfd4da', 4); line(8, -160, 30, -140, '#cfd4da', 4); }
    // 눈썹
    const by = f === 'surprised' ? -98 : -88, tilt = L.sharp || L.flat ? 2 : -3;
    line(-44, by - (L.sharp ? 4 : 0), -15, by + tilt, C.ink, L.brow); line(44, by - (L.sharp ? 4 : 0), 15, by + tilt, C.ink, L.brow);
    // 눈
    if (f === 'smile' && L.smiley) {
      ctx.beginPath(); ctx.arc(-29, -64, 11, Math.PI + 0.2, -0.2); ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.arc(29, -64, 11, Math.PI + 0.2, -0.2); ctx.stroke();
    } else {
      const ry = f === 'surprised' ? 11 : L.flat || L.sharp ? 6.5 : 9;
      ell(-29, -66, 11, ry, C.white, C.ink, 3); ell(29, -66, 11, ry, C.white, C.ink, 3);
      const dx = f === 'shy' ? 5 : 0;
      ell(-29 + dx, -66, 5, Math.min(ry - 1, 6), L.eye, null); ell(29 + dx, -66, 5, Math.min(ry - 1, 6), L.eye, null);
    }
    if (L.aged) { line(-46, -52, -40, -48, skD, 2); line(46, -52, 40, -48, skD, 2); }
    if (f === 'shy') { for (let i = 0; i < 3; i++) { line(-50 + i * 8, -40, -54 + i * 8, -30, C.cherry, 3); line(34 + i * 8, -40, 30 + i * 8, -30, C.cherry, 3); } }
    line(0, -56, -5, -36, skD, 4); // 코
    ctx.beginPath(); // 입
    if (f === 'smile') { if (L.sharp) { ctx.moveTo(-14, -18); ctx.quadraticCurveTo(4, -8, 18, -24); } else ctx.arc(0, -24, L.flat ? 9 : 18, 0.15, Math.PI - 0.15); }
    else if (f === 'surprised') ctx.ellipse(0, -14, 8, 9, 0, 0, Math.PI * 2);
    else if (f === 'shy') { ctx.moveTo(-10, -16); ctx.quadraticCurveTo(0, -9, 10, -16); }
    else if (L.flat) { ctx.moveTo(-12, -14); ctx.lineTo(12, -14); }
    else if (L.sharp) { ctx.moveTo(-12, -14); ctx.quadraticCurveTo(2, -10, 14, -18); }
    else ctx.arc(0, -20, 12, 0.3, Math.PI - 0.3);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
  });
}

// ---- 배경 ----------------------------------------------------------------------------------
const SKY: Record<string, Loose> = {
  morning: { top: '#bfeaff', bot: '#fff3c9', wall: '#fff8e6', wall2: '#fff1d0', city: '#9fd0e8', glow: 'rgba(255,255,255,0)' },
  day: { top: '#6fd0ff', bot: '#c9f1ff', wall: '#f4fffb', wall2: '#e3f9f2', city: '#7fbfe6', glow: 'rgba(255,255,255,0)' },
  sunset: { top: '#ff8f6b', bot: '#ffd08a', wall: '#fff3e8', wall2: '#ffe6d6', city: '#c65f6e', glow: 'rgba(255,120,80,0.10)' },
  night: { top: '#14294a', bot: '#1f3a63', wall: '#eef4fa', wall2: '#e1ebf5', city: '#0b1730', glow: 'rgba(30,70,150,0.10)' },
};
// checker(x0, y0, x1, y1, size, c1, c2): 화면 바탕. 단색(c1) 위에 아주 옅은 큰 사선 띠(c2, 정지). 무늬는 없다. size 는 예전 호출용
function checker(x0: number, y0: number, x1: number, y1: number, size: number, c1: Loose, c2: Loose) {
  fillRect(x0, y0, x1 - x0, y1 - y0, c1);
  if (c2 && c2 !== c1) uiBands(x0, y0, x1, y1, c2);
}
function stripes(x0: number, y0: number, x1: number, y1: number, w: number, c1: Loose, c2: Loose) { // 세로 줄무늬 벽지
  fillRect(x0, y0, x1 - x0, y1 - y0, c1); ctx.fillStyle = c2;
  for (let x = x0; x < x1; x += w * 2) ctx.fillRect(x, y0, w, y1 - y0);
}
function drawStore_unused(skyKey: Loose, y0: number, y1: number, t: Loose, peak: Loose) { // 매장 벽, 창밖, 간판 아래
  const S = SKY[skyKey] || SKY.day;
  stripes(0, y0, W, y1, 30, S.wall, S.wall2);
  // 창
  const wy = y0 + 8, wh = 124;
  ctx.fillStyle = vgrad(wy, wy + wh, S.top, S.bot); ctx.beginPath(); ctx.roundRect(14, wy, W - 28, wh, 14); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.roundRect(14, wy, W - 28, wh, 14); ctx.clip();
  ctx.fillStyle = S.city; // 이태원 골목 지붕선
  const b = [0, 60, 70, 60, 70, 38, 130, 38, 130, 70, 190, 70, 190, 26, 240, 26, 240, 56, 320, 56, 320, 44, 380, 44, 380, 74, 450, 74, 450, 30, 520, 30, 520, 62, 600, 62, 600, 42, 660, 42, 660, 66, 720, 66];
  ctx.beginPath(); ctx.moveTo(0, wy + wh); for (let i = 0; i < b.length; i += 2) ctx.lineTo(b[i], wy + b[i + 1] + 20); ctx.lineTo(W, wy + wh); ctx.closePath(); ctx.fill();
  if (skyKey === 'night') { ctx.fillStyle = C.sun; for (let i = 0; i < 22; i++) ctx.fillRect(30 + (i * 67) % 660, wy + 70 + (i * 29) % 44, 6, 8); for (let i = 0; i < 12; i++) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(24 + (i * 113) % 670, wy + 8 + (i * 17) % 30, 3, 3); } }
  else if (skyKey === 'sunset') ell(560, wy + 70, 34, 34, '#fff1b0', null);
  else { ell(120 + ((t * 6) % 760) - 60, wy + 30, 46, 14, 'rgba(255,255,255,0.85)', null); ell(470 + ((t * 4) % 760) - 240, wy + 52, 60, 16, 'rgba(255,255,255,0.7)', null); }
  ctx.restore();
  ctx.beginPath(); ctx.roundRect(14, wy, W - 28, wh, 14); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.stroke();
  line(W / 2, wy, W / 2, wy + wh, C.ink, 4);
  if (S.glow) fillRect(0, y0, W, y1 - y0, S.glow);
  if (peak) fillRect(0, y0, W, y1 - y0, `rgba(255,79,100,${0.06 + 0.05 * Math.sin(t * 6)})`);
}
export function drawLoc(loc: Loose, t: Loose) { // 이벤트 배경
  if (ART && ART.bg && !ART.bg[loc] && ART.bgAlias && ART.bgAlias[loc]) loc = ART.bgAlias[loc]; // 그림이 없는 장소는 비슷한 배경으로
  const bp = ART && ART.bg && ART.bg[loc], bi = bp ? getImg(bp) : null;
  if (bi) {
    const k = Math.max(W / bi.naturalWidth, H / bi.naturalHeight);
    ctx.drawImage(bi, (W - bi.naturalWidth * k) / 2, (H - bi.naturalHeight * k) / 2, bi.naturalWidth * k, bi.naturalHeight * k);
    if (loc === 'eaves') for (let i = 0; i < 44; i++) { const x = (i * 61 + t * 40) % W, y = (i * 97 + t * 900) % H; line(x, y, x - 6, y + 26, 'rgba(190,214,240,0.55)', 3); }
    return;
  }
  const L = ({
    crewroom: ['#dff3ff', '#cdeafb'], alley: ['#2b3a4d', '#243242'], hall: ['#2a3b52', '#233347'], grill: ['#e9eef3', '#dbe3ea'],
    freezer: ['#d9f4ff', '#c4ebfb'], eaves: ['#33455c', '#2b3b50'], counter: ['#fff3da', '#ffe9be'], street: ['#1f2e45', '#1a273b'],
  } as Record<string, string[]>)[loc] || ['#eee', '#ddd'];
  checker(0, 0, W, H, 60, L[0], L[1]);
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
// sunburst(cx, cy, t, c1, c2): 화면 가득한 단색 바탕(c1) + 천천히 흐르는 옅은 사선 띠(c2). 햇살 무늬는 없앴다. cx, cy 는 예전 호출용
function sunburst(cx: number, cy: number, t: Loose, c1: Loose, c2: Loose) {
  clear(c1);
  if (c2 && c2 !== c1) uiBands(0, 0, W, H, c2, t);
}
