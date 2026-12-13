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
export function pickScene<T extends SceneGate>(pool: readonly T[] | null | undefined, k: number, seen: Readonly<Record<string, number>>, opts?: PickOpts<T>): T | null {
  let ok = (pool || []).filter(e => k >= (e.rel || 0) && (e.max === undefined || k <= e.max) && (!opts || !opts.test || opts.test(e)) && !(opts && opts.once && (seen[e.id] || 0) >= (opts.limit ? Math.max(1, opts.limit(e)) : 1)));
  if (!ok.length) return null;
  const gap = opts ? opts.gap : 0;
  if (opts && gap > 0) { // 재등장 간격 (4.7): 마지막으로 본 지 gap 근무일 안의 장면은 뺀다. 전부 간격 안이면 그때만 전부에서 고른다
    const at = (e: T) => opts.seenAt[e.id], fresh = ok.filter(e => at(e) === undefined || opts.today - at(e) >= gap);
    if (fresh.length) ok = fresh;
  }
  return ok.reduce((best, e) => {
    const a = seen[e.id] || 0, b = seen[best.id] || 0;
    if (a !== b) return a < b ? e : best;
    if ((e.rel || 0) !== (best.rel || 0)) return (e.rel || 0) > (best.rel || 0) ? e : best;
    if (opts && gap > 0) { const x = opts.seenAt[e.id] ?? -Infinity, y = opts.seenAt[best.id] ?? -Infinity; if (x < y) return e; } // 더 오래전에 본 것
    return best;
  });
}

/** 장면 고르기의 덧붙임 (4단계): 재등장 간격과 조건. gap 0 이면 3단계와 같은 결과. */
export interface PickOpts<T> {
  /** 장면 id -> 마지막으로 본 날 (totalDay). */
  seenAt: Readonly<Record<string, number>>;
  /** 오늘 (totalDay). */
  today: number;
  /** 재등장 간격 (근무일). 0 이면 쓰지 않는다. */
  gap: number;
  /** 장면마다 더 볼 조건 (when 등). */
  test?: (e: T) => boolean;
  /** 참이면 한 번 본 장면은 다시 고르지 않는다 (같은 대화가 반복되지 않게). 볼 것이 없으면 null. */
  once?: boolean;
  /** once 와 같이 쓴다: 그 장면을 몇 번까지 볼 수 있는가 (회차마다 줄이 달라지는 장면은 판 수만큼). 없으면 1. */
  limit?: (e: T) => number;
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
