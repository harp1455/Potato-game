// 이미지 불러오기: 경로 하나에 Image 하나
import type { Loose } from '../core/types';
// 이미지, 스탠딩, 버튼, 장면 목록
// ---- 이미지 슬롯: config.js 의 ART 에 적힌 파일만 불러온다 -------------------------------
export const imgs: Record<string, HTMLImageElement> = {};
export function getImg(path: Loose) {
  if (!path) return null;
  if (!imgs[path]) { const im = new Image(); im.src = path; imgs[path] = im; }
  const im = imgs[path];
  return im.complete && im.naturalWidth ? im : null;
}
