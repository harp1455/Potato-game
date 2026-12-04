import { STORY } from '../content/index';
import { tune } from '../config';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { W } from '../core/env';
import { ctx } from '../core/screen';
import { ART } from '../assets/art';
import { getImg } from '../assets/images';
import { C, UI, clamp, easeOut, fillRect, lerp, luma, panel, setFont, shade, text, uiIcon } from './art';
import { drawBolt, drawCrewBust } from './figures';
import { press, zone } from '../input/input';
import { fxClock } from './fx';
// 표정 이름: neutral, smile, shy, surprised, flustered, happy, work, annoyed, angry, tears, scorn. 없는 표정은 가까운 것으로 대신한다.
const FACE_ALIAS: Record<string, string> = { surprised: 'flustered', flustered: 'surprised', happy: 'smile', work: 'neutral', annoyed: 'angry', angry: 'annoyed', tears: 'shy', scorn: 'annoyed' };
const BUST_FACE: Record<string, string> = { flustered: 'surprised', happy: 'smile', work: 'neutral', annoyed: 'neutral', angry: 'neutral', tears: 'shy', scorn: 'neutral' };
export function artKey(id: string, f: Loose) { const art = (ART && ART.crew[id]) || {}; return art[f] ? f : art[FACE_ALIAS[f]] ? FACE_ALIAS[f] : art.neutral ? 'neutral' : null; }
export function drawPortrait(id: string, f: Loose, x: number, y: number, w: number, h: number, cgId: Loose, o: Loose = {}) {
  const cr = STORY.crew[id], art = (ART && ART.crew[id]) || {}, key = artKey(id, f), cg = cgId && ART.cg[cgId];
  const im = getImg(cg || (key && art[key]));
  const F = !cg && key && ART.face && ART.face[id] && ART.face[id][key]; // 배경을 지운 스탠딩이면 얼굴 위치 [가운데 x, 가운데 y, 크기]
  // 그림 칸: 크루 색을 옅게 깐 단색 바탕 위에 그림을 얹고, 가는 선 하나로 마감한다 (흰 테 · 색 테 두 겹은 쓰지 않는다)
  panel(x, y, w, h, o.r || 16, shade(cr.color, 0.8), null, { shadow: o.shadow === undefined ? 6 : o.shadow });
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, o.r || 16); ctx.clip();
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
  ctx.beginPath(); ctx.roundRect(x, y, w, h, o.r || 16); ctx.strokeStyle = shade(cr.color, 0.55); ctx.lineWidth = 1.5; ctx.stroke();
  if (!im && !key && h > 300) text('임시 그림 · 이미지 슬롯', x + w - 16, y + 24, 20, C.ink2, 'right');
}

// drawChar(id, f, cx, bottom, size, alpha): 배경 없는 스탠딩을 틀 없이 그대로 세운다. size = 한 변 길이, bottom = 아래 끝. 바깥에서 건 투명도에 alpha 를 곱한다
export function drawChar(id: string, f: Loose, cx: number, bottom: Loose, size: number, alpha = 1) {
  const art = (ART && ART.crew[id]) || {}, key = artKey(id, f), im = key ? getImg(art[key]) : null, a0 = ctx.globalAlpha;
  ctx.globalAlpha = a0 * alpha;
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
export function drawChibi(id: string, cx: number, bottom: Loose, h: number) { // 2등신 작은 캐릭터. 없으면 얼굴 칸으로 대신한다
  const p = ART && ART.chibi && ART.chibi[id], im = getImg(p);
  if (im) { const w = h * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, cx - w / 2, bottom - h, w, h); }
  else if (!p) drawPortrait(id, 'work', cx - h * 0.5, bottom - h * 0.94, h, h * 0.94, null, { shadow: 0, r: 12 });
}

// ---- 버튼 ---------------------------------------------------------------------------------
// 눌리는 것은 전부 같은 규칙: 아래에 같은 색의 짙은 턱(6px)이 있고, 누르면 0.1초 동안 0.96배로 줄며 턱이 사라진다. 그 밖의 그림자는 없다.
export function pressOf(id: string) { return clamp((press[id] || 0) / tune.uiPress, 0, 1); }
// btn(id, x, y, w, h, c1, c2, draw, o): 직접 그리는 버튼. draw() 가 안쪽 내용을 그린다. c2 는 예전 호출용. o.r(18) · o.shadow(턱 높이, 기본 6, 0 이면 없음) · o.stroke, o.lw(테두리)
export function btn(id: string, x: number, y: number, w: number, h: number, c1: Loose, c2: Loose, draw: Loose, o: Loose = {}) {
  const p = pressOf(id), k = 1 - 0.04 * p, lip = o.shadow === undefined ? 6 : Math.min(6, o.shadow);
  ctx.save(); ctx.translate(x + w / 2, y + h / 2 + lip * p); ctx.scale(k, k); ctx.translate(-(x + w / 2), -(y + h / 2));
  panel(x, y, w, h, o.r || 18, c1, c2, { shadow: 0, lip: lip * (1 - p), lipColor: o.lipColor, stroke: o.stroke, lw: o.lw });
  if (draw) draw();
  ctx.restore();
  zone(id, x, y, w, h);
}
// labelBtn(id, x, y, w, h, label, c1, c2, size, white): 예전 이름의 글자 버튼. 글자는 외곽선 없이, 바탕이 밝으면 남색 · 어두우면 흰색. 새로 쓰는 코드는 uiBtn
function labelBtn(id: string, x: number, y: number, w: number, h: number, label: string, c1: Loose, c2: Loose, size = 30, white = true) {
  const fg = white && luma(c1) < 0.68 ? C.white : C.ink;
  btn(id, x, y, w, h, c1, c2, () => text(label, x + w / 2, y + h / 2 + 1, size, fg, 'center', true), { r: h / 2 });
}
// uiBtn(id, x, y, w, h, label, kind, o): 글자 버튼. kind = 'primary'(brand 바탕 남색 글자) | 'accent'(cherry 바탕 흰 글자) | 'ghost'(흰 바탕 가는 테두리) | 'pink' | 'mint' | 'dark'
//   o.size(글자 30. 낮은 버튼은 26) · o.icon(uiIcon 이름: 글자 왼쪽) · o.disabled(흐리게, 눌리지 않음) · o.r(기본 알약) · o.lip(턱 높이, 기본 6)
const BTN_KIND: Record<string, string[]> = {
  primary: [UI.brand, UI.brandD, UI.ink], accent: [UI.cherry, UI.cherryD, '#ffffff'], pink: [UI.pink, UI.pinkD, '#ffffff'],
  mint: [UI.mint, UI.mintD, '#ffffff'], dark: [UI.navy, '#0f1724', '#ffffff'], ghost: ['#ffffff', '#e0d6c4', UI.ink],
};
export function uiBtn(id: string, x: number, y: number, w: number, h: number, label: string, kind = 'primary', o: Loose = {}) {
  const K = BTN_KIND[kind] || BTN_KIND.primary, off = !!o.disabled, size = o.size || (h < 72 ? 26 : 30), lip = o.lip === undefined ? (h < 60 ? 4 : 6) : o.lip;
  const p = off ? 0 : pressOf(id), k = 1 - 0.04 * p, face = off ? '#efeae0' : K[0], fg = off ? UI.ink3 : K[2];
  ctx.save(); ctx.translate(x + w / 2, y + h / 2 + lip * p); ctx.scale(k, k); ctx.translate(-(x + w / 2), -(y + h / 2));
  panel(x, y, w, h, o.r === undefined ? h / 2 : o.r, face, null, { shadow: 0, lip: lip * (1 - p), lipColor: off ? '#e0d9cb' : K[1], stroke: kind === 'ghost' && !off ? UI.line : null, lw: 1.5, edge: false });
  setFont(size, true);
  const is = o.icon ? Math.round(size * 0.9) : 0, tw = ctx.measureText(label).width, x0 = x + w / 2 - (tw + (is ? is + 8 : 0)) / 2;
  if (is) uiIcon(o.icon, x0 + is / 2, y + h / 2, is, fg);
  text(label, x0 + (is ? is + 8 : 0), y + h / 2 + 1, size, fg, 'left', true);
  ctx.restore();
  if (!off) zone(id, x, y, w, h);
}
// stagger(i, gap, dur): 장면에 들어온 뒤 i 번째 요소의 등장 진행값 0~1 (state.sceneT 기준, 0.04초 간격, 0.22초 동안)
export function stagger(i: Loose, gap = tune.uiGap, dur = tune.uiIn) { return easeOut((G.state.sceneT - i * gap) / dur); }
// enter(p) … enterEnd(): 그 사이에 그린 것이 아래 16px 에서 올라오며 나타난다. p = 0~1 (stagger 의 값). 반드시 짝으로 쓴다
export function enter(p: Loose) { ctx.save(); ctx.translate(0, (1 - p) * 16); ctx.globalAlpha *= clamp(p, 0, 1); }
export function enterEnd() { ctx.restore(); }
// popScale(t, dur, amp): 강조 튐. t = 강조가 시작된 뒤 흐른 시간. 0.3초 동안 1 → 살짝 커졌다 → 1 인 배율을 돌려준다 (amp = 커지는 폭, 기본 0.12)
export function popScale(t: Loose, dur = 0.3, amp = 0.12) { return t < 0 || t >= dur ? 1 : 1 + amp * Math.sin(Math.PI * t / dur); }
// rollNum(id, target, dur): 숫자 굴림. 같은 id 로 매 프레임 부르면 target 이 바뀔 때마다 0.6초 동안 따라가는 값을 돌려준다. uiNum 과 같이 쓴다
const rolls: Record<string, Loose> = {};
export function rollNum(id: string, target: Loose, dur = 0.6) {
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
  text(title, 360, sub ? 56 : 72, 36, UI.ink, 'center', true);
  if (sub) text(sub, 360, 102, 22, UI.ink2, 'center');
  fillRect(0, 139, W, 1.5, UI.line);
  ctx.fillStyle = UI.brand; ctx.beginPath(); ctx.roundRect(332, 136, 56, 6, 3); ctx.fill(); // 가운데 짧은 브랜드색 표시
}
