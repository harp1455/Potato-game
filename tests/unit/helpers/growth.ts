// 3단계 테스트가 같이 쓰는 것: 데이터(data/*.json), 크루 목록, 빈 저장, 모의 실행의 기본 인자.
import { CREW_SKILLS, DIFFICULTY, GROWTH, INCIDENTS, PROGRESSION, SHOP } from '../../../src/game/data';
import { blankGrowth } from '../../../src/game/progression';
import type { GrowthSave, IncidentDef, IncidentMemory } from '../../../src/game/growth-types';
import type { IncidentContext } from '../../../src/game/incidents';
import { designGrades } from '../../../tools/qa/growth-sim';
import type { SimOptions } from '../../../tools/qa/growth-sim';
import { tune } from './tune';

export { CREW_SKILLS, DIFFICULTY, GROWTH, INCIDENTS, PROGRESSION, SHOP, tune };
export const PARTNERS = Object.keys(CREW_SKILLS.partners), RIDERS = Object.keys(CREW_SKILLS.riders), CREW = [...PARTNERS, ...RIDERS];
/** 테스트의 바탕 시드 (어떤 값이든 같은 결과가 두 번 나오는지를 본다). */
export const SEED = 20261204;
/** 열릴 수 있는 메뉴·규칙 전부. */
export const ALL_OPEN = ['cone', 'double', 'custom', 'delivery'];

/** 새 게임의 성장 필드. */
export function fresh(over: Partial<GrowthSave> = {}): GrowthSave {
  return { ...blankGrowth(PROGRESSION, RIDERS, SEED), ...over };
}
/** 사건 정의를 id 로. */
export function inc(id: string): IncidentDef {
  const d = INCIDENTS.incidents.find(x => x.id === id);
  if (!d) throw new Error('no incident ' + id);
  return d;
}
/** 빈 기억에 몇 칸만 바꾼 것. */
export function mem(over: Partial<IncidentMemory> = {}): IncidentMemory {
  return { log: [], last: {}, lastCat: {}, count: {}, streak: 0, quiet: 0, queue: [], ...over };
}
/** 모든 메뉴가 열린 평범한 날의 사건 문맥 (3주차 화요일, 대헌의 날). */
export function ctxAt(totalDay: number, over: Partial<IncidentContext> = {}): IncidentContext {
  const weekDays = tune.weekDays;
  return { totalDay, week: Math.ceil(totalDay / weekDays), weekday: ((totalDay - 1) % weekDays) + 1, rank: 0, open: ALL_OPEN, season: true, rider: RIDERS[0], flags: {}, memory: mem(), ...over };
}
/** 모의 실행의 기본 인자: 설계 부록의 가정(등급, 파트너를 돌아가며). */
export function simOptions(over: Partial<SimOptions> = {}): SimOptions {
  return { weeks: 12, seed: 7, diff: 'normal', partner: 'rotate', grade: designGrades, spend: 'none', goals: true, choice: 'first', partners: PARTNERS, riders: RIDERS, tune, ...over };
}
