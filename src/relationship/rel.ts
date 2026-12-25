// 크루 목록과 관계 단계 계산
import { STORY } from '../content/index';
import { tune } from '../config';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import * as rules from '../game/relationship';
export const CREW_IDS = Object.keys(STORY.crew);
export const PARTNERS = CREW_IDS.filter(id => !STORY.crew[id].rider), RIDERS = CREW_IDS.filter(id => STORY.crew[id].rider); // 라이더는 파트너로 고르지 않는다
export function bm(id: string) { return !!(id && G.state.save.flags['banmal_' + id]); } // 그 크루와 말을 놓았는가

// ---- 관계, 평가, 날짜 ----------------------------------------------------------------------
/** 그 크루의 호감도가 aff 일 때의 관계 단계 (0~3). 라이더는 문턱이 낮다. 규칙은 game/relationship.ts. */
export function relIdx(aff: Loose, id: string) { return rules.relIdx(aff, tune as rules.RelTune, RIDERS.includes(id)); }
/** 그 크루의 문턱 셋 (관계 막대를 그릴 때). */
export function relCuts(id: string): [number, number, number] { return rules.relCuts(tune as rules.RelTune, RIDERS.includes(id)); }
/** 지금 저장에서 그 크루와의 관계 단계 (0~3). */
export function relStage(id: string) { return relIdx(G.state.save.aff[id], id); }
export function relOf(id: string) { return STORY.rel[relStage(id)]; }
/** 가까운 순서로 줄 세운 크루 (라이더의 낮은 문턱을 맞춰 견준다). aff 를 주면 그 호감도로 (저장 슬롯 카드). */
export function byCloseness(ids: string[], aff: Record<string, number> = G.state.save.aff): string[] {
  const v = (id: string) => rules.closeness(aff[id] || 0, tune as rules.RelTune, RIDERS.includes(id));
  return ids.slice().sort((a, b) => v(b) - v(a));
}
