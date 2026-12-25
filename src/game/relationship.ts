// 관계 단계: 호감도가 문턱을 넘을 때마다 한 단계 오른다 (0 직장동료, 1 신뢰, 2 친근함, 3 호감)
// 문턱은 본편 진도와 맞물리게 잡는다: 한 사람과 날마다 일하면 신뢰 3일째, 친근함 6일째, 호감 11~12일째쯤 (design/gdd/relationships.md 3.1).
// 라이더는 하루걸러 만나므로 문턱에 relRiderMul 을 곱한다.

/** 관계 단계의 문턱 (data/config.json 의 rel1, rel2, rel3, relRiderMul). */
export interface RelTune { rel1: number; rel2: number; rel3: number; relRiderMul?: number }

/** 가장 깊은 관계 단계. */
export const REL_MAX = 3;

/** 그 크루의 문턱 셋. 라이더는 relRiderMul 을 곱해 반올림한다. */
export function relCuts(t: RelTune, rider: boolean): [number, number, number] {
  const m = rider ? t.relRiderMul ?? 1 : 1;
  return [Math.round(t.rel1 * m), Math.round(t.rel2 * m), Math.round(t.rel3 * m)];
}

/** 호감도에 맞는 관계 단계 (0~3). 문턱과 같으면 그 단계다. */
export function relIdx(aff: number, t: RelTune, rider = false): number {
  const [a, b, c] = relCuts(t, rider);
  return aff >= c ? 3 : aff >= b ? 2 : aff >= a ? 1 : 0;
}

/** 누가 더 가까운지 견줄 때의 값: 라이더는 문턱이 낮은 만큼(relRiderMul) 호감도를 키워 파트너와 같은 자로 잰다. */
export function closeness(aff: number, t: RelTune, rider = false): number { return aff / (rider ? t.relRiderMul || 1 : 1); }
