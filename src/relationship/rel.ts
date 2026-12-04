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
/** 호감도에 맞는 관계 단계 (0~3). 규칙은 game/relationship.ts. */
export function relIdx(aff: Loose) { return rules.relIdx(aff, tune as rules.RelTune); }
export function relOf(id: string) { return STORY.rel[relIdx(G.state.save.aff[id])]; }
