// 이미지 불러오기: 경로 하나에 Image 하나. 필요할 때 받고, 한동안 안 쓴 큰 그림은 풀어 준다.
// 주소(ART)는 빌드할 때 전부 정해지지만, 받아서 푸는 것은 getImg() 나 prefetch() 가 처음 찾을 때다.
// 그림이 언제 오는지는 보이는 것에만 닿는다: 게임 상태(G.state)는 읽지도 쓰지도 않는다.
import { tune } from '../config';
import type { Loose } from '../core/types';
import { invalidate } from '../core/screen';

interface Slot { ready: boolean; used: number; bytes: number; missed: boolean; shownAt: number }
/** 지금 쥐고 있는 이미지: 주소 -> Image (받는 중인 것도 들어 있다). */
export const imgs: Record<string, HTMLImageElement> = {};
const slots: Record<string, Slot> = {};
const now = () => performance.now();
let lastSweep = 0;

function load(path: string): Slot {
  const im = new Image(), s: Slot = { ready: false, used: now(), bytes: 0, missed: false, shownAt: -1e9 };
  const done = () => {
    if (imgs[path] !== im) return; // 그사이 풀어 준 그림
    s.ready = im.naturalWidth > 0; s.bytes = im.naturalWidth * im.naturalHeight * 4;
    if (s.ready && s.missed) s.shownAt = now(); // 빈 채로 한 번이라도 그려졌으면 부드럽게 나타난다
    invalidate();
  };
  im.decoding = 'async'; im.src = path; imgs[path] = im; slots[path] = s;
  if (im.decode) im.decode().then(done, () => { if (im.complete) done(); else { im.onload = done; im.onerror = done; } }); // 풀기까지 끝난 뒤에 쓴다: 처음 그릴 때 멈칫하지 않게
  else { im.onload = done; im.onerror = done; }
  return s;
}
/**
 * 그릴 수 있는 이미지를 돌려준다. 아직 안 왔으면 받기 시작하고 null (부르는 쪽은 자리표시를 그린다).
 * 예: const im = getImg(ART.bg.street); if (im) ctx.drawImage(im, 0, 0);
 */
export function getImg(path: Loose): HTMLImageElement | null {
  if (!path) return null;
  const s = slots[path] || load(path);
  s.used = now();
  if (s.ready) return imgs[path];
  s.missed = true;
  return null;
}
/**
 * 곧 쓸 그림을 미리 받아 둔다 (그리지는 않는다). 이미 있으면 '요즘 쓴 것'으로만 표시한다.
 * 예: prefetch(Object.values(ART.crew.minjun))
 */
export function prefetch(paths: Iterable<string | null | undefined>): void {
  const t = now();
  for (const p of paths) if (p) (slots[p] || load(p)).used = t;
}
/**
 * 방금 도착한 그림이 나타나는 정도 0~1: 빈 자리로 그려진 적이 있는 그림만 tune.imgFadeIn 초 동안 올라온다. 미리 받아 둔 그림은 언제나 1.
 * 예: ctx.globalAlpha = imgFade(path); ctx.drawImage(im, x, y);
 */
export function imgFade(path: Loose): number {
  const s = path && slots[path];
  if (!s || !s.ready) return 1;
  const d = tune.imgFadeIn * 1000, a = d > 0 ? (now() - s.shownAt) / d : 1;
  return a >= 1 ? 1 : a <= 0 ? 0 : a;
}
/**
 * 그 그림을 받는 중인가: 받기를 시작했고, 아직 오지도 실패하지도 않았다. 받는 동안 자리표시 그림 대신 빈 바탕을 깔 때 쓴다.
 * 예: if (imgLoading(ART.bg.street)) fillRect(0, 0, W, H, '#000');
 */
export function imgLoading(path: Loose): boolean {
  const s = path && slots[path];
  return !!s && !s.ready && !imgs[path].complete;
}
/** 받기를 시작한 그림 가운데 아직 안 온 것이 있는가 (불러오는 중 표시용). */
export function imagesPending(): boolean {
  for (const k in slots) if (!slots[k].ready && !imgs[k].complete) return true;
  return false;
}
/**
 * 풀어 쥔 그림이 tune.imgBudgetMB 를 넘으면, tune.imgIdleSec 초 넘게 안 쓴 것을 오래된 순서로 풀어 준다. 프레임마다 불러도 된다(2초에 한 번만 본다).
 * 다시 필요해지면 getImg() 가 다시 받는다 (파일은 브라우저 캐시에 있다).
 */
export function sweepImages(): void {
  const t = now();
  if (t - lastSweep < 2000) return;
  lastSweep = t;
  let total = 0;
  for (const k in slots) total += slots[k].bytes;
  const budget = tune.imgBudgetMB * 1048576;
  if (total <= budget) return;
  const idle = Object.keys(slots).filter(k => slots[k].ready && t - slots[k].used > tune.imgIdleSec * 1000).sort((a, b) => slots[a].used - slots[b].used);
  for (const k of idle) {
    if (total <= budget) break;
    total -= slots[k].bytes;
    imgs[k].src = ''; delete imgs[k]; delete slots[k];
  }
}
/** 점검용: 쥐고 있는 그림의 수와 풀린 크기(MB). */
export function imageStats(): { slots: number; ready: number; decodedMB: number } {
  let n = 0, ready = 0, bytes = 0;
  for (const k in slots) { n++; if (slots[k].ready) { ready++; bytes += slots[k].bytes; } }
  return { slots: n, ready, decodedMB: Math.round(bytes / 104857.6) / 10 };
}
