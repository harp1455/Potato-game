// 캔버스와 화면 맞춤(fit), 이름 입력 칸의 자리, 글꼴 대입과 글자 폭의 캐시
// 캔버스는 화면 전체를 덮는다. 720×1280 무대는 안전 영역(노치, 홈 표시줄을 뺀 곳) 안에 맞춰 가운데 두고,
// 무대 밖에 남는 띠는 core/backdrop.ts 가 그 장면의 바탕으로 채운다. 무대 좌표계(W, H)는 그대로다.
import { tune } from '../config';
import { H, PIXEL, W } from './env';

// ---- Screen ---------------------------------------------------------------------------
export const canvas = document.getElementById('game') as HTMLCanvasElement;
export const ctx = canvas.getContext('2d')!;
export const nameInput = document.getElementById('nm') as HTMLInputElement;

/**
 * 무대가 화면에서 놓인 자리.
 * s: 무대 1칸의 CSS 픽셀 수 · r: 무대 1칸의 캔버스(백킹) 픽셀 수 · ox, oy: 무대 왼쪽 위의 CSS 좌표.
 * x0, y0, x1, y1: 화면 전체를 무대 좌표로 본 범위(무대 밖 띠까지). bleed: 무대 밖에 남는 띠가 있다.
 * epoch: fit() 이 돌 때마다 하나씩 오른다 (띠를 다시 칠해야 하는지 core/backdrop.ts 가 본다).
 */
export const view = { s: 1, r: 1, ox: 0, oy: 0, x0: 0, y0: 0, x1: W, y1: H, bleed: false, epoch: 0, hc: H };
// hc: 무대를 자를 때 쓰는 높이. 무대의 아래 끝을 캔버스 픽셀에 맞춰 내린 값이라(H 보다 1픽셀 미만 작다) 무대와 띠의 경계에 반쯤 칠해진 줄이 생기지 않는다.

/** 다시 그려야 하는가(dirty)와 지금까지 그린 프레임 수(n). 스텝이 돌지 않은 프레임은 dirty 일 때만 그린다. */
export const frame = { n: 0, dirty: true };
/** 스텝이 돌지 않아도 다음 프레임에 화면을 다시 그리게 한다 (크기 바뀜, 글꼴·그림 도착). */
export function invalidate(): void { frame.dirty = true; }

// 안전 영역: env(safe-area-inset-*) 는 CSS 에서만 읽힌다. 보이지 않는 칸의 padding 으로 받아 온다.
const probe = document.createElement('div');
probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;'
  + 'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
document.body.appendChild(probe);
function insets(): number[] { // [위, 오른쪽, 아래, 왼쪽] CSS px
  const cs = getComputedStyle(probe), n = (v: string) => Math.max(0, parseFloat(v) || 0);
  return [n(cs.paddingTop), n(cs.paddingRight), n(cs.paddingBottom), n(cs.paddingLeft)];
}

// ---- 글꼴 대입과 글자 폭 ------------------------------------------------------------------
// ctx.font 에 같은 값을 다시 넣지 않는다. save/restore 가 글꼴도 되돌리므로 같은 깊이의 값을 따로 기억한다.
// ctx.measureText 는 (글꼴, 문자열)마다 한 번만 실제로 잰다. 글꼴이 도착하면 fontsChanged() 가 비운다.
const proto = CanvasRenderingContext2D.prototype, fontProp = Object.getOwnPropertyDescriptor(proto, 'font');
const DEFAULT_FONT = '10px sans-serif';
let curFont = DEFAULT_FONT; const fontStack: string[] = [];
/** 점검용 셈: 실제로 ctx.font 에 넣은 횟수(fontSets)와 실제로 잰 횟수(measures). 걸러 낸 것은 세지 않는다. */
export const drawStats = { fontSets: 0, measures: 0 };
let widths = new Map<string, TextMetrics>(), widthsOld = new Map<string, TextMetrics>();
/** 글꼴이 새로 도착했다: 잰 폭과 줄바꿈 결과를 버리게 한다 (fontEpoch 가 하나 오른다). */
export function fontsChanged(): void { widths.clear(); widthsOld.clear(); fontEpoch++; invalidate(); }
/** 글꼴이 도착할 때마다 하나씩 오른다. 글자 폭에 기대는 캐시는 이 값이 바뀌면 비운다. */
export let fontEpoch = 0;
if (fontProp && fontProp.set && fontProp.get) {
  // 원래 동작은 부를 때마다 프로토타입에서 찾는다: 점검 스크립트가 프로토타입을 감싸 호출 수를 세어도 그대로 잡힌다
  Object.defineProperty(ctx, 'font', {
    configurable: true,
    get() { return Reflect.get(proto, 'font', ctx); },
    set(v: string) { if (v !== curFont) { curFont = v; drawStats.fontSets++; Reflect.set(proto, 'font', v, ctx); } },
  });
  ctx.save = () => { fontStack.push(curFont); proto.save.call(ctx); };
  ctx.restore = () => { if (fontStack.length) curFont = fontStack.pop()!; proto.restore.call(ctx); };
  ctx.measureText = (s: string) => {
    const key = curFont + '\n' + s;
    let m = widths.get(key);
    if (m) return m;
    m = widthsOld.get(key);
    if (!m) { m = proto.measureText.call(ctx, s); drawStats.measures++; }
    if (widths.size >= tune.measureCacheMax) { widthsOld = widths; widths = new Map(); } // 두 세대: 요즘 쓴 것만 남는다
    widths.set(key, m);
    return m;
  };
}
if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', fontsChanged);

function fit() {
  const vw = Math.max(1, innerWidth), vh = Math.max(1, innerHeight), [it, ir, ib, il] = insets();
  const aw = Math.max(1, vw - il - ir), ah = Math.max(1, vh - it - ib);
  const k = Math.min(aw / W, ah / H);
  const s = PIXEL ? Math.max(1, Math.floor(k)) : k;
  // 백킹 해상도: 기기 픽셀에 맞추되 무대 기준 tune.renderScaleMax 배를 넘지 않는다 (그리는 값은 픽셀 수에 비례한다)
  const r = PIXEL ? 1 : Math.max(1, Math.round(W * Math.min(s * (devicePixelRatio || 1), tune.renderScaleMax))) / W;
  const q = r / s; // CSS 1px 의 캔버스 픽셀 수
  const ox = Math.round((il + (aw - W * s) / 2) * q) / q, oy = Math.round((it + (ah - H * s) / 2) * q) / q; // 무대의 왼쪽 위가 캔버스 픽셀에 딱 맞게
  const cw = Math.max(1, Math.round(vw * q)), chh = Math.max(1, Math.round(vh * q));
  // 크기가 그대로면 다시 넣지 않는다: 넣으면 캔버스가 통째로 지워진다 (키보드가 뜰 때의 visualViewport resize, 180도 회전, 조정 패널)
  const resized = canvas.width !== cw || canvas.height !== chh;
  if (resized) { canvas.width = cw; canvas.height = chh; }
  view.epoch++; // 띠는 어느 쪽이든 다음 프레임에 다시 칠한다
  canvas.style.width = vw + 'px'; canvas.style.height = vh + 'px';
  view.s = s; view.r = r; view.ox = ox; view.oy = oy; view.hc = Math.floor(H * r + 1e-6) / r;
  view.x0 = -ox / s; view.y0 = -oy / s; view.x1 = (vw - ox) / s; view.y1 = (vh - oy) / s;
  const e = 0.5 / r;
  view.bleed = view.x0 < -e || view.y0 < -e || view.x1 > W + e || view.y1 > H + e;
  if (resized) { curFont = DEFAULT_FONT; fontStack.length = 0; } // 캔버스 크기를 바꾸면 그리기 상태가 처음으로 돌아간다
  ctx.setTransform(r, 0, 0, r, ox * q, oy * q); ctx.imageSmoothingEnabled = !PIXEL;
  // 이름 입력 칸: 시작 화면이 그린 칸(190, 832, 340×72) 위에 겹친다. 칸의 모양은 캔버스가 그리고, 입력 칸은 글자만 얹는다.
  // 양옆 버튼의 가장자리 탭이 입력 칸으로 넘어가지 않게 DOM 칸은 그린 칸보다 안쪽으로 둔다 (무대가 작게 보일수록 더 안쪽)
  const st = nameInput.style, inset = s < 0.4 ? 56 : 16;
  st.left = (ox + (190 + inset) * s) + 'px'; st.top = (oy + 832 * s) + 'px';
  st.width = ((340 - inset * 2) * s) + 'px'; st.height = (72 * s) + 'px';
  st.fontSize = (30 * s) + 'px'; st.border = '0'; st.borderRadius = (20 * s) + 'px'; st.background = 'transparent'; st.color = '#1d2a3c';
  invalidate();
}
/** 화면의 점(clientX, clientY)을 무대 좌표로. 무대 밖이면 0~W, 0~H 를 벗어난 값이 나온다. */
export function toStage(clientX: number, clientY: number): { x: number; y: number } {
  return { x: (clientX - view.ox) / view.s, y: (clientY - view.oy) / view.s };
}
/** 무대가 화면에서 차지하는 네모 (CSS px): 점검 스크립트가 무대 좌표를 화면 좌표로 바꿀 때 쓴다. */
export function stageRect(): { x: number; y: number; w: number; h: number } {
  return { x: view.ox, y: view.oy, w: W * view.s, h: H * view.s };
}
addEventListener('resize', fit); addEventListener('orientationchange', fit); addEventListener('tune', fit);
if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
// 안전 영역 값만 바뀌고 resize 는 오지 않는 경우: 재는 칸의 padding 이 바뀌면 다시 맞춘다
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => fit()).observe(probe, { box: 'border-box' });
fit();
