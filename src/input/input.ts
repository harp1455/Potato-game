import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { H, W } from '../core/env';
import { canvas, nameInput } from '../core/screen';
import { startAudio } from '../audio/sfx';
// 입력, 소리, 화면 효과, 저장, 관계와 날짜
// ---- Input ------------------------------------------------------------------------------
export const down: Set<string> = new Set(), hit: Set<string> = new Set();
export const pressed = (code: Loose) => hit.has(code);
export const taps: { x: number; y: number }[] = []; export const press: Record<string, number> = {}; // 버튼이 눌린 직후의 눌림 애니메이션 (초)
export function zone(id: string, x: number, y: number, w: number, h: number) { G.zones.push({ id, x, y, w, h, scene: G.scene }); G.zoneRects[id] = [x, y, w, h]; }
addEventListener('keydown', e => {
  startAudio();
  if (e.isComposing) return;
  if (e.target === nameInput && e.code !== 'Enter') return;
  if (!e.repeat) { down.add(e.code); hit.add(e.code); }
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => down.delete(e.code));
canvas.addEventListener('pointerdown', e => {
  startAudio();
  const r = canvas.getBoundingClientRect();
  taps.push({ x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H });
  e.preventDefault();
});
addEventListener('pointerdown', () => startAudio());
addEventListener('blur', () => down.clear());
