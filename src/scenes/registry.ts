// 장면 목록과 새 판 시작(reset)
import { CONFIG } from '../config';
import { params } from '../hook';
import type { Scene } from '../core/types';
import { G } from '../core/globals';
import { newSave } from '../save/save';
import { startDay } from '../shop/day';
export function reset() {
  G.seed = Number(params.get('seed')) || CONFIG.seed;
  G.state = { t: 0, sceneT: 0, score: 0, gained: '', save: newSave('신입') };
  startDay('seongdo'); // ?scene=play 로 바로 열어도 근무가 돌아가게
}

export const scenes: Record<string, Scene> = {}; // 장면은 js/scenes-*.js 에서 하나씩 붙인다
