// 매점 물건의 표식: 간식, 선물, 내 물건, 큰 목표. 관계 하트(widgets.ts relMark)와 같은 화법으로 직접 그린 단순한 벡터다
// (둥근 남색 선 하나 + 토큰 색 한두 가지. 그림 파일도, 글꼴의 그림 글자도 쓰지 않는다).
import { ctx } from '../core/screen';
import { UI } from './art';
import { LW, R } from './tokens';

type Pts = number[];
const LINE = 1.35; // 선 굵기 (24칸 그리드 기준)
function ink(fill: string | null) { if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.stroke(); }
function box(x: number, y: number, w: number, h: number, r: number, fill: string | null) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ink(fill); }
function dot(x: number, y: number, r: number, fill: string | null) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ink(fill); }
function spot(x: number, y: number, r: number, c: string = UI.ink) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill(); } // 테 없는 점
function pts(p: Pts) { ctx.beginPath(); ctx.moveTo(p[0]!, p[1]!); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i]!, p[i + 1]!); }
function shape(p: Pts, fill: string | null) { pts(p); ctx.closePath(); ink(fill); }
function lines(...ls: Pts[]) { for (const l of ls) { pts(l); ctx.stroke(); } }
function book(c: string) { box(-8, -10, 16, 20, 2.4, c); lines([-4.4, -10, -4.4, 10]); }

/** 물건 id → 그리는 법. 좌표는 가운데가 (0, 0) 인 24칸 그리드. */
const GOODS: Record<string, () => void> = {
  // 간식
  gimbap: () => { ctx.beginPath(); ctx.moveTo(-2.6, -9); ctx.quadraticCurveTo(0, -12, 2.6, -9); ctx.lineTo(10.4, 5); ctx.quadraticCurveTo(11.4, 9, 7.6, 9); ctx.lineTo(-7.6, 9); ctx.quadraticCurveTo(-11.4, 9, -10.4, 5); ctx.closePath(); ink(UI.white); box(-4.2, 0, 8.4, 9, 1, UI.navy); },
  lunchbox: () => { box(-11, -7.5, 22, 15, 3, UI.white); lines([1.5, -7.5, 1.5, 7.5], [1.5, 0, 11, 0]); spot(-4.8, 0, 2, UI.cherry); spot(6.4, -3.8, 2, UI.brand); spot(6.4, 3.8, 2, UI.mint); },
  share: () => { lines([-4, -7, -4, -9.5, 4, -9.5, 4, -7]); shape([-8.5, -7, 8.5, -7, 7, 10, -7, 10], UI.brandL); dot(0, 2, 4, UI.brand); spot(-1.3, 1, 0.8); spot(1.4, 2.8, 0.8); },
  treat: () => { for (const [x, y] of [[-4.4, -4.5], [4.4, -4.5], [0, -7]] as const) dot(x, y, 3.8, UI.brand); shape([-9, -2.5, 9, -2.5, 6.6, 10, -6.6, 10], UI.white); lines([-3, -2.5, -2.2, 10], [3, -2.5, 2.2, 10]); },
  // 선물
  dessert: () => { shape([-6, -5, 6, -5, 9, 7, -9, 7], UI.brandL); shape([-6, -5, 6, -5, 7, -1, 3, 0.8, 0, -1, -3, 0.8, -7, -1], UI.brandD); lines([-11, 9.5, 11, 9.5]); },
  cake: () => { shape([-10, 0, 10, 0, 10, 9, -10, 9], UI.white); lines([-10, 4.5, 10, 4.5]); shape([-10, 0, 5, -6, 10, 0], UI.cherryL); dot(4.2, -8, 2.3, UI.cherry); },
  keyring: () => { dot(-4.5, -5.5, 5, null); lines([-1, -2, 1.6, 0.6]); dot(4.6, 4.6, 5.6, UI.skyL); dot(4.6, 4.6, 1.7, UI.white); },
  handcream: () => { shape([-6.4, -10.5, 6.4, -10.5, 4.4, 5, -4.4, 5], UI.mintL); lines([-6, -7.6, 6, -7.6]); box(-3.8, 5, 7.6, 5.4, 1.2, UI.white); lines([-2, -1.6, 2, -1.6]); },
  novel: () => { book(UI.cherryL); dot(1.8, -2, 3, UI.white); lines([4, 0.4, 6, 2.8]); },
  cookie: () => { dot(0, 0, 9.6, UI.brandL); for (const [x, y] of [[-3.6, -3.4], [3.2, -4.6], [0.4, 0.6], [-4.4, 3.8], [4.6, 3.2]] as const) spot(x, y, 1.4); },
  towel: () => { box(-10.5, -9, 21, 6, 2.8, UI.skyL); box(-10.5, -3, 21, 6, 2.8, UI.white); box(-10.5, 3, 21, 6, 2.8, UI.skyL); },
  yuja: () => { box(-7.6, -5, 15.2, 15, 3.4, UI.brandL); box(-6.4, -9.6, 12.8, 4.6, 1.4, UI.white); dot(0, 2.6, 4, UI.brand); lines([0, -1.4, 0, 6.6], [-4, 2.6, 4, 2.6]); },
  grip: () => { box(-7.4, -9, 14.8, 18, 3.4, UI.skyL); box(-10, -3, 20, 6, 2, UI.white); lines([4.4, -3, 4.4, 3]); },
  beans: () => { shape([-7.4, -6, 7.4, -6, 8.4, 10, -8.4, 10], UI.white); box(-7.4, -10, 14.8, 4, 1, UI.brandD); ctx.beginPath(); ctx.ellipse(0, 2.4, 3.4, 4.6, 0.5, 0, Math.PI * 2); ink(UI.brandD); lines([1.4, -1, -1.4, 5.8]); },
  gloves: () => { for (let i = 0; i < 4; i++) box(-6.6 + i * 3.3, i === 0 || i === 3 ? -7.6 : -9.6, 3.3, 10, 1.6, UI.skyL); shape([6.6, 0, 9.4, -2.6, 10.6, -0.6, 7, 4.6], UI.skyL); box(-6.6, -1, 13.2, 8, 1.6, UI.skyL); box(-6.6, 6, 13.2, 4, 1.2, UI.white); },
  whisky: () => { box(-2, -7.4, 4, 5, 0.6, UI.white); box(-2.8, -11, 5.6, 3.8, 1, UI.navy); box(-6, -3, 12, 13.4, 2.4, UI.brand); box(-6, 0.8, 12, 5.4, 0, UI.white); },
  pen: () => { ctx.save(); ctx.rotate(Math.PI / 4); box(-2.8, -12, 5.6, 13.4, 2.2, UI.navy); lines([2.8, -9.6, 4.6, -9.6, 4.6, -4]); shape([-2.8, 1.4, 2.8, 1.4, 0, 11], UI.brand); lines([0, 11, 0, 5.6]); ctx.restore(); },
  // 내 물건
  notebook: () => { box(-7, -10, 15, 20, 2, UI.brandL); lines([-2, -4.6, 4.8, -4.6], [-2, -0.4, 4.8, -0.4], [-2, 3.8, 2, 3.8]); lines([-9, -5.4, -5, -5.4], [-9, 0, -5, 0], [-9, 5.4, -5, 5.4]); },
  umbrella: () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 7.4); ctx.arc(2.6, 7.4, 2.6, Math.PI, 0, true); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 10.8, Math.PI, 0); ctx.quadraticCurveTo(7.2, -3.4, 3.6, 0); ctx.quadraticCurveTo(0, -3.4, -3.6, 0); ctx.quadraticCurveTo(-7.2, -3.4, -10.8, 0); ctx.closePath(); ink(UI.skyL); lines([0, -10.8, 0, -12]); },
  battery: () => { box(-6.6, -10, 13.2, 20, 3, UI.mintL); shape([1.4, -5.6, -3.4, 1, -0.4, 1, -1.4, 5.6, 3.4, -1, 0.4, -1], UI.brand); },
  timer: () => { shape([-4, -7, -3.2, -11.4, 3.2, -11.4, 4, -7], UI.skyL); shape([-4, 7, -3.2, 11.4, 3.2, 11.4, 4, 7], UI.skyL); dot(0, 0, 7.8, UI.white); lines([0, -4.4, 0, 0, 3.2, 1.8]); },
  regulars: () => { book(UI.mintL); const p: Pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 2 : 4.4; p.push(2 + Math.cos(a) * q, -0.6 + Math.sin(a) * q); } shape(p, UI.brand); },
  insole: () => { ctx.beginPath(); ctx.moveTo(-1, -11); ctx.bezierCurveTo(5.6, -11.6, 7, -4.6, 4.8, 0); ctx.bezierCurveTo(3.4, 3.2, 5, 5, 4.2, 8); ctx.bezierCurveTo(3, 12, -3.4, 11.6, -4.2, 7.6); ctx.bezierCurveTo(-5, 3.4, -6.8, 1.6, -6.6, -4); ctx.bezierCurveTo(-6.4, -8.4, -4.2, -10.8, -1, -11); ctx.closePath(); ink(UI.mintL); lines([-3.4, -4.6, 2.8, -4.6], [-3, -1, 2.2, -1]); },
  // 큰 목표
  sv_bed: () => { lines([-11, -8, -11, 9], [11, 1, 11, 9]); box(-11, 0, 22, 6, 1.6, UI.skyL); box(-9, -4.4, 7.6, 4.4, 1.8, UI.white); },
  sv_trip: () => { shape([0, -9, 11, 8.6, -11, 8.6], UI.brandL); shape([0, -0.6, 4.4, 8.6, -4.4, 8.6], UI.navy); lines([0, -9, 1.8, -11.6]); },
  sv_scooter: () => { shape([-10.4, 4.4, -10, 0, -2.4, 0, -0.4, 4.4, 2.6, 4.4, 4.6, -6.6, 7.4, -5.4, 7.6, 4.4], UI.mint); box(-10.6, -3.2, 8.6, 3.2, 1.4, UI.navy); lines([3.4, -9.6, 8, -8.4]); dot(-6.4, 7, 3.4, UI.white); dot(7.2, 7, 3.4, UI.white); },
  sv_room: () => { box(-8, -2, 16, 12, 1, UI.white); shape([0, -11, 11.4, -1.4, -11.4, -1.4], UI.cherry); box(-2.6, 3, 5.2, 7, 0.8, UI.brand); },
  nest: () => { box(-10.6, -7.6, 21.2, 15.2, 2.4, UI.mintL); lines([-10.6, -3.4, 10.6, -3.4], [-7.4, 1, -2.4, 1], [-7.4, 4.2, -4, 4.2]); dot(5, 2, 3.6, UI.brand); },
};
/** 그릴 수 있는 물건 id 의 목록 (매점의 모든 물건에 표식이 있는지 시험이 본다). */
export const GOODS_IDS: readonly string[] = Object.keys(GOODS);

/** 물건의 표식 하나를 그린다. (x, y) = 가운데, s = 한 변. 없는 id 면 아무것도 그리지 않는다. */
export function drawGoods(id: string, x: number, y: number, s: number) {
  const d = GOODS[id]; if (!d) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 24, s / 24);
  ctx.strokeStyle = UI.ink; ctx.lineWidth = LINE; ctx.lineCap = ctx.lineJoin = 'round';
  d(); ctx.restore();
}
/** 표식을 둥근 칸에 담아 그린다: 목록의 왼쪽 그림. (x, y) = 칸의 왼쪽 위, s = 칸의 한 변, off = 살 수 없는 줄(흐리게). */
export function goodsCell(id: string, x: number, y: number, s: number, off = false) {
  ctx.beginPath(); ctx.roundRect(x, y, s, s, R.md); ctx.fillStyle = off ? UI.off : UI.paper2; ctx.fill(); ctx.strokeStyle = UI.line; ctx.lineWidth = LW.hair; ctx.stroke();
  const a = ctx.globalAlpha; if (off) ctx.globalAlpha = a * 0.55;
  drawGoods(id, x + s / 2, y + s / 2, s * 0.68); ctx.globalAlpha = a;
}
