// 컷인: 파트너의 도움과 특기가 나가는 순간, 상반신이 1초쯤 화면을 가로지른다.
// 보이기만 한다: 누름 영역을 등록하지 않으므로 손을 막지 않고, 작업 구역(버거 조립대와 기계들)은 덮지 않는다.
import { tune } from '../config';
import type { Loose } from '../core/types';
import { W } from '../core/env';
import { ctx } from '../core/screen';
import { ART } from '../assets/art';
import { getImg } from '../assets/images';
import { calmFx } from '../settings/index';
import { UI, clamp, easeOut, lerp, rr } from './art';
import { drawCrewBust } from './figures';
import { MOTION, R } from './tokens';
import { artKey } from './widgets';

/** 지금 지나가는 컷인 하나. t0 = 시작한 때 (fxClock). */
export interface CutIn { who: string; face: string; t0: number }

/** 컷인이 끝나는 데 걸리는 시간 (초). 움직임 줄이기가 켜져 있으면 제자리에 잠깐 떠 있다 사라진다. */
export function cutInTime(): number { return calmFx() ? tune.cutinCalm : tune.cutinTime; }

/** 가로지르는 자리: p = 0~1. 오른쪽에서 빠르게 들어와 가운데에서 느려졌다가 왼쪽으로 빠진다. */
export function cutInX(p: number): number {
  const q = clamp(p, 0, 1), from = W + 170, a = 430, b = 300, to = -190;
  return q < 0.3 ? lerp(from, a, easeOut(q / 0.3)) : q < 0.68 ? lerp(a, b, (q - 0.3) / 0.38) : lerp(b, to, Math.pow((q - 0.68) / 0.32, 2));
}
/**
 * 컷인을 그린다. 상반신의 아래 끝은 bottom 에 맞고 키는 h 다.
 * @param age 시작한 뒤 지난 시간 (초)
 * @returns 아직 지나가는 중이면 true
 */
export function drawCutIn(c: CutIn, age: number, bottom: number, h: number): boolean {
  const calm = calmFx(), dur = cutInTime();
  if (age < 0 || age >= dur) return age < 0;
  const x = calm ? W / 2 : cutInX(age / dur), a0 = ctx.globalAlpha;
  ctx.globalAlpha = a0 * (calm ? Math.min(1, age / MOTION.base, (dur - age) / MOTION.base) : 1);
  if (!calm) [[0.3, 70], [0.48, 110], [0.66, 60]].forEach(([k, w]) => rr(x + h * 0.36, bottom - h * (1 - k), w, 10, R.pill, UI.brand, null)); // 지나온 쪽의 속도선 셋
  const art: Loose = (ART && ART.crew[c.who]) || {}, key = artKey(c.who, c.face), im = key ? getImg(art[key]) : null, F = key && ART.face && ART.face[c.who] && ART.face[c.who][key];
  ctx.save(); ctx.beginPath(); ctx.rect(-W, bottom - h - 40, W * 3, h + 40); ctx.clip(); // 아래는 작업 구역의 윗선에서 잘린다
  if (im && F) { // 배경을 지운 스탠딩: 머리부터 가슴까지가 h 에 들어오게 당긴다
    const k = h / (F[2] * im.naturalHeight * 1.95);
    ctx.drawImage(im, x - F[0] * im.naturalWidth * k, bottom - h - (F[1] - F[2] * 0.62) * im.naturalHeight * k, im.naturalWidth * k, im.naturalHeight * k);
  } else if (!key) drawCrewBust(c.who, x, bottom - h * 0.36, h / 300, c.face); // 스탠딩 그림이 없는 크루는 임시 흉상. 그림을 불러오는 중이면 속도선만 지나간다
  ctx.restore(); ctx.globalAlpha = a0;
  return true;
}
