// 관계 단계: 호감도가 문턱을 넘을 때마다 한 단계 오른다 (0 직장동료, 1 신뢰, 2 친근함, 3 호감)

/** 관계 단계의 문턱 (data/config.json 의 rel1, rel2, rel3). */
export interface RelTune { rel1: number; rel2: number; rel3: number }

/** 가장 깊은 관계 단계. */
export const REL_MAX = 3;

/** 호감도에 맞는 관계 단계 (0~3). 문턱과 같으면 그 단계다. */
export function relIdx(aff: number, t: RelTune): number {
  return aff >= t.rel3 ? 3 : aff >= t.rel2 ? 2 : aff >= t.rel1 ? 1 : 0;
}
