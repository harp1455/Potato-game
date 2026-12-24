// 상태에 따라 달라지는 짧은 말 (근무 중 한마디, 라이더의 콜, 속마음): 어떤 판을 쓸지와, 같은 줄을 되풀이하지 않게 고르기.
// 순수 함수: 상태는 인자로 받는다. 게임 쪽 연결은 relationship/lines.ts. 설계: design/gdd/relationships.md 3.9.

/** 돌려 쓰는 줄: 한 줄이거나 목록. */
export type LineList = string | readonly string[];
/**
 * 사이에 따라 달라지는 줄. base 는 처음부터, r1~r3 은 그 관계 단계부터, dating 은 사귀는 동안, tense 는 다투는 동안.
 * 없는 판은 바로 아래 단계의 것을 쓴다. 다투는 동안에는 tense 만 쓴다: 없으면 말하지 않는다 (다툰 날에 다정한 말이 나오지 않게).
 */
export interface LineSet { base?: LineList; r1?: LineList; r2?: LineList; r3?: LineList; dating?: LineList; tense?: LineList }
/** 줄을 고를 때 보는 사이. */
export interface LineState { stage: number; dating: boolean; tense: boolean }

function listOf(x: LineList | undefined | null): readonly string[] { return x === undefined || x === null ? [] : typeof x === 'string' ? [x] : x; }

/** 친구로 정한 사이가 쓰는 가장 높은 단계: r3 은 설레는 줄이라 친구에게는 쓰지 않는다. */
export const FRIEND_STAGE = 2;
/** 줄을 고를 때 쓰는 단계: 친구로 정했으면 FRIEND_STAGE 까지, 아니면 관계 단계 그대로. */
export function lineStage(stage: number, route: string): number { return route === 'friend' ? Math.min(FRIEND_STAGE, stage) : stage; }

/** 지금 사이에 맞는 줄의 목록. 다투는 동안에는 tense 만, 아니면 연인 → 관계 단계 → 처음 순서로 찾는다. */
export function linePool(x: LineList | LineSet | null | undefined, st: LineState): readonly string[] {
  if (x === null || x === undefined) return [];
  if (typeof x === 'string' || Array.isArray(x)) return listOf(x as LineList);
  const s = x as LineSet;
  if (st.tense) return listOf(s.tense);
  const tries: (LineList | undefined)[] = [st.dating ? s.dating : undefined, st.stage >= 3 ? s.r3 : undefined, st.stage >= 2 ? s.r2 : undefined, st.stage >= 1 ? s.r1 : undefined, s.base];
  for (const t of tries) { const l = listOf(t); if (l.length) return l; }
  return [];
}

/**
 * 목록에서 다음 줄: 덜 쓴 줄부터, 같으면 start 자리에서 이어지는 순서. 모두 cap 번 썼으면 null (그때는 말하지 않는다).
 * @param used 줄 -> 오늘 쓴 횟수. 고른 줄의 횟수를 하나 올린다.
 * @example nextLine(['a', 'b'], {}, 1, 2)  // 'b'
 */
export function nextLine(pool: readonly string[], used: Record<string, number>, start: number, cap: number): string | null {
  const n = pool.length;
  let best: string | null = null;
  for (let i = 0; i < n; i++) {
    const s = pool[(((start + i) % n) + n) % n], k = used[s] || 0;
    if (k < cap && (best === null || k < (used[best] || 0))) best = s;
  }
  if (best !== null) used[best] = (used[best] || 0) + 1;
  return best;
}
