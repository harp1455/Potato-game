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

/**
 * 뒤로 가기 한 번 (Escape, Android 뒤로 가기 버튼): 장면마다 한곳에서 처리한다.
 * 장면에 back() 이 있으면 그것을 부르고, 없으면 그 장면이 Escape 에 건 행동을 부른다. 처리했으면 true,
 * 이 장면에서는 뒤로 갈 곳이 없으면 false (시작 화면의 첫 화면처럼: 앱 껍데기가 앱을 뒤로 보내면 된다).
 * 예: platform/native.ts 의 backButton 에서 `if (!goBack()) App.minimizeApp()`.
 */
export function goBack(): boolean {
  const sc = scenes[G.scene];
  if (!sc) return false;
  if (typeof sc.back === 'function') return !!sc.back();
  const id = sc.keys && sc.keys.Escape;
  if (!id) return false;
  sc.act(id);
  return true;
}
