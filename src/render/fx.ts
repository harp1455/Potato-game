// 화면 효과: 입자, 날아가는 것, 뜨는 글자, 흔들림, 번쩍, 띠 알림, 장면 전환
import { tune } from '../config';
import type { Loose } from '../core/types';
import { H, W } from '../core/env';
import { ctx, view } from '../core/screen';
import { C, UI, clamp, darkA, easeBack, easeInOut, easeOut, lerp, luma, rgbA, setFont, shade, text, uiIcon } from './art';
import { drawCoin, drawHeart, drawItem, drawStar } from './figures';
import { press } from '../input/input';
import { calmFx } from '../settings/index';
import { G } from '../core/globals';
import { FS, MOTION, R } from './tokens';

// ---- 화면 효과: 입자, 날아가는 것, 뜨는 글자, 흔들림, 번쩍, 띠 알림, 장면 전환 -----------------------
// 전부 보이기만 하는 것이다: 규칙과 판정에는 닿지 않는다 (난수도 게임과 따로 쓴다).
const fx: Loose[] = [], flyers: Loose[] = []; export let vseed = 7, fxClock = 0;
function vr() { vseed = (vseed * 1664525 + 1013904223) >>> 0; return vseed / 4294967296; } // 보이는 것에만 쓰는 난수
// burst(kind, x, y, n, o): (x, y) 에서 n 개를 터뜨린다.
//   kind = 'coin' | 'heart' | 'star'(위로 튀었다 떨어진다) | 'spark'(사방으로 뻗는 짧은 선) | 'ring'(퍼지는 고리, n 겹) | 'confetti'(돌며 떨어지는 색종이) | 'puff'(연기)
//   o.sp 퍼지는 폭 · o.up 튀는 힘 · o.g 중력 · o.s 크기 · o.c 색 · o.r 고리와 연기의 반지름 · o.life 수명(초)
export function burst(k: Loose, x: number, y: number, n: Loose, o: Loose = {}) {
  const pal = [UI.brand, UI.cherry, UI.mint, UI.sky, UI.pink, UI.white];
  for (let i = 0; i < n; i++) {
    const p: Loose = { k, x, y, t: 0, s: o.s || 1, c: o.c, rot: vr() * 6.283, spin: (vr() - 0.5) * 16, drag: 0 };
    if (k === 'ring') { p.vx = p.vy = p.g = 0; p.life = o.life || 0.42; p.r = o.r || 90; p.t = -i * 0.09; }
    else if (k === 'spark') { const a = (i + vr() * 0.7) / n * 6.283, v = (o.sp || 420) * (0.55 + vr() * 0.5); p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; p.g = 0; p.drag = 5; p.life = o.life || 0.3 + vr() * 0.12; }
    else if (k === 'confetti') { p.vx = (vr() - 0.5) * (o.sp || 640); p.vy = -(240 + vr() * (o.up || 560)); p.g = o.g === undefined ? 1100 : o.g; p.drag = 1.8; p.life = o.life || 1.3 + vr() * 0.6; p.c = o.c || pal[i % pal.length]; p.w = 9 + vr() * 8; }
    else if (k === 'puff') { const a = vr() * 6.283, v = (o.sp || 90) * (0.4 + vr()); p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v - 30; p.g = -40; p.drag = 2.5; p.life = o.life || 0.5 + vr() * 0.25; p.r = (o.r || 26) * (0.6 + vr() * 0.6); }
    else { p.vx = (vr() - 0.5) * (o.sp || 320); p.vy = -(120 + vr() * (o.up || 320)); p.g = o.g === undefined ? 900 : o.g; p.life = o.life || 0.6 + vr() * 0.4; }
    fx.push(p);
  }
}
// floatText(txt, x, y, c): 그 자리에서 톡 튀어나와 떠오르는 짧은 알림. 어느 바탕에서도 읽히게 남색 알약 위에 c 색 글자(26)
export function floatText(txt: Loose, x: number, y: number, c: Loose) { fx.push({ k: 'txt', x, y, vx: 0, vy: -46, t: 0, life: 1.1, g: 0, drag: 1.2, txt, c }); }
// flyTo(kind, x0, y0, x1, y1, o): 포물선으로 날아가 도착하면 o.done() 을 부른다. kind = 'coin' | 'heart' | 'star' | 음식 id(drawItem)
//   o.dur(0.5초) · o.delay(출발을 늦춘다) · o.arc(솟는 높이, 기본 거리의 30%) · o.s 크기 · o.draw(x, y, s) 직접 그리기 · o.done 도착했을 때 한 번
export function flyTo(kind: Loose, x0: number, y0: number, x1: number, y1: number, o: Loose = {}) {
  flyers.push({ k: kind, x0, y0, x1, y1, t: -(o.delay || 0), dur: o.dur || 0.5, arc: o.arc === undefined ? Math.hypot(x1 - x0, y1 - y0) * 0.3 : o.arc, s: o.s || 1, draw: o.draw, done: o.done });
}
// shake(amount, dur): 화면 전체가 amount px 만큼 흔들렸다가 dur 초 동안 잦아든다
const quake = { a: 0, t: 0, dur: 0 };
export function shake(amount = 6, dur = 0.25) { if (calmFx()) return; quake.a = amount; quake.t = 0; quake.dur = dur; }
export function shakeOffset() { // 지금 흔들리는 만큼 [dx, dy]. 흔들리지 않으면 null
  if (quake.t >= quake.dur) return null;
  const k = quake.a * (1 - quake.t / quake.dur);
  return [Math.sin(quake.t * 97) * k, Math.cos(quake.t * 71) * k * 0.7];
}
// flash(color, dur): 화면 전체가 그 색으로 번쩍였다가 dur 초 동안 사라진다
const blink: Loose = { c: null, t: 0, dur: 0 };
export function flash(color = UI.white, dur = 0.15) { if (calmFx()) return; blink.c = color; blink.t = 0; blink.dur = dur; }
// banner(text, sub, color, dur, y): 화면 가운데를 지나가는 띠 알림. 어느 장면에서나 맨 위에 그려진다. sub 는 작은 둘째 줄(없어도 된다). dur 기본 1.4초. y = 띠의 위 끝(기본 566: 화면 가운데. 얼굴을 가리면 안 될 때만 옮긴다)
// h = 띠의 높이(기본 148). 낮은 띠(예: 88)는 글자도 그만큼 작아진다: 영업 화면에서 손님 얼굴을 가리지 않게 카운터 줄에만 띄울 때 쓴다
// icon = 글자 왼쪽의 표식(uiIcon 이름, 없어도 된다)
const ribbon: Loose = { text: null, sub: '', c: null, t: 0, dur: 0, y: 566, h: 148, icon: null };
export function banner(txt: Loose, sub = '', color = UI.cherry, dur = 1.4, y = 566, h = 148, icon: string | null = null) { ribbon.text = txt; ribbon.sub = sub || ''; ribbon.c = color; ribbon.t = 0; ribbon.dur = dur; ribbon.y = y; ribbon.h = h; ribbon.icon = icon; }
// 장면 전환은 한 가지다: 남색 가림막이 화면 전체(무대 밖 띠까지)를 덮었다가 걷힌다 (tune.fadeTime). 대화 중 장소가 바뀔 때도 같다(조금 짧게).
// 팝업처럼 뜨는 화면(일시정지, 설정)은 가림막 없이 그 화면의 창이 제자리에서 뜬다. 창의 움직임은 widgets.ts 의 popIn 이 맡는다.
const POP_SCENES: Record<string, boolean> = { pause: true, settings: true };
const wipe: Loose = { k: null, t: 0, dur: 0 }; let wipeFrom: Loose = null;
/** sceneWipe(kind): 장면 전환을 시작한다. 'navy' 는 대화 중 장소가 바뀔 때의 조금 짧은 암전, 그 밖에는 방금 바뀐 장면을 보고 암전이나 팝업(가림막 없음)을 고른다. */
export function sceneWipe(kind = 'brand') {
  const from = wipeFrom, to = G.scene; wipeFrom = to;
  const pop = kind !== 'navy' && (POP_SCENES[to] || POP_SCENES[from]);
  wipe.k = pop ? null : 'dark'; wipe.t = 0;
  wipe.dur = kind === 'navy' ? MOTION.dark * 0.8 : MOTION.dark;
}
function clearFx() { fx.length = 0; flyers.length = 0; ribbon.text = null; blink.c = null; quake.dur = 0; } // 떠 있는 효과를 전부 지운다
export function updateFx(dt: number) {
  if (G.scene !== 'pause') fxClock += dt; // 일시정지 중에는 뒤 화면의 연출 시간도 멈춘다 (치비의 숨쉬기, 닫히는 팝업, 안내 테두리)
  for (let i = fx.length - 1; i >= 0; i--) {
    const p = fx[i]; p.t += dt;
    if (p.t < 0) continue;
    if (p.drag) { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; }
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
    if (p.t >= p.life) fx.splice(i, 1);
  }
  for (let i = flyers.length - 1; i >= 0; i--) {
    const f = flyers[i]; f.t += dt;
    if (f.t >= f.dur) { flyers.splice(i, 1); if (f.done) f.done(); }
  }
  if (quake.t < quake.dur) quake.t += dt;
  if (blink.c) { blink.t += dt; if (blink.t >= blink.dur) blink.c = null; }
  if (ribbon.text) { ribbon.t += dt; if (ribbon.t >= ribbon.dur) ribbon.text = null; }
  if (wipe.k) { wipe.t += dt; if (wipe.t >= wipe.dur) wipe.k = null; }
  for (const id in press) if (press[id] > 0) press[id] -= dt;
}
function drawFlyer(k: Loose, x: number, y: number, s: Loose, draw: Loose) {
  if (draw) draw(x, y, s);
  else if (k === 'coin') drawCoin(x, y, 12 * s);
  else if (k === 'heart') drawHeart(x, y, s);
  else if (k === 'star') drawStar(x, y, 13 * s, C.sun, 0);
  else drawItem(k, x, y, 0.5 * s);
}
export function drawFx() { // 장면 위에 그리는 입자들 (화면과 같이 흔들린다)
  for (const p of fx) {
    if (p.t < 0) continue;
    const u = p.t / p.life;
    ctx.globalAlpha = clamp((1 - u) * 2.5, 0, 1);
    if (p.k === 'coin') drawCoin(p.x, p.y, 10 * p.s);
    else if (p.k === 'heart') drawHeart(p.x, p.y, 0.9 * p.s);
    else if (p.k === 'star') drawStar(p.x, p.y, 11 * p.s, C.sun, p.t * 6);
    else if (p.k === 'ring') {
      const e = easeOut(u); ctx.globalAlpha = 1 - u;
      ctx.beginPath(); ctx.arc(p.x, p.y, 8 + (p.r * p.s - 8) * e, 0, Math.PI * 2); ctx.strokeStyle = p.c || UI.brand; ctx.lineWidth = Math.max(1.5, 9 * (1 - e)); ctx.stroke();
    } else if (p.k === 'spark') {
      const v = Math.hypot(p.vx, p.vy) || 1, len = Math.min(26, v * 0.05) * p.s;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx / v * len, p.y - p.vy / v * len);
      ctx.strokeStyle = p.c || UI.white; ctx.lineWidth = 4 * p.s; ctx.lineCap = 'round'; ctx.stroke();
    } else if (p.k === 'confetti') {
      ctx.globalAlpha = clamp((1 - u) * 4, 0, 1);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.t * 9 + p.rot)); // 뒤집히며 팔랑인다
      ctx.fillStyle = p.c; ctx.fillRect(-p.w * p.s / 2, -p.w * p.s * 0.3, p.w * p.s, p.w * p.s * 0.6); ctx.restore();
    } else if (p.k === 'puff') {
      ctx.globalAlpha = 0.5 * (1 - u);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * p.s * (0.5 + 0.8 * easeOut(u)), 0, Math.PI * 2); ctx.fillStyle = p.c || UI.white; ctx.fill();
    } else if (p.k === 'txt') {
      const k = easeBack(p.t / MOTION.base); setFont(FS.lg, true);
      const w = ctx.measureText(p.txt).width + 36;
      ctx.globalAlpha = clamp((1 - u) * 3, 0, 1);
      ctx.save(); ctx.translate(clamp(p.x, w / 2 + 12, W - w / 2 - 12), p.y); ctx.scale(k, k); // 화면 끝의 자리에서도 글자가 잘리지 않게
      ctx.fillStyle = rgbA(UI.navy, darkA(tune.pillAlpha)); ctx.beginPath(); ctx.roundRect(-w / 2, -22, w, 44, R.pill); ctx.fill();
      text(p.txt, 0, 1, FS.lg, !p.c || p.c === C.ink ? UI.white : p.c, 'center', true); ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
  for (const f of flyers) {
    if (f.t < 0) continue;
    const u = f.t / f.dur, e = u * u, x = lerp(f.x0, f.x1, e), y = lerp(f.y0, f.y1, e) - f.arc * 4 * u * (1 - u) * (1 - u * 0.5);
    ctx.globalAlpha = clamp(u * 8, 0, 1);
    drawFlyer(f.k, x, y, f.s * (0.7 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.15))), f.draw);
  }
  ctx.globalAlpha = 1;
}
/** 번쩍 · 띠 알림 · 장면 전환 가림막 가운데 하나라도 떠 있는가 (무대 밖 띠를 다시 채울지 main.ts 가 본다). */
export function overlayActive() { return !!(blink.c || ribbon.text || wipe.k); }
// 화면 전체(무대 밖 띠까지)를 한 색으로 덮는다. 무대에 꼭 맞는 화면에서는 clear() 와 같다
function cover(c: Loose) { ctx.fillStyle = c; ctx.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0); }
export function drawOverlay() { // 장면과 입자 위: 번쩍, 띠 알림, 장면 전환 (흔들리지 않는다)
  if (blink.c) { ctx.globalAlpha = 0.5 * Math.pow(1 - blink.t / blink.dur, 1.5); cover(blink.c); ctx.globalAlpha = 1; }
  if (ribbon.text) {
    const t = ribbon.t, out = ribbon.dur - t, h = ribbon.h, hk = h / 148, y = ribbon.y, light = luma(ribbon.c) > 0.6 /* 노랑과 분홍 위에는 남색 글자 */, fg = light ? UI.ink : UI.white;
    const open = easeOut(t / MOTION.base) * easeOut(out / MOTION.fast), hh = h * open; // 띠가 세로로 열렸다 닫힌다
    const slide = (1 - easeOut((t - 0.05) / MOTION.pop)) * -90 + (1 - easeOut(out / MOTION.base)) * 120; // 글자는 왼쪽에서 들어와 오른쪽으로 나간다
    const bx = view.x0, bw = view.x1 - view.x0; // 띠는 화면 끝까지
    ctx.fillStyle = shade(ribbon.c, -0.22); ctx.fillRect(bx, y + h / 2 - hh / 2 - 6 * open, bw, hh + 12 * open);
    ctx.fillStyle = ribbon.c; ctx.fillRect(bx, y + h / 2 - hh / 2, bw, hh);
    ctx.save(); ctx.beginPath(); ctx.rect(0, y + h / 2 - hh / 2, W, hh); ctx.clip();
    ctx.globalAlpha = clamp((t - 0.05) / MOTION.base, 0, 1) * clamp(out / MOTION.fast, 0, 1);
    let size = Math.round(60 * Math.max(0.7, hk)); setFont(size, true); const tw = ctx.measureText(ribbon.text).width, room = W - 72 - (ribbon.icon ? size * 1.1 : 0); if (tw > room) size = Math.max(30, Math.floor(size * room / tw));
    const ry = y + (ribbon.sub ? 56 : 76) * hk, is = ribbon.icon ? size * 0.8 : 0, ig = is ? size * 0.3 : 0;
    text(ribbon.text, 360 + slide + (is + ig) / 2, ry, size, fg, 'center', true);
    if (is) uiIcon(ribbon.icon, 360 + slide - ctx.measureText(ribbon.text).width / 2 - ig / 2, ry, is, fg);
    if (ribbon.sub) text(ribbon.sub, 360 + slide * 1.5, y + 112 * hk, FS.md, light ? UI.ink : UI.white, 'center');
    ctx.restore(); ctx.globalAlpha = 1;
  }
  if (wipe.k === 'dark') { ctx.globalAlpha = 1 - easeInOut(wipe.t / wipe.dur); cover(UI.navy); ctx.globalAlpha = 1; }
}
