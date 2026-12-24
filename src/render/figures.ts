import { params } from '../hook';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { W } from '../core/env';
import { canvas, ctx, frame } from '../core/screen';
import { tune } from '../config';
import { C, CREW_LOOK, CUSTOMER_NAMES, ITEM_IMG, PEOPLE, SPECIAL_IMG, at, drawPic, ell, line, luma, pic, shade } from './art';
// 코드 그림: 음식과 재료, 손님 10종, 매장 벽, 버니와 작은 아이콘. art.js 의 같은 이름 함수를 덮어쓴다 (art.js 바로 다음에 불러온다).

// 굵은 남색 테두리 없이 그린다: 면은 기본색 + 한 톤 어두운 그늘, 작은 하이라이트, 테두리는 그 면보다 어두운 같은 계열의 가는 선.
// 보라 계열과 그라데이션은 쓰지 않는다.
const FIG = {
  bun: '#f2a53f', bunD: '#dc8730', bunL: '#ffc873', bunE: '#c4732a', bunIn: '#ffe3a8', seed: '#fff1d2',
  patty: '#7d4528', pattyD: '#5f311b', pattyL: '#9b5d39', pattyE: '#4a2513',
  cheese: '#ffd440', cheeseD: '#f0ac1c', cheeseL: '#ffe98a',
  pickle: '#7fbf3f', pickleD: '#5a9a2c', pickleL: '#b9e07a',
  gold: '#ffbb26', goldD: '#e99a0c', ketchup: '#e9403f', ketchupD: '#c52c33',
  red: '#ee4654', redD: '#cc3040', redL: '#ff7480',
  fry: '#ffd257', fryD: '#f4b02e', fryE: '#e09a1e',
  soda: '#45d1ae', sodaD: '#24b594', ice: '#c9f4e9',
  waffle: '#eaa95c', waffleD: '#d38d40', waffleL: '#f4bd77', waffleE: '#bf7a32',
  cream: '#fff6e6', creamD: '#f0ddc0', creamE: '#d9bf97',
  white: '#ffffff', whiteD: '#e7ecf2', whiteE: '#c9d3df',
  steel: '#c3ccd8', steelD: '#a3afbe', steelE: '#8794a6',
  mint: '#19b99b', mintD: '#0e997f', mintL: '#5fd6bd',
  brand: '#ffc62e', brandD: '#e5a400', brandL: '#ffe9a8',
  cherry: '#f0485a', cherryD: '#c8323f', blush: '#ff7d8f',
  ink: '#35261f', // 얼굴의 선: 남색 대신 따뜻한 짙은 갈색
};

// ---- 그리기 도우미 ---------------------------------------------------------------------------
export let fg = ctx; // 지금 그리는 곳: 화면, 또는 그림 캐시를 만드는 동안의 화면 밖 캔버스
const figLw = (w: number) => Math.max(w, 1.15 / G.figS) * tune.figLine; // tune.figLine: 코드로 그린 그림의 선 굵기 배율 (받은 치비의 굵은 선과 맞출 때 올린다)
const figDark = (c: Loose, k = 0.14) => shade(c, -k);
const figLight = (c: Loose, k = 0.2) => shade(c, k);
const figEdge = (c: Loose) => shade(c, luma(c) > 0.9 ? -0.2 : -0.3);
function figFS(fill: Loose, edge: Loose, lw: number) { // 지금 경로를 칠하고(fill), 테두리를 긋는다(edge: true 면 면보다 어두운 같은 색)
  if (fill) { fg.fillStyle = fill; fg.fill(); }
  if (edge) { fg.strokeStyle = edge === true ? figEdge(fill) : edge; fg.lineWidth = figLw(lw || 2); fg.lineJoin = fg.lineCap = 'round'; fg.stroke(); }
}
function figPath(build: Loose, fill: Loose, edge?: Loose, lw?: Loose) { fg.beginPath(); build(fg); figFS(fill, edge, lw); }
function figEll(x: number, y: number, rx: Loose, ry: Loose, fill: Loose, edge?: Loose, rot = 0, lw?: Loose) { fg.beginPath(); fg.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); figFS(fill, edge, lw); }
function figRR(x: number, y: number, w: number, h: number, r: Loose, fill: Loose, edge?: Loose, lw?: Loose) { fg.beginPath(); fg.roundRect(x, y, w, h, r); figFS(fill, edge, lw); }
function figPoly(pts: Loose, fill: Loose, edge?: Loose, lw?: Loose) {
  fg.beginPath(); fg.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) fg.lineTo(pts[i], pts[i + 1]);
  fg.closePath(); figFS(fill, edge, lw);
}
function figLine(pts: Loose, c: Loose, lw: number) { // 열린 선
  fg.beginPath(); fg.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) fg.lineTo(pts[i], pts[i + 1]);
  fg.strokeStyle = c; fg.lineWidth = lw; fg.lineJoin = fg.lineCap = 'round'; fg.stroke();
}
function figIn(build: Loose, draw: Loose) { fg.save(); fg.beginPath(); build(fg); fg.clip(); draw(); fg.restore(); } // build 모양 안에만 그린다
function figRect(x: number, y: number, w: number, h: number, c: Loose) { fg.fillStyle = c; fg.fillRect(x, y, w, h); }
export function figAt(x: number, y: number, s: Loose, draw: Loose, rot = 0) { fg.save(); fg.translate(x, y); if (rot) fg.rotate(rot); fg.scale(s, s); draw(); fg.restore(); }
function figAlpha(a: Loose, draw: Loose) { const g = fg.globalAlpha; fg.globalAlpha = g * a; draw(); fg.globalAlpha = g; }
function figUnion(build: Loose, fill: Loose, edge: Loose) { figPath(build, null, edge, 4); figPath(build, fill); } // 겹친 도형 여럿을 한 덩어리로: 바깥 테두리만 남는다
const figCircles = (list: Loose) => (k: Loose) => list.forEach(([x, y, r]: number[]) => { k.moveTo(x + r, y); k.arc(x, y, r, 0, Math.PI * 2); });

// 그림 캐시: 같은 그림을 프레임마다 새로 그리지 않는다. 화면 밖 캔버스에 한 번 구워 두고 화면 픽셀에 맞춰 붙인다.
//   - 크기가 그대로인 그림(직전 프레임에도 같은 크기였다): 그 크기 그대로 굽는다. 붙인 결과는 직접 그린 것과 같은 해상도다.
//   - 크기가 움직이는 그림(등장 · 눌림 · 튐 연출): 프레임마다 굽지 않고, 약 19% 간격의 굵은 단계(2^(1/4)) 가운데 바로 위 크기로 한 번 구워 줄여 붙인다.
//     같은 연출이 다시 나오면 구워 둔 것을 그대로 쓴다.
//   - 구운 캔버스는 tune.figCacheMax 장까지. 넘으면 오래 안 쓴 것부터 4분의 1을 버린다 (전부 비우고 다시 굽지 않는다).
// 돌려서 그릴 때는 그대로 그린다. ?figcache=0 으로 열면 캐시를 쓰지 않는다.
// figCached(key, box, x, y, s, draw): draw 는 원점 기준으로 그린다. box = 그림이 차지하는 범위 [x0, y0, x1, y1] (그림 좌표)
interface FigSprite { cv: HTMLCanvasElement; ox: number; oy: number; used: number }
const figSprites = new Map<string, FigSprite>(), figSeen = new Map<string, number>(), FIG_NOCACHE = params.get('figcache') === '0' || !ctx.getTransform;
let figCanvasW = 0;
function figBake(id: string, box: Loose, k: number, draw: Loose): FigSprite {
  if (figSprites.size >= tune.figCacheMax) { // 오래 안 쓴 것부터 4분의 1
    const old = [...figSprites.entries()].sort((a, b) => a[1].used - b[1].used);
    for (let i = 0; i < old.length / 4; i++) { old[i][1].cv.width = 0; figSprites.delete(old[i][0]); }
  }
  const pad = 2, ox = Math.ceil(-box[0] * k) + pad, oy = Math.ceil(-box[1] * k) + pad, cv = document.createElement('canvas');
  cv.width = Math.max(1, ox + Math.ceil(box[2] * k) + pad); cv.height = Math.max(1, oy + Math.ceil(box[3] * k) + pad);
  const prev = fg; fg = cv.getContext('2d')!; fg.setTransform(k, 0, 0, k, ox, oy);
  try { draw(); } finally { fg = prev; }
  const sp = { cv, ox, oy, used: frame.n }; figSprites.set(id, sp);
  return sp;
}
function figCached(key: Loose, box: Loose, x: number, y: number, s: Loose, draw: Loose) {
  if (FIG_NOCACHE) { figAt(x, y, s, draw); return; }
  const m = fg.getTransform(), k = m.a * s;
  if (m.b || m.c || Math.abs(m.a - m.d) > 1e-6 || !(k > 0.05 && k < 8)) { figAt(x, y, s, draw); return; }
  if (canvas.width !== figCanvasW) { figCanvasW = canvas.width; figSprites.clear(); figSeen.clear(); } // 화면 크기가 바뀌면 새로 만든다
  const n = frame.n, id = key + '|' + Math.round(k * 256);
  let sp = figSprites.get(id), f = 1;
  if (!sp) {
    const seen = figSeen.get(id);
    if (figSeen.size > 600) figSeen.clear();
    figSeen.set(id, n);
    if (seen === n - 1 || seen === n) sp = figBake(id, box, k, draw); // 직전 프레임(또는 이번 프레임의 다른 자리)에도 이 크기였다: 그대로 굽는다
    else { // 크기가 움직이는 중이거나 처음 보는 그림: 굵은 단계의 것을 줄여 붙인다
      const step = Math.ceil(Math.log2(k) * 4 - 1e-6), kq = Math.pow(2, step / 4), cid = key + '~' + step;
      sp = figSprites.get(cid);
      if (!sp) {
        if (!figSeen.has(cid)) { figSeen.set(cid, n); figAt(x, y, s, draw); return; } // 이 단계가 처음: 그대로 그린다 (가만히 있는 그림은 다음 프레임에 제 크기로 굽는다)
        sp = figBake(cid, box, kq, draw);
      }
      f = k / kq;
    }
  }
  sp.used = n;
  fg.save(); fg.setTransform(1, 0, 0, 1, 0, 0);
  if (f === 1) fg.drawImage(sp.cv, Math.round(m.e + x * m.a) - sp.ox, Math.round(m.f + y * m.d) - sp.oy);
  else fg.drawImage(sp.cv, m.e + x * m.a - sp.ox * f, m.f + y * m.d - sp.oy * f, sp.cv.width * f, sp.cv.height * f);
  fg.restore();
}
/** 점검용: 구워 둔 그림 캔버스의 수. */
export function figCacheSize(): number { return figSprites.size; }

// ---- 음식과 재료 ------------------------------------------------------------------------------
function figBunTop(y: number, w: number, h: number) { // 윗번: 바닥이 y, 반폭 w, 높이 h
  const p = (k: Loose) => {
    k.moveTo(-w, y - 4); k.quadraticCurveTo(-w, y, -w + 5, y); k.lineTo(w - 5, y); k.quadraticCurveTo(w, y, w, y - 4);
    k.bezierCurveTo(w, y - h * 0.8, w * 0.6, y - h, 0, y - h); k.bezierCurveTo(-w * 0.6, y - h, -w, y - h * 0.8, -w, y - 4); k.closePath();
  };
  figPath(p, FIG.bunD);
  figIn(p, () => { figEll(-w * 0.05, y - h * 0.6, w * 1.5, h * 0.5, FIG.bun); figEll(-w * 0.36, y - h * 0.74, w * 0.3, h * 0.1, FIG.bunL, null, -0.3); }); // 윤기
  for (const [sx, sy, r] of [[-0.52, 0.4, -0.5], [-0.14, 0.64, 0.3], [0.26, 0.74, -0.2], [0.54, 0.44, 0.5], [0.1, 0.36, 0.1]]) figEll(w * sx, y - h * sy, 2.8, 1.6, FIG.seed, null, r); // 깨
  figPath(p, null, FIG.bunE);
}
function figBunBot(y: number, w: number, h: number) { // 아랫번: 바닥이 y
  const r = [3, 3, h * 0.55, h * 0.55];
  figRR(-w, y - h, w * 2, h, r, FIG.bunD); figRR(-w, y - h, w * 2, h - 3.5, r, FIG.bun);
  figRR(-w + 1, y - h, w * 2 - 2, 3.4, 1.7, FIG.bunIn);
  figRR(-w, y - h, w * 2, h, r, null, FIG.bunE);
}
function figPattyL(y: number, w: number, h: number) { // 버거 속 패티
  figRR(-w, y - h, w * 2, h, h / 2, FIG.pattyD); figRR(-w, y - h, w * 2, h - 3.6, (h - 3.6) / 2, FIG.patty);
  for (const [px, pw] of [[-0.62, 7], [-0.1, 9], [0.48, 6]]) figRR(w * px, y - h + 2.4, pw, 2.2, 1.1, FIG.pattyL);
}
function figCheeseL(y: number, w: number) { // 치즈: 모서리가 흘러내린다
  figPath((k: Loose) => {
    k.moveTo(-w, y - 5); k.lineTo(w, y - 5); k.lineTo(w, y - 1); k.lineTo(w - 4, y + 4.5); k.lineTo(w - 13, y - 1); k.lineTo(w * 0.36, y - 1);
    k.lineTo(w * 0.18, y + 6.5); k.lineTo(-w * 0.04, y - 1); k.lineTo(-w + 21, y - 1); k.lineTo(-w + 10, y + 8.5); k.lineTo(-w, y - 1); k.closePath();
  }, FIG.cheese, FIG.cheeseD, 1.5);
}
function figSauceL(y: number, c: Loose) {
  figRR(-33, y - 5.5, 66, 6.5, 3.2, c);
  figEll(-21, y + 0.6, 4.2, 3, c); figEll(11, y + 1.2, 5, 3.6, c); figEll(27, y + 0.2, 3, 2.4, c);
}
function figRingsL(y: number, c: Loose, cD: Loose, cL: Loose) { // 피클이나 할라피뇨: 가장자리로 비어져 나온 조각 셋
  for (let i = -1; i <= 1; i++) { figEll(i * 22, y - 2.6, 11.5, 4.6, c, cD, 0, 1.5); figEll(i * 22, y - 3.2, 7, 2.2, cL); }
}
export function figStack(rec: Loose, sp?: Loose) { // 버거: 레시피(아래에서 위로)대로 쌓는다. 맨 위의 y 를 돌려준다
  let y = 33;
  rec.forEach((id: Loose, i: Loose) => {
    if (id === 'special') id = sp;
    if (id === 'bun') { if (i === rec.length - 1) { figBunTop(y + 1, 36, 29); y -= 28; } else { figBunBot(y, 33, 13); y -= 13; } }
    else if (id === 'patty') { figPattyL(y, 36, 12); y -= 12; }
    else if (id === 'cheese') { figCheeseL(y, 37); y -= 5; }
    else if (id === 'pickle') { figRingsL(y, FIG.pickle, FIG.pickleD, FIG.pickleL); y -= 5; }
    else if (id === 'gold') { figSauceL(y, FIG.gold); y -= 5; }
    else if (id === 'ketchup') { figSauceL(y, FIG.ketchup); y -= 5; }
    else if (id === 'bulgogi') { figSauceL(y, '#8a4522'); y -= 5; }
    else if (id === 'jalapeno') { figRingsL(y, '#4aa83f', '#2f8a32', '#a8dd6f'); y -= 5; }
    else if (id === 'egg') { figRR(-37, y - 7, 74, 7.5, 3.6, FIG.white, FIG.whiteE, 1.5); figEll(11, y - 4, 10, 5.5, FIG.brand, FIG.brandD, 0, 1.5); figEll(8, y - 6, 3, 1.4, '#fff3c4'); y -= 7; }
    else if (id === 'chicken') { // 두툼한 튀김옷
      figRR(-39, y - 15, 78, 15, 7.5, '#a85f17');
      for (let k = -2; k <= 2; k++) figEll(k * 16.5, y - 1.5, 8, 3.2, '#a85f17');
      figRR(-39, y - 15.5, 78, 12, 6, '#d2832a');
      for (let k = -2; k <= 2; k++) figEll(k * 16 + 2, y - 14.5, 8.5, 4, '#e39a3a');
      for (const [cx, cy] of [[-27, -8], [-9, -6.5], [8, -9], [25, -6.5]]) figEll(cx, y + cy, 2.4, 1.6, '#f6c873');
      y -= 15;
    }
  });
  return y;
}
function figNoPickle() { // 피클 빼기 표시
  figEll(30, 22, 16.5, 16.5, FIG.white, FIG.cherry, 0, 2.6);
  figEll(30, 22, 9, 6.5, FIG.pickle, FIG.pickleD, 0, 1.5); figEll(30, 22, 5.4, 3.6, FIG.pickleL);
  figLine([19, 33, 41, 11], FIG.cherry, 4.4);
}
function figBottle(c: Loose, cD: Loose, cap: Loose, mark: Loose) { // 소스 통: 몸통색, 그늘색, 뚜껑색, 라벨의 표시색
  figPoly([-6.5, -30, 6.5, -30, 2.8, -44, -2.8, -44], cap, true);
  figRR(-10, -33, 20, 8, 3, cap, true);
  figRR(-18, -26, 36, 60, 12, c); figRR(5, -26, 13, 60, [0, 12, 12, 0], cD); figRR(-18, -26, 36, 60, 12, null, figEdge(c));
  figRR(-12.5, -7, 25, 25, 6, '#fff8ea');
  figPath((k: Loose) => { k.moveTo(0, -2); k.bezierCurveTo(-7, 6, -6, 13, 0, 13); k.bezierCurveTo(6, 13, 7, 6, 0, -2); k.closePath(); }, mark);
  figAlpha(0.6, () => figRR(-13.5, -20, 4, 10, 2, '#ffffff'));
}
function figPickleSlice(x: number, y: number) { // 피클 단면
  figEll(x, y, 17, 14, FIG.pickle, FIG.pickleD); figEll(x, y, 12.5, 10, FIG.pickleL);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.4; figEll(x + Math.cos(a) * 7, y + Math.sin(a) * 5.4, 2, 1.3, FIG.pickle, null, a); }
  figEll(x - 5, y - 6, 4, 1.4, '#e4f6c2', null, -0.4);
}
function figBunnyMark(x: number, y: number, k: Loose, c: Loose) { // 상자와 봉투에 찍는 가게 표시: 귀 둘 달린 번
  figEll(x - 3.6 * k, y - 9 * k, 2.4 * k, 6 * k, c, null, -0.18); figEll(x + 3.6 * k, y - 9 * k, 2.4 * k, 6 * k, c, null, 0.18);
  figPath((q: Loose) => { q.moveTo(x - 8.5 * k, y + 4 * k); q.bezierCurveTo(x - 8.5 * k, y - 8 * k, x + 8.5 * k, y - 8 * k, x + 8.5 * k, y + 4 * k); q.closePath(); }, c);
}
const FIG_ITEMS: Record<string, () => void> = {
  burger() { figStack(['bun', 'patty', 'pickle', 'gold', 'bun']); },
  burger_np() { figStack(['bun', 'patty', 'gold', 'bun']); figNoPickle(); },
  double() { figStack(['bun', 'patty', 'cheese', 'patty', 'pickle', 'ketchup', 'bun']); },
  season() { // 이번 주 시즌 메뉴: 그 주의 레시피대로 쌓고 깃발을 꽂는다
    const y = figStack(G.curSeason ? G.curSeason.recipe : ['bun', 'special', 'pickle', 'gold', 'bun'], G.curSeason ? G.curSeason.special : 'chicken');
    figLine([0, y + 4, 0, y - 24], '#b98a52', 2.6);
    figPoly([0, y - 25, 21, y - 18.5, 0, y - 12], FIG.cherry, FIG.cherryD, 1.5); figPoly([0, y - 17, 21, y - 18.5, 0, y - 12], FIG.cherryD);
  },
  fries() {
    figPoly([-25, -9, 25, -9, 21, 8, -21, 8], FIG.redD);
    const stick = ([bx, len, rot]: Loose, c: Loose) => { fg.save(); fg.translate(bx, 8); fg.rotate(rot); figRR(-3.7, -len, 7.4, len, 2, c, FIG.fryE, 1.3); figRR(0.9, -len + 1.5, 2, len - 2, 1, FIG.fryD); fg.restore(); };
    [[-13, 40, -0.13], [3, 50, 0.03], [14, 41, 0.15]].forEach(f => stick(f, '#f8c244'));                         // 뒷줄
    [[-20, 29, -0.24], [-9, 40, -0.07], [-1, 45, 0.01], [8, 37, 0.1], [19, 28, 0.26]].forEach(f => stick(f, FIG.fry)); // 앞줄: 길이가 제각각
    const box = (k: Loose) => { k.moveTo(-27, -9); k.quadraticCurveTo(0, 6, 27, -9); k.lineTo(21.5, 29); k.quadraticCurveTo(21, 34, 16, 34); k.lineTo(-16, 34); k.quadraticCurveTo(-21, 34, -21.5, 29); k.closePath(); };
    figPath(box, FIG.red);
    figIn(box, () => { figPoly([11, -12, 30, -12, 24, 36, 13, 36], FIG.redD); figPoly([-23, -8, -18.5, -6, -16, 30, -19.5, 30], FIG.redL); });
    figPath(box, null, FIG.redD, 1.6);
    figBunnyMark(0, 20, 1, FIG.brand);
  },
  drink() {
    figLine([4, -24, 9, -45, 18, -48], FIG.red, 4.8); figLine([5.2, -27, 9.6, -44], FIG.redL, 1.4); // 빨대
    const cup = (k: Loose) => { k.moveTo(-21, -17); k.lineTo(21, -17); k.lineTo(16.2, 30); k.quadraticCurveTo(15.8, 34, 12, 34); k.lineTo(-12, 34); k.quadraticCurveTo(-15.8, 34, -16.2, 30); k.closePath(); };
    figPath(cup, '#eaf7f4');
    figIn(cup, () => {
      figRect(-22, -7, 44, 44, FIG.soda); figPoly([8, -7, 22, -7, 22, 36, 11.5, 36], FIG.sodaD);
      for (const [ix, iy, r] of [[-9, -2, -0.3], [4, 2, 0.25], [-3, 11, 0.1]]) { fg.save(); fg.translate(ix, iy); fg.rotate(r); figRR(-5, -5, 10, 10, 2.4, FIG.ice); figRR(-3.4, -3.6, 3, 3, 1, '#ffffff'); fg.restore(); } // 얼음
      figRect(-22, -9, 44, 2.6, '#9febd6');
      figAlpha(0.75, () => figRR(-15, -3, 3.4, 27, 1.7, '#ffffff'));
    });
    figPath(cup, null, '#8cc9bb', 1.8);
    figRR(-19, -30, 38, 10, [6, 6, 0, 0], FIG.white, FIG.whiteE, 1.8);                                // 뚜껑
    figRR(-25, -23, 50, 8.5, 4.2, FIG.white); figRR(-25, -18.2, 50, 3.7, [0, 0, 4.2, 4.2], FIG.whiteD); figRR(-25, -23, 50, 8.5, 4.2, null, FIG.whiteE, 1.8);
  },
  cone() {
    const cone = (k: Loose) => { k.moveTo(-15, 1); k.lineTo(15, 1); k.lineTo(2.6, 36.5); k.quadraticCurveTo(0, 40, -2.6, 36.5); k.closePath(); };
    figPath(cone, FIG.waffle);
    figIn(cone, () => { // 와플 무늬
      figPoly([2, 0, 16, 0, 0, 41], FIG.waffleD);
      fg.strokeStyle = FIG.waffleE; fg.lineWidth = 1.5; fg.beginPath();
      for (let i = -4; i <= 4; i++) { fg.moveTo(i * 8 - 20, 0); fg.lineTo(i * 8 + 20, 40); fg.moveTo(i * 8 + 20, 0); fg.lineTo(i * 8 - 20, 40); }
      fg.stroke();
    });
    figPath(cone, null, FIG.waffleE);
    figRR(-18, -4, 36, 8, 3.6, FIG.waffleL, FIG.waffleE);
    for (const [cy, rx, ry, rot] of [[-10, 21, 10.5, 0.07], [-21, 16, 9, -0.09], [-31, 10.5, 7.6, 0.09]]) { // 감긴 결: 아래 단부터
      figEll(0, cy, rx, ry, FIG.creamD, FIG.creamE, rot); figEll(-1.2, cy - 2.2, rx - 2.4, ry - 2.6, FIG.cream, null, rot);
    }
    figPath((k: Loose) => { k.moveTo(-6.5, -35); k.bezierCurveTo(-5, -43, 0, -48.5, 5.5, -46); k.bezierCurveTo(2, -43, 5, -39, 7.5, -34.5); k.closePath(); }, FIG.cream, FIG.creamE);
    figEll(-8, -14, 5.5, 1.9, FIG.white, null, -0.2); figEll(-6, -24.5, 4, 1.5, FIG.white, null, -0.2);
  },
  bun() { figBunBot(28, 33, 13); figBunTop(12, 35, 29); figRR(-30, 8.6, 60, 3.2, 1.6, FIG.bunIn); },
  patty() {
    figEll(0, 9.5, 36, 14, FIG.pattyD, FIG.pattyE);
    const top = (k: Loose) => k.ellipse(0, 3.5, 36, 13.5, 0, 0, Math.PI * 2);
    figPath(top, FIG.patty);
    figIn(top, () => { // 구운 자국
      figEll(-13, -3.5, 13, 3, FIG.pattyL, null, -0.1);
      for (let i = -1; i <= 1; i++) figLine([i * 18 + 9, -12, i * 18 - 9, 19], FIG.pattyE, 3.6);
    });
  },
  cheese() {
    figPoly([-32, 4, 0, 23, 32, 4, 32, 9.5, 0, 28.5, -32, 9.5], FIG.cheeseD, FIG.cheeseD, 2);
    figPoly([-32, 4, 0, -15, 32, 4, 0, 23], FIG.cheese, FIG.cheese, 2);
    figEll(-8, 3, 5, 3.1, FIG.cheeseD); figEll(10, 9.5, 3.6, 2.3, FIG.cheeseD); figEll(5, -4.5, 2.6, 1.7, FIG.cheeseD);
    figLine([-22, 1.5, -3, -10], FIG.cheeseL, 2.4);
  },
  pickle() { figPickleSlice(-12, 0); figPickleSlice(13, 9); },
  gold() { figBottle(FIG.gold, FIG.goldD, FIG.red, FIG.goldD); },
  ketchup() { figBottle(FIG.ketchup, FIG.ketchupD, '#fff8ea', FIG.ketchup); },
  special() { // 시즌 재료 네 가지
    const k = G.curSeason ? G.curSeason.special : 'chicken';
    if (k === 'chicken') { // 치킨: 울퉁불퉁한 튀김옷
      const bumps = [[0, 4, 26]]; for (let i = 0; i < 11; i++) { const a = i * Math.PI * 2 / 11; bumps.push([Math.cos(a) * 28, 4 + Math.sin(a) * 13, 7 + (i % 3)]); }
      const blob = figCircles(bumps);
      figUnion(blob, '#c97f22', '#a9661a');
      figIn(blob, () => { fg.translate(-1.5, -4.5); figPath(blob, '#e59c30'); });
      for (const [cx, cy, r] of [[-17, -4, 3], [-4, -8, 2.2], [9, -3, 3.4], [20, 3, 2.4], [-8, 6, 2.6], [5, 9, 2]]) figEll(cx, cy, r, r * 0.8, '#f6c05e');
    } else if (k === 'bulgogi') figBottle('#8a4522', '#6b3217', '#2f2a28', '#8a4522');
    else if (k === 'egg') { // 계란 프라이
      const w = (q: Loose) => { q.moveTo(-34, 5); q.bezierCurveTo(-37, -11, -19, -20, -5, -17); q.bezierCurveTo(8, -24, 30, -18, 33, -3); q.bezierCurveTo(39, 11, 25, 24, 9, 22); q.bezierCurveTo(-4, 30, -30, 24, -34, 5); q.closePath(); };
      figPath(w, FIG.whiteD);
      figIn(w, () => { fg.translate(-1, -3.5); figPath(w, FIG.white); });
      figPath(w, null, FIG.whiteE);
      figEll(5, 1.5, 12.5, 12, FIG.brandD); figEll(4.2, 0.2, 11.5, 10.8, FIG.brand); figEll(0.5, -4.5, 3.6, 2.2, '#fff3c4', null, -0.5);
    } else { // 할라피뇨
      figLine([20, -13, 24, -19, 30, -23], '#3f7d2c', 4.4);
      const p = (q: Loose) => { q.moveTo(14, -15); q.bezierCurveTo(27, -17, 35, -6, 28, 5); q.bezierCurveTo(19, 19, -8, 25, -32, 20); q.bezierCurveTo(-19, 14, -3, 6, 3, -6); q.bezierCurveTo(5, -11, 9, -14, 14, -15); q.closePath(); };
      figPath(p, '#2f8a32');
      figIn(p, () => { fg.translate(-2, -3); figPath(p, '#4aa83f'); });
      figPath(p, null, '#27722a');
      figLine([20, -8, 25, -2, 21, 6], '#a8dd6f', 2.6);
    }
  },
  bag() { // 배달 가방
    figPath((k: Loose) => { k.moveTo(-13, -25); k.bezierCurveTo(-13, -43, 13, -43, 13, -25); }, null, FIG.mintD, 5);
    figRR(-33, -27, 66, 61, 9, FIG.mint); figRR(20, -27, 13, 61, [0, 9, 9, 0], FIG.mintD);
    figRR(-33, -27, 66, 18, [9, 9, 3, 3], FIG.mintD); figRR(-33, -27, 66, 61, 9, null, '#0a7f69');
    figRR(-26, -22.5, 14, 3.4, 1.7, FIG.mintL);
    figEll(0, 11, 15, 14, '#fff3d6'); figBunnyMark(0, 15.5, 1, FIG.bun);
  },
  trash() {
    figRR(-8, -31, 16, 9, 3.5, FIG.steelD, FIG.steelE);
    const can = (k: Loose) => { k.moveTo(-21, -15); k.lineTo(21, -15); k.lineTo(16.6, 29); k.quadraticCurveTo(16.2, 33, 12.5, 33); k.lineTo(-12.5, 33); k.quadraticCurveTo(-16.2, 33, -16.6, 29); k.closePath(); };
    figPath(can, FIG.steel);
    figIn(can, () => { figPoly([8, -15, 22, -15, 22, 34, 11, 34], FIG.steelD); figLine([-8.5, -6, -6.5, 24], FIG.steelE, 2.6); figLine([2, -6, 2, 24], FIG.steelE, 2.6); figRR(-17, -9, 3.4, 26, 1.7, '#e3e8ef'); });
    figPath(can, null, FIG.steelE);
    figRR(-27, -24, 54, 10, 4.5, '#d3dae3', FIG.steelE);
  },
};
export function drawItem(id: string, x: number, y: number, s: Loose) { // 음식과 재료, 기준 크기 약 80px
  const spName = SPECIAL_IMG[G.curSeason ? G.curSeason.special : 'chicken'], im = pic(id === 'special' ? spName : ITEM_IMG[id]);
  if (im) { // 일러스트가 지정돼 있으면 그것을 쓴다
    const z = 88 * s;
    if (id === 'double') { drawPic(im, x - 7 * s, y + 9 * s, z * 0.84); drawPic(im, x + 7 * s, y - 9 * s, z * 0.84); } else drawPic(im, x, y, z);
    if (id === 'burger_np') at(x + 28 * s, y + 24 * s, s, () => { ell(0, 0, 18, 18, C.white, C.cherry, 3); const c = pic('cucumber'); if (c) drawPic(c, 0, 0, 24); line(-11, 11, 11, -11, C.cherry, 5); });
    if (id === 'season') at(x + 28 * s, y + 24 * s, s, () => { ell(0, 0, 19, 19, C.white, C.sunD, 3); const c = pic(spName); if (c) drawPic(c, 0, 0, 28); });
    return;
  }
  const draw = FIG_ITEMS[id]; if (!draw) return;
  const prev = G.figS; G.figS = s;
  figCached('item:' + id + (id === 'season' || id === 'special' ? ':' + (G.curSeason ? G.curSeason.special + ':' + G.curSeason.recipe.join() : '') : ''), [-48, -66, 50, 42], x, y, s, draw);
  G.figS = prev;
}

// ---- 손님 ------------------------------------------------------------------------------------
// 열 가지. 큼직한 머리의 3등신, 어깨까지 보이는 반신(발밑이 원점, 카운터가 아래를 가린다).
// 머리는 머리 가운데를 원점으로 그린다: 반폭 40, 반높이 37.
const FIG_HEAD = (k: Loose) => { k.moveTo(-40, -3); k.bezierCurveTo(-40, -28, -23, -37, 0, -37); k.bezierCurveTo(23, -37, 40, -28, 40, -3); k.bezierCurveTo(40, 21, 24, 37, 0, 37); k.bezierCurveTo(-24, 37, -40, 21, -40, -3); k.closePath(); };
function figCap(k: Loose, top: Loose, yb: Loose, w: number) { k.moveTo(-w, yb); k.bezierCurveTo(-w - 5, -30, -27, top, 0, top); k.bezierCurveTo(27, top, w + 5, -30, w, yb); } // 머리 위를 덮는 선: 왼쪽 (-w, yb) 에서 정수리(top)를 지나 오른쪽 (w, yb) 까지
function figTorso(sw: Loose, top: Loose) { return (k: Loose) => { k.moveTo(-sw, 18); k.lineTo(-sw, top + 30); k.bezierCurveTo(-sw, top + 10, -sw + 12, top + 1, -sw + 30, top); k.lineTo(sw - 30, top); k.bezierCurveTo(sw - 12, top + 1, sw, top + 10, sw, top + 30); k.lineTo(sw, 18); k.closePath(); }; }
function figAnger(x: number, y: number) { // 머리 위 화남 표시: 네 갈래
  fg.lineCap = 'round';
  for (const [c, w] of [['#ffffff', 9], [FIG.cherry, 4.8]] as [string, number][]) {
    fg.strokeStyle = c; fg.lineWidth = w;
    [[14, 14, 1], [-14, 14, 1.5], [-14, -14, 0], [14, -14, 0.5]].forEach(([dx, dy, a0]) => { fg.beginPath(); fg.arc(x + dx, y + dy, 9.6, a0 * Math.PI, (a0 + 0.5) * Math.PI); fg.stroke(); });
  }
}
// 얼굴: mood = happy(웃는 눈) | ok(보통) | angry(찡그린 눈썹). o: ex 눈 사이 반폭, ey 눈 높이, my 입 높이, er 눈 크기, eye 눈동자색, brow 눈썹색, lash 속눈썹, freckle 주근깨
function figFace(mood: Loose, o: Loose = {}) {
  const ex = o.ex || 15, ey = o.ey === undefined ? 6 : o.ey, my = o.my || 22, er = o.er || 1, eye = o.eye || FIG.ink, brow = o.brow || FIG.ink;
  if (mood !== 'angry') figAlpha(mood === 'happy' ? 0.6 : 0.32, () => { figEll(-ex - 11, ey + 11, 7.5, 4.6, FIG.blush); figEll(ex + 11, ey + 11, 7.5, 4.6, FIG.blush); });
  if (mood === 'angry') { figLine([-ex - 10, ey - 13, -ex + 8, ey - 4], brow, 4.4); figLine([ex + 10, ey - 13, ex - 8, ey - 4], brow, 4.4); }
  else {
    const by = ey - (mood === 'happy' ? 15 : 12.5) * er;
    for (const q of [-1, 1]) { fg.beginPath(); fg.moveTo(q * (ex - 6), by + 1); fg.quadraticCurveTo(q * ex, by - 3, q * (ex + 7), by + 1.5); fg.strokeStyle = brow; fg.lineWidth = 2.8; fg.lineCap = 'round'; fg.stroke(); }
  }
  if (mood === 'happy') {
    for (const q of [-1, 1]) { fg.beginPath(); fg.arc(q * ex, ey + 3.5, 6.6 * er, Math.PI * 1.1, Math.PI * 1.9); fg.strokeStyle = eye === FIG.ink ? FIG.ink : figDark(eye, 0.3); fg.lineWidth = 3.6; fg.lineCap = 'round'; fg.stroke(); }
  } else {
    const ry = (mood === 'angry' ? 5.2 : 6.4) * er;
    for (const q of [-1, 1]) { figEll(q * ex, ey + (mood === 'angry' ? 1.5 : 0), 4.9 * er, ry, eye); figEll(q * ex + 1.7, ey - 2.2 + (mood === 'angry' ? 2.4 : 0), 1.8 * er, 1.8 * er, '#ffffff'); }
    if (o.lash && mood !== 'angry') for (const q of [-1, 1]) figLine([q * (ex + 3.6), ey - 4.2, q * (ex + 7.6), ey - 6.6], FIG.ink, 2);
  }
  if (o.freckle) for (const q of [-1, 1]) for (const [fx, fy] of [[7, 10], [11, 13], [15, 10]]) figEll(q * (ex + fx - 4), ey + fy - 3, 1, 1, 'rgba(170,96,50,0.55)');
  if (!o.noNose) { fg.beginPath(); fg.moveTo(-2.2, ey + 8); fg.quadraticCurveTo(0, ey + 10.6, 2.6, ey + 8); fg.strokeStyle = o.nose || 'rgba(120,60,30,0.38)'; fg.lineWidth = 2; fg.lineCap = 'round'; fg.stroke(); }
  if (mood === 'happy') { // 활짝 웃는 입
    figPath((k: Loose) => { k.moveTo(-9.5, my - 3); k.quadraticCurveTo(0, my + 0.5, 9.5, my - 3); k.bezierCurveTo(9.5, my + 6.5, 4.5, my + 10, 0, my + 10); k.bezierCurveTo(-4.5, my + 10, -9.5, my + 6.5, -9.5, my - 3); k.closePath(); }, '#8c2c38', '#6f1f2b', 1.6);
    figEll(0, my + 7.2, 4.6, 2.3, '#ff8a96');
  } else {
    fg.beginPath();
    if (mood === 'angry') { fg.moveTo(-8.5, my + 7); fg.quadraticCurveTo(0, my - 2.5, 8.5, my + 7); }
    else { fg.moveTo(-6.5, my + 1); fg.quadraticCurveTo(0, my + 5.5, 6.5, my + 1); }
    fg.strokeStyle = FIG.ink; fg.lineWidth = mood === 'angry' ? 3.8 : 3.2; fg.lineCap = 'round'; fg.stroke();
  }
}
function figWrinkles(skin: Loose) { const c = figDark(skin, 0.2); figLine([-29, 9, -32.5, 7], c, 1.8); figLine([-29, 12, -32.5, 14], c, 1.8); figLine([29, 9, 32.5, 7], c, 1.8); figLine([29, 12, 32.5, 14], c, 1.8); }
function figGlasses(c: Loose, round: Loose) {
  if (round) { figEll(-15.5, 6.5, 11, 10.5, null, c, 0, 2.4); figEll(15.5, 6.5, 11, 10.5, null, c, 0, 2.4); figLine([-4.5, 5, 4.5, 5], c, 2.4); }
  else { figRR(-27, -1.5, 22, 15, 4.5, null, c, 2.4); figRR(5, -1.5, 22, 15, 4.5, null, c, 2.4); figLine([-5, 4, 5, 4], c, 2.4); }
  figLine([-27, 4, -38, 1], c, 2.4); figLine([27, 4, 38, 1], c, 2.4);
}
// 손님마다: hy 머리 가운데 높이 · top 어깨선 · sw 어깨 반폭 · hs 머리 배율 · skin, hair, cloth 색 · face 얼굴 옵션
// behind 몸 뒤(후드) · outfit 옷깃과 소품 · back 뒷머리 · front 앞머리(이마에 그늘을 드리운다) · union 겹친 원으로 된 머리 · hi 머리 윤기 · pre 얼굴 앞(수염) · over 얼굴 위(안경, 모자)
export const FIG_PEOPLE: Loose[] = [
  { name: '학생', hy: -134, top: -102, sw: 56, skin: '#f7cfa8', hair: '#2b2623', cloth: '#5fb0ee', // 후드티와 책가방 끈
    behind(K: Loose) { figEll(0, K.top - 3, 50, 19, figDark(K.cloth, 0.16), true); },
    outfit(K: Loose) { const t = K.top; figPoly([-13, t, 13, t, 0, t + 22], '#ffffff'); figIn(figTorso(K.sw, t), () => { figLine([-35, t - 2, -39, 30], '#33415a', 9); figLine([35, t - 2, 39, 30], '#33415a', 9); }); figLine([-8, t + 18, -9, t + 40], '#ffffff', 3); figLine([8, t + 18, 9, t + 40], '#ffffff', 3); },
    front(k: Loose) { figCap(k, -48, 4, 43); k.lineTo(38, -4); k.quadraticCurveTo(38, -15, 31, -19); k.lineTo(24, -9); k.lineTo(15, -19); k.lineTo(6, -8); k.lineTo(-5, -19); k.lineTo(-15, -9); k.lineTo(-25, -19); k.quadraticCurveTo(-37, -15, -38, -4); k.lineTo(-43, 4); k.closePath(); },
    hi: [-15, -37, 11, 3.2, -0.25] },
  { name: '회사원', hy: -134, top: -102, sw: 58, skin: '#f2c39b', hair: '#2f2a28', cloth: '#3b4b68', // 정장과 넥타이, 안경
    outfit(K: Loose) {
      const t = K.top, d = figDark(K.cloth, 0.2);
      figPoly([-17, t - 1, 17, t - 1, 0, t + 38], '#ffffff');
      figPoly([-17, t - 1, -32, t + 4, -9, t + 54, 0, t + 38], d); figPoly([17, t - 1, 32, t + 4, 9, t + 54, 0, t + 38], d);
      figPoly([-5.5, t + 9, 5.5, t + 9, 7.5, t + 38, 0, t + 47, -7.5, t + 38], FIG.cherry); figPoly([-6, t + 3, 6, t + 3, 4.6, t + 12, -4.6, t + 12], FIG.cherryD);
    },
    front(k: Loose) { figCap(k, -47, 2, 42.5); k.lineTo(38, -6); k.quadraticCurveTo(37, -20, 27, -25); k.quadraticCurveTo(8, -9, -17, -27); k.quadraticCurveTo(-33, -22, -38, -6); k.lineTo(-42.5, 2); k.closePath(); },
    hi: [-18, -38, 10, 3, -0.3], over() { figGlasses('#3a4150', false); } },
  { name: '할머니', hy: -126, top: -94, sw: 54, skin: '#f6d0b0', hair: '#e6eaf0', cloth: '#f2917f', union: true, // 뽀글머리와 동그란 안경, 카디건
    outfit(K: Loose) {
      const t = K.top; figPoly([-13, t, 13, t, 5, t + 62, -5, t + 62], '#fff6e4');
      figEll(-8, t + 5, 9.5, 6, '#ffffff', '#e2d6c2'); figEll(8, t + 5, 9.5, 6, '#ffffff', '#e2d6c2');
      for (let i = -3; i <= 3; i++) figEll(i * 5.4, t + 17 - Math.abs(i) * 1.7, 2.3, 2.3, '#ffffff', '#d6cbb8', 0, 1);
    },
    front: figCircles([[0, -51, 12.5]].concat(Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1.04 + i * 0.115); return [Math.cos(a) * 36, Math.sin(a) * 36, 12.6]; }))),
    curls: true, face: { brow: '#aab3c0' }, over(K: Loose) { figWrinkles(K.skin); figGlasses('#c08a2e', true); } },
  { name: '헤드폰', hy: -134, top: -102, sw: 55, skin: '#f4c9a4', hair: '#a9623a', cloth: '#454f63', // 단발과 큰 헤드폰, 줄무늬 티
    outfit(K: Loose) { const t = K.top; figIn(figTorso(K.sw, t), () => { figRect(-60, t + 24, 120, 7, '#f3e6c8'); figRect(-60, t + 40, 120, 7, '#f3e6c8'); }); figEll(0, t + 1, 16, 7.5, figDark(K.cloth, 0.3)); },
    back(k: Loose) { k.roundRect(-45.5, -43, 91, 79, [43, 43, 26, 26]); },
    front(k: Loose) { figCap(k, -48, 20, 44); k.quadraticCurveTo(41, 27, 36, 21); k.quadraticCurveTo(39.5, 2, 34, -13); k.quadraticCurveTo(0, -21, -34, -13); k.quadraticCurveTo(-39.5, 2, -36, 21); k.quadraticCurveTo(-41, 27, -44, 20); k.closePath(); },
    hi: [-16, -37, 11, 3.2, -0.25], face: { lash: true },
    over() {
      for (const [c, w] of [['#b9c3d0', 10], ['#ffffff', 6.4]] as [string, number][]) { fg.beginPath(); fg.arc(0, -3, 48.5, Math.PI * 1.06, Math.PI * 1.94); fg.strokeStyle = c; fg.lineWidth = w; fg.lineCap = 'round'; fg.stroke(); }
      for (const q of [-1, 1]) { figRR(q * 45 - 9, -14, 18, 34, 8, '#ffffff', '#b9c3d0'); figEll(q * 45, 3, 5.4, 9, FIG.mint); figRR(q * 37 - 3, -9, 6, 24, 3, '#3a4250'); }
    } },
  { name: '관광객', hy: -134, top: -102, sw: 56, skin: '#a8714b', hair: '#2a201b', cloth: '#27b5a6', union: true, // 밀짚모자와 카메라, 꽃무늬 셔츠
    outfit(K: Loose) {
      const t = K.top, l = figLight(K.cloth, 0.3);
      for (const [dx, dy, c] of [[-38, 26, '#ffd766'], [-26, 44, '#ffffff'], [-44, 50, '#ffffff'], [36, 24, '#ffffff'], [42, 44, '#ffd766'], [27, 50, '#ffd766']] as [number, number, string][]) figEll(dx, t + dy, 3.6, 3.6, c);
      figPoly([-19, t, -2, t + 5, -15, t + 20], l, true, 1.5); figPoly([19, t, 2, t + 5, 15, t + 20], l, true, 1.5);
      figLine([-15, t + 4, -13, t + 30], '#3a2e2a', 3); figLine([15, t + 4, 13, t + 30], '#3a2e2a', 3);
      figRR(-8, t + 23, 13, 7, 2.4, '#3a4454'); figRR(-18, t + 27, 36, 25, 5.5, '#4d596c', '#333c4b');
      figEll(0, t + 39.5, 9, 9, '#2c3442'); figEll(0, t + 39.5, 5.6, 5.6, '#5ba3dc'); figEll(-2, t + 37.5, 1.8, 1.8, '#ffffff'); figRR(9, t + 30, 6, 4, 1.5, '#ffd766');
    },
    front: figCircles([[-37, -4, 9], [-40, 7, 6.5], [37, -4, 9], [40, 7, 6.5]]),
    pre(K: Loose) { figIn(FIG_HEAD, () => figEll(0, -18, 46, 12, figDark(K.skin, 0.12))); },
    over() { // 밀짚모자
      const straw = '#f4d58c', strawD = '#dcb768', strawE = '#bf9648';
      figEll(0, -24, 60, 11, strawD, strawE); figEll(0, -26.5, 58, 8.5, straw);
      const crown = (k: Loose) => { k.moveTo(-33, -25); k.bezierCurveTo(-35, -66, 35, -66, 33, -25); k.closePath(); };
      figPath(crown, straw, strawE);
      figIn(crown, () => { figRect(-40, -36, 80, 9, FIG.cherry); figPoly([14, -70, 40, -70, 40, -20, 22, -20], 'rgba(160,110,40,0.22)'); });
      figEll(-13, -46, 7, 2.6, '#fbe7b4', null, -0.3);
    } },
  { name: '할아버지', hy: -126, top: -94, sw: 55, skin: '#eebd96', hair: '#f1f3f6', cloth: '#8a9a5b', union: true, // 헌팅캡과 흰 콧수염, 조끼
    outfit(K: Loose) {
      const t = K.top; figPoly([-16, t - 1, 16, t - 1, 0, t + 34], '#fff6e6');
      figLine([-16, t - 1, 0, t + 34, 16, t - 1], figDark(K.cloth, 0.22), 4);
      figPoly([-16, t - 1, -3, t + 4, -12, t + 15], '#ffffff', '#ddd3c0', 1.5); figPoly([16, t - 1, 3, t + 4, 12, t + 15], '#ffffff', '#ddd3c0', 1.5);
    },
    front: figCircles([[-38, -1, 8.5], [-40.5, 9, 6], [38, -1, 8.5], [40.5, 9, 6]]),
    face: { brow: '#98a3b1', my: 25 },
    pre(K: Loose) { figIn(FIG_HEAD, () => figEll(0, -17, 46, 12, figDark(K.skin, 0.12))); },
    over(K: Loose) {
      figWrinkles(K.skin);
      figPath((k: Loose) => { k.moveTo(0, 14.5); k.bezierCurveTo(-5, 10, -17, 11, -21, 20); k.bezierCurveTo(-13, 22.5, -5, 22, 0, 18.5); k.bezierCurveTo(5, 22, 13, 22.5, 21, 20); k.bezierCurveTo(17, 11, 5, 10, 0, 14.5); k.closePath(); }, '#ffffff', '#c3ccd8', 1.8);
      const cap = '#8b6f52', capD = '#6f563d';
      figPath((k: Loose) => { k.moveTo(-37, -18); k.quadraticCurveTo(0, -27, 37, -18); k.quadraticCurveTo(0, -3, -37, -18); k.closePath(); }, capD, '#57422e');
      const crown = (k: Loose) => { k.moveTo(-44, -15); k.bezierCurveTo(-51, -48, -18, -55, 6, -53); k.bezierCurveTo(31, -51, 49, -41, 44, -15); k.bezierCurveTo(20, -24, -20, -24, -44, -15); k.closePath(); };
      figPath(crown, cap, '#57422e');
      figIn(crown, () => figPoly([18, -60, 52, -60, 52, -10, 28, -10], capD));
      figEll(-14, -43, 9, 2.8, figLight(cap, 0.22), null, -0.2); figEll(5, -52.5, 4.5, 2.2, capD);
    } },
  { name: '조깅', hy: -134, top: -102, sw: 55, skin: '#e9b58c', hair: '#4b3024', cloth: '#f25c6a', // 운동복: 묶은 머리와 머리띠, 트레이닝 재킷
    outfit(K: Loose) {
      const t = K.top;
      figIn(figTorso(K.sw, t), () => { figLine([-20, t + 6, -60, t + 25], '#ffffff', 3.6); figLine([-20, t + 13, -60, t + 32], '#ffffff', 3.6); figLine([20, t + 6, 60, t + 25], '#ffffff', 3.6); figLine([20, t + 13, 60, t + 32], '#ffffff', 3.6); });
      figRR(-18, t - 6, 36, 15, 6, figDark(K.cloth, 0.16), true); figLine([0, t + 9, 0, 18], '#ffffff', 2.6); figRR(-2.8, t + 9, 5.6, 9, 2.2, FIG.brandL, FIG.brandD, 1.2);
    },
    back(k: Loose) { k.moveTo(22, -40); k.bezierCurveTo(50, -60, 76, -36, 68, -6); k.bezierCurveTo(65, 6, 58, 13, 51, 15); k.bezierCurveTo(58, -2, 54, -20, 32, -26); k.closePath(); },
    front(k: Loose) { figCap(k, -46, 0, 42); k.lineTo(38, -8); k.quadraticCurveTo(34, -27, 0, -28); k.quadraticCurveTo(-34, -27, -38, -8); k.lineTo(-42, 0); k.closePath(); },
    hi: [-16, -38, 10, 3, -0.25], face: { lash: true },
    over() {
      const band = () => { fg.beginPath(); fg.moveTo(-40, -11); fg.bezierCurveTo(-32, -29, -14, -32, 0, -32); fg.bezierCurveTo(14, -32, 32, -29, 40, -11); fg.lineCap = 'butt'; fg.stroke(); };
      fg.strokeStyle = '#c3ccd8'; fg.lineWidth = 10; band(); fg.strokeStyle = '#ffffff'; fg.lineWidth = 7; band(); fg.strokeStyle = FIG.cherry; fg.lineWidth = 2; band();
      figEll(33, -35, 4.6, 4.6, FIG.brand, FIG.brandD);
    } },
  { name: '아이', hy: -84, top: -56, sw: 36, hs: 0.9, skin: '#fbd8b8', hair: '#3a2a22', cloth: '#8fcdf5', // 키 작은 아이: 노란 모자
    outfit(K: Loose) { const t = K.top; figEll(-9, t + 6, 11, 7, '#ffffff', '#d5dde6'); figEll(9, t + 6, 11, 7, '#ffffff', '#d5dde6'); figPoly([-8, t + 4, 0, t + 9, -8, t + 14], FIG.cherry); figPoly([8, t + 4, 0, t + 9, 8, t + 14], FIG.cherry); figEll(0, t + 9, 2.6, 2.6, FIG.cherryD); },
    front(k: Loose) { figCap(k, -46, 8, 43); k.lineTo(38, 8); k.quadraticCurveTo(39.5, -6, 33, -9); k.quadraticCurveTo(0, -15, -33, -9); k.quadraticCurveTo(-39.5, -6, -38, 8); k.lineTo(-43, 8); k.closePath(); },
    face: { ey: 10, my: 25, er: 1.16, ex: 15.5 },
    over() {
      const y = '#ffd23f', yD = '#eeb21c', yE = '#cf930e';
      figEll(0, -21, 49, 9, yD, yE);
      const crown = (k: Loose) => { k.moveTo(-42, -21); k.bezierCurveTo(-45, -64, 45, -64, 42, -21); k.closePath(); };
      figPath(crown, y, yE);
      figIn(crown, () => { figPoly([16, -70, 50, -70, 50, -18, 26, -18], yD); figRect(-50, -28, 100, 4.5, FIG.cherry); });
      figEll(-15, -42, 8, 2.8, '#fff0a8', null, -0.3); figEll(0, -53.5, 4.2, 2.4, yD, yE, 0, 1.2);
    } },
  { name: '외국인', hy: -136, top: -104, sw: 58, skin: '#fbdcc6', hair: '#f3cf63', cloth: '#6a97d6', // 금발과 수염, 청재킷
    outfit(K: Loose) {
      const t = K.top, l = figLight(K.cloth, 0.28);
      figPoly([-9, t + 2, 9, t + 2, 7, 18, -7, 18], '#ffffff'); figEll(0, t + 3, 17, 10, '#ffffff');
      figPoly([-16, t - 2, -35, t + 4, -25, t + 24, -8, t + 11], l, true, 1.5); figPoly([16, t - 2, 35, t + 4, 25, t + 24, 8, t + 11], l, true, 1.5);
      figEll(-13, t + 34, 2.4, 2.4, '#ffd766'); figEll(-13, t + 48, 2.4, 2.4, '#ffd766');
    },
    front(k: Loose) { figCap(k, -52, 0, 42); k.lineTo(38, -8); k.quadraticCurveTo(37, -22, 28, -26); k.quadraticCurveTo(12, -11, -10, -22); k.quadraticCurveTo(-25, -28, -37, -12); k.lineTo(-42, 0); k.closePath(); },
    hi: [-12, -41, 13, 3.6, -0.2], face: { eye: '#2a5a94', brow: '#c08f2a', my: 17, freckle: true },
    pre() { figPath((k: Loose) => { k.moveTo(-40, -4); k.bezierCurveTo(-43, 26, -24, 44, 0, 44); k.bezierCurveTo(24, 44, 43, 26, 40, -4); k.bezierCurveTo(36, 19, 18, 29.5, 0, 29.5); k.bezierCurveTo(-18, 29.5, -36, 19, -40, -4); k.closePath(); }, '#d9a441', '#b98426'); } },
  { name: '직장인', hy: -134, top: -102, sw: 54, skin: '#f6cba6', hair: '#4a3028', cloth: '#e8b54e', // 단발의 회사원: 카디건과 사원증
    outfit(K: Loose) {
      const t = K.top; figPoly([-15, t - 1, 15, t - 1, 9, 18, -9, 18], '#ffffff');
      figLine([-13, t + 1, 0, t + 31, 13, t + 1], FIG.mint, 3);
      figRR(-9.5, t + 30, 19, 23, 3.5, '#ffffff', '#c9d3df', 1.5); figRR(-6, t + 34, 7, 8, 1.6, '#9fb6cf'); figLine([3.5, t + 36, 6.5, t + 36], '#9aa5b4', 1.8); figLine([-5.5, t + 47, 6, t + 47], '#9aa5b4', 1.8);
    },
    back(k: Loose) { k.roundRect(-46, -44, 92, 81, [44, 44, 26, 26]); },
    front(k: Loose) { figCap(k, -48, 23, 44.5); k.quadraticCurveTo(42, 30, 37, 24); k.quadraticCurveTo(40, 6, 36, -10); k.quadraticCurveTo(30, -24, 14, -27); k.quadraticCurveTo(2, -10, -36, -8); k.quadraticCurveTo(-39, 8, -37, 24); k.quadraticCurveTo(-42, 30, -44.5, 23); k.closePath(); },
    hi: [-17, -38, 11, 3.2, -0.25], face: { lash: true }, over() { figRR(19, -24, 11, 4.4, 2, FIG.brand, FIG.brandD, 1.2); } },
];
CUSTOMER_NAMES.forEach((_, i) => { CUSTOMER_NAMES[i] = FIG_PEOPLE[i].name; }); // 점검 화면의 이름표를 새 손님에 맞춘다
export function drawCustomer(kind: Loose, x: number, y: number, mood: Loose, s = 1) { // 발밑이 (x, y), 카운터가 아래를 가린다
  const im = pic(PEOPLE[kind % PEOPLE.length]);
  if (im) { // 일러스트가 지정돼 있으면 그것을 쓴다
    drawPic(im, x, y - 104 * s, 150 * s);
    const fm = mood === 'angry' ? pic('angry_face') : mood === 'happy' ? pic('grinning_face_with_smiling_eyes') : null;
    if (fm) drawPic(fm, x + 54 * s, y - 160 * s, 42 * s);
    return;
  }
  const ki = ((Math.floor(kind) % 10) + 10) % 10, K = FIG_PEOPLE[ki], prev = G.figS; G.figS = s;
  figCached('customer:' + ki + mood, [-84, -216, 84, 22], x, y, s, () => {
    const torso = figTorso(K.sw, K.top), cD = figDark(K.cloth, 0.15), skD = figDark(K.skin, 0.12), skE = figDark(K.skin, 0.3), hE = figEdge(K.hair);
    if (K.behind) K.behind(K);
    figPath(torso, K.cloth);
    figIn(torso, () => { figRect(K.sw - 15, K.top, 16, 140, cD); figEll(0, K.top + 4, 33, 13, cD); });
    figPath(torso, null, figEdge(K.cloth));
    K.outfit(K);
    fg.save(); fg.translate(0, K.hy); if (K.hs) fg.scale(K.hs, K.hs);
    if (K.back) figPath(K.back, K.hair, hE);
    figEll(-40, 5, 7, 9, K.skin, skE); figEll(40, 5, 7, 9, K.skin, skE); figEll(-40.5, 5.5, 3.2, 5, skD); figEll(40.5, 5.5, 3.2, 5, skD);
    figPath(FIG_HEAD, K.skin, skE);
    if (K.pre) K.pre(K);
    figIn(FIG_HEAD, () => { fg.translate(0, 4.5); figPath(K.front, skD); }); // 머리카락이 이마에 드리운 그늘
    if (K.union) figUnion(K.front, K.hair, hE); else figPath(K.front, K.hair, hE);
    if (K.curls) for (let i = 0; i < 9; i++) { const a = Math.PI * (1.04 + i * 0.115); fg.beginPath(); fg.arc(Math.cos(a) * 36 + 1, Math.sin(a) * 36 + 1, 7, 0.15 * Math.PI, 0.95 * Math.PI); fg.strokeStyle = '#c3ccd8'; fg.lineWidth = 2; fg.lineCap = 'round'; fg.stroke(); }
    if (K.hi) figEll(K.hi[0], K.hi[1], K.hi[2], K.hi[3], figLight(K.hair, 0.24), null, K.hi[4]);
    figFace(mood, K.face);
    if (K.over) K.over(K, mood);
    if (mood === 'angry') figAnger(44, -50);
    fg.restore();
  });
  G.figS = prev;
}

// ---- 매장 벽 ----------------------------------------------------------------------------------
// 근무조마다: 하늘(한 가지 색), 먼 건물, 가까운 건물, 건물 창, 구름, 벽, 타일
const FIG_SKY: Record<string, Loose> = {
  morning: { sky: '#cfeeff', far: '#b1daf1', near: '#8fc4e4', win: '#b9def4', cloud: '#ffffff', sun: '#fff3b8', wall: '#fff5e0', trim: '#f6e3bf' },
  day: { sky: '#8fd4ff', far: '#77c1f1', near: '#58a8e0', win: '#8ccbf3', cloud: '#ffffff', wall: '#fff3dc', trim: '#f4dfb8' },
  sunset: { sky: '#ffb47c', far: '#f48f6e', near: '#c9605f', win: '#ffd08a', cloud: '#ffd2a6', sun: '#fff0b0', wall: '#ffecd6', trim: '#f4d3ac' },
  night: { sky: '#243d6b', far: '#2f4d80', near: '#18294a', win: '#ffd766', moon: '#fff3c4', wall: '#f1e8d8', trim: '#dfd2ba' },
};
const FIG_FAR = [[18, 58, 70], [84, 40, 96], [132, 72, 58], [226, 46, 104], [280, 62, 76], [352, 44, 62], [404, 54, 88]];                                                                  // 먼 건물: x, 폭, 높이
const FIG_NEAR = [[-6, 62, 46], [60, 70, 70], [136, 44, 52], [188, 82, 84], [274, 54, 44], [334, 72, 64], [412, 50, 92], [468, 68, 50], [542, 82, 74], [630, 58, 56], [692, 60, 68]]; // 가까운 건물
// 비 오는 날의 창밖: 같은 네 시간대에서 해와 달을 빼고 잿빛으로 가라앉힌다. drop = 빗줄기의 색
const FIG_RAIN: Record<string, Loose> = {
  morning: { sky: '#c2cfd8', far: '#abbbc6', near: '#8fa3b1', win: '#e6e6cf', cloud: '#d8e1e7', drop: '#ffffff' },
  day: { sky: '#a7bac7', far: '#90a6b5', near: '#718999', win: '#ece4bd', cloud: '#c3d0d9', drop: '#f3f9fc' },
  sunset: { sky: '#cbb39c', far: '#ad9583', near: '#80705f', win: '#ffd08a', cloud: '#dccab8', drop: '#fff6ea' },
  night: { sky: '#1f3048', far: '#2b3e57', near: '#142335', win: '#ffd766', cloud: '#34485f', drop: '#a9bfd6' },
};
function figCloud(x: number, y: number, k: Loose, c: Loose) { figEll(x, y, 30 * k, 9 * k, c); figEll(x - 10 * k, y - 6 * k, 13 * k, 9 * k, c); figEll(x + 8 * k, y - 9 * k, 15 * k, 11 * k, c); }
function figMenuBoards(y0: number) { // 메뉴판: 창 위에 길게 한 장만 건다. 음식 그림 넷뿐이고 글줄 장식은 없다 (주문이 들어오면 주문표가 그 앞에 걸린다)
  const by = y0 + 18, prev = G.figS;
  figRR(20, by, 680, 74, 10, '#253349');
  G.figS = 0.56; ['burger', 'fries', 'drink', 'cone'].forEach((id, i) => figAt(96 + i * 176, by + 38 + (id === 'cone' ? 2 : 0), 0.56, FIG_ITEMS[id])); G.figS = prev;
}
function figStoreOut(key: Loose, y0: number, rain: boolean) { // 창밖에서 움직이지 않는 것: 해와 달(비 오는 날은 낮게 깔린 구름), 먼 언덕과 탑, 건물 두 겹
  const S = (rain ? FIG_RAIN : FIG_SKY)[key], wx = 28, ww = W - 56, wy = y0 + 108, wh = 152, base = wy + wh;
  if (rain) {
    for (const [x, y, k] of [[70, 20, 1.9], [196, 10, 2.2], [330, 24, 1.8], [458, 12, 2.3], [590, 22, 2], [690, 12, 1.7]]) figCloud(x, wy + y, k, S.cloud);
  } else if (key === 'night') {
    for (let i = 0; i < 16; i++) figRect(wx + 14 + (i * 97) % (ww - 28), wy + 8 + (i * 23) % 50, i % 3 ? 2 : 3, i % 3 ? 2 : 3, '#dbe7ff');
    figEll(606, wy + 32, 15, 15, S.moon); figEll(613, wy + 27, 13, 13, S.sky);
  } else if (key === 'sunset') {
    figEll(168, base - 64, 32, 32, S.sun);
    figRR(250, wy + 22, 150, 7, 3.5, S.cloud); figRR(310, wy + 36, 96, 6, 3, S.cloud); figRR(520, wy + 16, 110, 6, 3, S.cloud);
  } else if (S.sun) figEll(596, wy + 36, 20, 20, S.sun);
  fg.fillStyle = S.far;
  fg.beginPath(); fg.moveTo(430, base); fg.quadraticCurveTo(572, base - 170, 760, base - 30); fg.lineTo(760, base); fg.closePath(); fg.fill();
  fg.fillRect(583, base - 132, 4, 44); fg.beginPath(); fg.roundRect(577, base - 122, 16, 9, 3); fg.fill(); fg.fillRect(584.2, base - 146, 1.6, 16);
  for (const [bx, bw, bh] of FIG_FAR) fg.fillRect(bx, base - bh, bw, bh);
  FIG_NEAR.forEach(([bx, bw, bh], i) => {
    fg.fillStyle = S.near; fg.fillRect(bx, base - bh, bw, bh);
    if (i % 3 === 0) fg.fillRect(bx + 8, base - bh - 8, 14, 8); else if (i % 3 === 1) fg.fillRect(bx + bw - 12, base - bh - 14, 2, 14); // 옥상 물탱크, 안테나
    fg.fillStyle = S.win;
    const cols = Math.floor((bw - 10) / 13), rows = Math.floor((bh - 8) / 15);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if ((i * 7 + r * 3 + c * 5) % (key === 'night' ? 3 : 2) === 0) fg.fillRect(bx + 8 + c * 13, base - bh + 8 + r * 15, 6, 8);
  });
  figAlpha(0.13, () => { for (let px = wx; px < wx + ww; px += 176) figPoly([px + 44, wy, px + 72, wy, px + 22, base, px - 6, base], '#ffffff'); }); // 유리의 비침
  figRect(wx, wy, ww, 5, 'rgba(29,42,60,0.10)');
}
function figStoreIn(key: Loose, y0: number, y1: number) { // 매장 안에서 움직이지 않는 것: 벽, 창틀, 타일, 조명. 창 자리는 비워 둔다
  const S = FIG_SKY[key], wx = 28, ww = W - 56, wy = y0 + 108, wh = 152, base = wy + wh, sy = base + 18;
  // 벽: 창 둘레만 칠한다
  figRect(0, y0, W, wy - y0, S.wall); figRect(0, base, W, y1 - base, S.wall); figRect(0, wy, wx, wh, S.wall); figRect(wx + ww, wy, W - wx - ww, wh, S.wall);
  // 창틀과 창살, 창턱
  figRR(wx - 4.5, wy - 4.5, ww + 9, wh + 9, 8, null, '#ffffff', 9); figRR(wx - 9, wy - 9, ww + 18, wh + 18, 12, null, '#e3d6bf', 1.5);
  for (const mx of [184, 360, 536]) { figRect(mx - 4, wy, 8, wh, '#ffffff'); figRect(mx + 2.5, wy, 1.5, wh, '#e3d6bf'); }
  figRR(wx - 16, base + 6, ww + 32, 11, 4, '#fffaf0', '#e3d6bf', 1.5);
  // 벽 아래 타일 한 줄
  figRect(0, sy, W, y1 - sy, S.trim);
  for (let i = 0; i < 18; i++) figRR(i * 40 + 1.5, sy + 3, 37, y1 - sy - 4, 4, i % 2 ? '#fffaf0' : FIG.brandL);
  // 펜던트 조명 셋: 켜진 전구는 단색 원 + 옅은 단색 원 한 겹
  const lit = key === 'night' || key === 'sunset';
  for (const lx of [184, 360, 536]) {
    const ly = y0 + 138;
    figRect(lx - 1, y0, 2, ly - y0 + 2, '#5b6475');
    figAlpha(lit ? 0.34 : 0.2, () => figEll(lx, ly + 30, 19, 17, '#fff1b8'));
    figEll(lx, ly + 28, 9, 8, '#fff8d6');
    figPath((k: Loose) => { k.moveTo(lx - 8, ly); k.lineTo(lx + 8, ly); k.bezierCurveTo(lx + 20, ly + 4, lx + 25, ly + 16, lx + 26, ly + 27); k.lineTo(lx - 26, ly + 27); k.bezierCurveTo(lx - 25, ly + 16, lx - 20, ly + 4, lx - 8, ly); k.closePath(); }, FIG.brand);
    figPath((k: Loose) => { k.moveTo(lx + 8, ly); k.bezierCurveTo(lx + 20, ly + 4, lx + 25, ly + 16, lx + 26, ly + 27); k.lineTo(lx + 11, ly + 27); k.bezierCurveTo(lx + 11, ly + 16, lx + 9, ly + 6, lx + 4, ly); k.closePath(); }, FIG.brandD);
    figEll(lx - 10, ly + 11, 3, 7, '#fff0b0', null, 0.5);
    figRR(lx - 27, ly + 25, 54, 5, 2.5, '#c98a00');
  }
}
function figRain(x0: number, y0: number, w: number, h: number, t: number, c: string) { // 빗줄기: 가늘고 짧은 선이 비스듬히 떨어진다. 자리와 빠르기는 순번으로 정해 난수를 쓰지 않는다
  figAlpha(0.6, () => {
    fg.strokeStyle = c; fg.lineWidth = 2; fg.lineCap = 'round'; fg.beginPath();
    for (let i = 0; i < tune.rainLines; i++) {
      const len = 13 + (i * 7) % 11, x = x0 + (i * 0.7549 % 1) * (w + 30), y = y0 - 24 + ((i * 0.5698 % 1) * (h + 48) + t * (250 + (i * 31) % 90)) % (h + 48); // 0.7549, 0.5698: 고르게 흩어지는 수열
      fg.moveTo(x, y); fg.lineTo(x - len * 0.22, y + len);
    }
    fg.stroke();
  });
}
/**
 * 매장 안쪽 벽: 메뉴판, 큰 창과 창밖, 벽 아래 타일, 펜던트 조명.
 * @param skyKey 시간대 (morning, day, sunset, night)
 * @param o rain = 비 오는 날의 창밖(잿빛 하늘과 빗줄기) · still = 빗줄기를 멈춘 채로 그린다 (움직임 줄이기)
 */
export function drawStore(skyKey: Loose, y0: number, y1: number, t: Loose, peak: Loose, o: { rain?: boolean; still?: boolean } = {}) {
  const key = FIG_SKY[skyKey] ? skyKey : 'day', rain = !!o.rain, S = (rain ? FIG_RAIN : FIG_SKY)[key], prev = G.figS, wx = 28, ww = W - 56, wy = y0 + 108; G.figS = 1;
  figRect(wx - 2, wy - 2, ww + 4, 156, S.sky); // 하늘: 한 가지 색
  if (rain) { // 창밖 → 빗줄기 → 매장 안: 창 밖으로 나간 빗줄기는 벽과 창틀이 가린다
    figCached('storeRain:' + key + ':' + y0, [wx - 2, wy - 2, wx + ww + 2, wy + 154], 0, 0, 1, () => figStoreOut(key, y0, true));
    figRain(wx, wy, ww, 152, o.still ? 0 : t, S.drop);
    figCached('storeIn:' + key + ':' + y0 + ':' + y1, [0, y0, W, y1], 0, 0, 1, () => figStoreIn(key, y0, y1));
  } else {
    if (key === 'day' || key === 'morning') { figCloud(wx + ((t * 6 + 90) % (ww + 200)) - 100, wy + 34, 1, S.cloud); figCloud(wx + ((t * 4 + 470) % (ww + 200)) - 100, wy + 58, 0.8, S.cloud); } // 흘러가는 구름 (창 밖으로 나간 부분은 벽이 가린다)
    figCached('store:' + key + ':' + y0 + ':' + y1, [0, y0, W, y1], 0, 0, 1, () => { figStoreOut(key, y0, false); figStoreIn(key, y0, y1); });
  }
  if (peak) figRect(0, y0, W, y1 - y0, `rgba(240,72,90,${0.06 + 0.05 * Math.sin(t * 6)})`); // 피크타임의 붉은 기운
  figCached('boards:' + y0, [0, y0 + 16, W, y0 + 94], 0, 0, 1, () => figMenuBoards(y0)); // 남색 판은 붉은 기운 위에 그린다 (섞이면 보랏빛이 돈다)
  G.figS = prev;
}

// ---- 버니와 작은 아이콘 -----------------------------------------------------------------------
export function drawBunny(x: number, y: number, s: Loose, rot = 0) { // 번 모양 토끼 '버니'
  const prev = G.figS; G.figS = s;
  const draw = () => {
    for (const q of [-1, 1]) { fg.save(); fg.translate(q * 14, -21); fg.rotate(q * 0.15); figEll(0, -16, 8.8, 23, '#fff7e8', '#dcc096'); figEll(0, -14, 4.2, 15, '#ffb0c2'); fg.restore(); } // 귀
    const dome = (k: Loose) => { k.moveTo(-40, 10); k.quadraticCurveTo(-40, 14.5, -35.5, 14.5); k.lineTo(35.5, 14.5); k.quadraticCurveTo(40, 14.5, 40, 10); k.bezierCurveTo(40, -17, 24, -27, 0, -27); k.bezierCurveTo(-24, -27, -40, -17, -40, 10); k.closePath(); };
    figPath(dome, FIG.bunD);
    figIn(dome, () => { figEll(-2, -8, 62, 19, FIG.bun); figEll(-16, -19.5, 12, 3.4, FIG.bunL, null, -0.26); });
    for (const [sx, sy, r] of [[-25, -11, -0.5], [5, -20, 0.2], [26, -10, 0.5]]) figEll(sx, sy, 3, 1.6, FIG.seed, null, r);
    figPath(dome, null, FIG.bunE);
    figRR(-39.5, 15.5, 79, 12.5, [3, 3, 7, 7], FIG.bunL, FIG.bunE); figRR(-37.5, 16.5, 75, 3, 1.5, FIG.bunIn);
    figEll(-22, 5, 5.4, 3.3, '#ff9db1'); figEll(22, 5, 5.4, 3.3, '#ff9db1');                                   // 볼
    figEll(-12, -2, 3.7, 4.9, FIG.ink); figEll(12, -2, 3.7, 4.9, FIG.ink); figEll(-10.8, -3.8, 1.4, 1.4, '#ffffff'); figEll(13.2, -3.8, 1.4, 1.4, '#ffffff'); // 눈
    fg.beginPath(); fg.moveTo(-5.4, 3.6); fg.quadraticCurveTo(-2.7, 8, 0, 4.4); fg.quadraticCurveTo(2.7, 8, 5.4, 3.6); fg.strokeStyle = FIG.ink; fg.lineWidth = 2.4; fg.lineCap = fg.lineJoin = 'round'; fg.stroke();
  };
  if (rot) figAt(x, y, s, draw, rot); else figCached('bunny', [-44, -64, 44, 32], x, y, s, draw);
  G.figS = prev;
}
export function drawStar(x: number, y: number, r: Loose, fill = C.sun, rot = 0) { // 모서리가 둥근 별: 한 가지 색의 납작한 면 (그늘, 윤, 테두리 없음)
  const p = (k: Loose) => { for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, q = (i % 2 ? 0.5 : 0.94) * r; k[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } k.closePath(); };
  const prev = G.figS; G.figS = 1;
  figPath(p, fill, fill, r * 0.18);
  G.figS = prev;
}
export function drawBolt(x: number, y: number, s: Loose, on: Loose) { // 체력 한 칸
  const im = pic('high_voltage'); if (im) { figAlpha(on ? 1 : 0.28, () => drawPic(im, x, y, 30 * s)); return; }
  const pts = [4, -16, -10, 2, -1, 2, -5, 16, 10, -3, 1, -3], prev = G.figS; G.figS = s;
  figAt(x, y, s, () => {
    if (!on) { figAlpha(0.5, () => figPoly(pts, '#a6afbf')); return; } // 쓴 칸: 흐린 회색 (밝은 바탕과 어두운 바탕 어디서나)
    figPoly(pts, FIG.brand, FIG.brand, 2.2); // 켜진 칸: 브랜드색 한 가지 (광택과 외곽선 없음)
  });
  G.figS = prev;
}
export function drawCoin(x: number, y: number, r: Loose) { // 동전: 아래 턱과 안쪽 면, 가게 표시
  const im = pic('coin'); if (im) { drawPic(im, x, y, r * 2.5); return; }
  const prev = G.figS; G.figS = 1;
  figEll(x, y + r * 0.1, r, r, '#c98a00');
  figEll(x, y - r * 0.05, r, r * 0.96, FIG.brand, '#c98a00', 0, Math.max(1.1, r * 0.08));
  figEll(x, y - r * 0.05, r * 0.72, r * 0.69, '#ffd95e', FIG.brandD, 0, Math.max(1.1, r * 0.09));
  figBunnyMark(x, y + r * 0.2, r / 17, FIG.brandD);
  figAlpha(0.8, () => { fg.beginPath(); fg.arc(x, y - r * 0.05, r * 0.86, Math.PI * 1.12, Math.PI * 1.42); fg.strokeStyle = '#ffffff'; fg.lineWidth = Math.max(1.2, r * 0.09); fg.lineCap = 'round'; fg.stroke(); });
  G.figS = prev;
}
export function drawHeart(x: number, y: number, s: Loose, c = C.pink) {
  const im = pic('sparkling_heart'); if (im) { drawPic(im, x, y, 34 * s); return; }
  const prev = G.figS; G.figS = s;
  figAt(x, y, s, () => {
    const p = (k: Loose) => { k.moveTo(0, 12.5); k.bezierCurveTo(-23, -4, -12.5, -20.5, 0, -8.5); k.bezierCurveTo(12.5, -20.5, 23, -4, 0, 12.5); k.closePath(); };
    fg.beginPath(); p(fg); fg.fillStyle = fg.strokeStyle = c; fg.lineWidth = 2; fg.lineJoin = 'round'; fg.fill(); fg.stroke(); // 한 가지 색의 납작한 하트 (그늘과 윤 없음: uiIcon 의 하트와 같은 모양새)
  });
  G.figS = prev;
}

// ---- 크루 임시 흉상 (스탠딩 그림이 없을 때) ----------------------------------------------------
export function drawCrewBust(id: string, cx: number, cy: number, s: Loose, f = 'neutral') {
  const L = CREW_LOOK[id] || CREW_LOOK.seongdo, sk = L.skin || C.skin, sw = L.sw, hw = L.hw, skD = figDark(sk, 0.16), skE = figDark(sk, 0.3), hE = figEdge(L.hair), prev = G.figS; G.figS = s;
  figCached('crew:' + id + ':' + f, [-sw - 6, -196, sw + 6, 154], cx, cy, s, () => {
    const sh = [-sw, 150, -sw + 14, 62, -44, 34, 44, 34, sw - 14, 62, sw, 150], shP = (k: Loose) => { k.moveTo(sh[0], sh[1]); for (let i = 2; i < sh.length; i += 2) k.lineTo(sh[i], sh[i + 1]); k.closePath(); };
    if (L.top === 'uniform') {
      figPath(shP, FIG.brand); figIn(shP, () => figPoly([sw - 34, 30, sw + 4, 30, sw + 4, 152, sw - 46, 152], FIG.brandD)); figPath(shP, null, '#c98a00');
      figPoly([-44, 34, 0, 78, 44, 34, 30, 28, 0, 54, -30, 28], FIG.cherry, FIG.cherryD, 1.6);
      figRR(46, 84, 54, 26, 6, '#ffffff', '#d9cdb8', 1.6); figEll(58, 97, 5, 5, FIG.bun);
    } else if (L.top === 'jacket') { // 검은 나시 위에 가죽 재킷
      figPath(shP, sk, skE); figPoly([-46, 150, -40, 50, 0, 80, 40, 50, 46, 150], '#24282e');
      figPoly([-sw, 150, -sw + 14, 62, -44, 34, -34, 150], '#3a4048', '#24282e'); figPoly([sw, 150, sw - 14, 62, 44, 34, 34, 150], '#3a4048', '#24282e');
      figLine([-40, 60, -36, 150], '#b9c4d1', 2.4); figLine([40, 60, 36, 150], '#b9c4d1', 2.4);
    } else { // 흰 나시
      figPath(shP, sk, skE); figPoly([-56, 150, -42, 50, -24, 42, 0, 72, 24, 42, 42, 50, 56, 150], '#ffffff', '#d5dbe3', 1.6);
      figLine([-sw + 30, 96, -sw + 52, 118], skD, 3); // 흉터
    }
    figRR(-26, -8, 52, 50, 10, skD); // 목
    figEll(-hw - 2, -62, 10, 18, sk, skE); figEll(hw + 2, -62, 10, 18, sk, skE);
    figRR(-hw, -134, hw * 2, 140, 46, sk, skE);
    if (L.beard) figIn((k: Loose) => k.roundRect(-hw, -134, hw * 2, 140, 46), () => figAlpha(0.45, () => figEll(0, 4, hw + 4, 46, '#6f4628'))); // 까칠한 수염
    figPoly(L.hairPts, L.hair, hE);
    figEll(-20, -144, 15, 3.6, figLight(L.hair, 0.16), null, -0.2);
    if (L.streak) { figLine([-30, -150, -8, -134], '#cfd4da', 4); figLine([8, -160, 30, -140], '#cfd4da', 4); }
    // 눈썹
    const by = f === 'surprised' ? -98 : -88, tilt = L.sharp || L.flat ? 2 : -3, bw = Math.max(4, L.brow - 1.5);
    figLine([-44, by - (L.sharp ? 4 : 0), -15, by + tilt], FIG.ink, bw); figLine([44, by - (L.sharp ? 4 : 0), 15, by + tilt], FIG.ink, bw);
    // 눈
    if (f === 'smile' && L.smiley) {
      for (const q of [-29, 29]) { fg.beginPath(); fg.arc(q, -64, 11, Math.PI + 0.2, -0.2); fg.strokeStyle = FIG.ink; fg.lineWidth = 4; fg.lineCap = 'round'; fg.stroke(); }
    } else {
      const ry = f === 'surprised' ? 11 : L.flat || L.sharp ? 6.5 : 9, dx = f === 'shy' ? 5 : 0;
      for (const q of [-29, 29]) {
        figEll(q, -66, 11, ry, '#ffffff'); figEll(q + dx, -66, 5.4, Math.min(ry - 0.6, 6.4), L.eye); figEll(q + dx + 1.8, -68.4, 1.7, 1.7, '#ffffff');
        fg.beginPath(); fg.ellipse(q, -66, 11, ry, 0, Math.PI * 1.04, Math.PI * 1.96); fg.strokeStyle = FIG.ink; fg.lineWidth = 3; fg.lineCap = 'round'; fg.stroke(); // 윗눈꺼풀
      }
    }
    if (L.aged) { figLine([-46, -52, -40, -48], skD, 2); figLine([46, -52, 40, -48], skD, 2); }
    if (f === 'shy') { for (let i = 0; i < 3; i++) { figLine([-50 + i * 8, -40, -54 + i * 8, -30], FIG.blush, 2.6); figLine([34 + i * 8, -40, 30 + i * 8, -30], FIG.blush, 2.6); } }
    figLine([0, -56, -5, -36], skD, 3.4); // 코
    fg.beginPath(); // 입
    if (f === 'smile') { if (L.sharp) { fg.moveTo(-14, -18); fg.quadraticCurveTo(4, -8, 18, -24); } else fg.arc(0, -24, L.flat ? 9 : 18, 0.15, Math.PI - 0.15); }
    else if (f === 'surprised') fg.ellipse(0, -14, 8, 9, 0, 0, Math.PI * 2);
    else if (f === 'shy') { fg.moveTo(-10, -16); fg.quadraticCurveTo(0, -9, 10, -16); }
    else if (L.flat) { fg.moveTo(-12, -14); fg.lineTo(12, -14); }
    else if (L.sharp) { fg.moveTo(-12, -14); fg.quadraticCurveTo(2, -10, 14, -18); }
    else fg.arc(0, -20, 12, 0.3, Math.PI - 0.3);
    fg.strokeStyle = FIG.ink; fg.lineWidth = 3.8; fg.lineCap = 'round'; fg.stroke();
  });
  G.figS = prev;
}
