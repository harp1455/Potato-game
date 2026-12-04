// 이야기 고르기: 관계 단계와 본 횟수로 다음 장면을 정한다 (무작위가 없다)

/** 고르는 데 필요한 장면의 모양. */
export interface SceneGate {
  id: string;
  /** 이 관계 단계부터 나온다 (없으면 0). */
  rel?: number;
  /** 이 관계 단계까지만 나온다 (없으면 끝까지). */
  max?: number;
}

/**
 * 관계 단계에 맞는 장면 가운데 가장 덜 본 것. 같으면 더 깊은 단계의 것부터 (새로 열린 장면이 먼저 나온다),
 * 그것도 같으면 목록의 앞쪽.
 * @param k 지금 관계 단계
 * @param seen 장면 id -> 본 횟수
 */
export function pickScene<T extends SceneGate>(pool: readonly T[] | null | undefined, k: number, seen: Readonly<Record<string, number>>): T | null {
  const ok = (pool || []).filter(e => k >= (e.rel || 0) && (e.max === undefined || k <= e.max));
  if (!ok.length) return null;
  return ok.reduce((best, e) => { const a = seen[e.id] || 0, b = seen[best.id] || 0; return a < b || (a === b && (e.rel || 0) > (best.rel || 0)) ? e : best; });
}

/** 지금 볼 수 있는 다음 긴 이야기. 다 봤거나 관계가 모자라면 null. */
export function nextStory<T extends { rel?: number }>(events: readonly T[], seenCount: number, k: number): T | null {
  const ev = events[seenCount];
  return ev && k >= (ev.rel || 0) ? ev : null;
}

/** 다음 이야기가 있지만 관계가 모자라 잠긴 것. 없으면 null. */
export function lockedStory<T extends { rel?: number }>(events: readonly T[], seenCount: number, k: number): T | null {
  const ev = events[seenCount];
  return ev && !nextStory(events, seenCount, k) ? ev : null;
}
