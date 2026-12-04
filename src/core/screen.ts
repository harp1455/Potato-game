// 캔버스와 화면 맞춤(fit), 이름 입력 칸의 자리
import { H, PIXEL, W } from './env';

// ---- Screen ---------------------------------------------------------------------------
export const canvas = document.getElementById('game') as HTMLCanvasElement;
export const ctx = canvas.getContext('2d')!;
export const nameInput = document.getElementById('nm') as HTMLInputElement;
function fit() {
  const k = Math.min(innerWidth / W, innerHeight / H);
  const s = PIXEL ? Math.max(1, Math.floor(k)) : k;
  const r = PIXEL ? 1 : s * (devicePixelRatio || 1);
  canvas.width = Math.round(W * r); canvas.height = Math.round(H * r);
  canvas.style.width = Math.round(W * s) + 'px'; canvas.style.height = Math.round(H * s) + 'px';
  const top = Math.max(0, Math.floor((innerHeight - H * s) / 2));
  canvas.style.marginTop = top + 'px';
  ctx.setTransform(r, 0, 0, r, 0, 0); ctx.imageSmoothingEnabled = !PIXEL;
  const left = (innerWidth - W * s) / 2;
  // 이름 입력 칸: 시작 화면이 그린 칸(190, 832, 340×72) 위에 정확히 겹친다. 칸의 모양은 캔버스가 그리고, 입력 칸은 글자만 얹는다
  const st = nameInput.style;
  st.left = (left + 190 * s) + 'px'; st.top = (top + 832 * s) + 'px';
  st.width = (340 * s) + 'px'; st.height = (72 * s) + 'px';
  st.fontSize = (30 * s) + 'px'; st.border = '0'; st.borderRadius = (20 * s) + 'px'; st.background = 'transparent'; st.color = '#1d2a3c';
}
addEventListener('resize', fit); fit();
