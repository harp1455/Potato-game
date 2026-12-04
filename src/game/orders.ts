// 주문: 피크 구간, 주문 고르기(가중 뽑기), 기다려 주는 시간, 손님 간격

/** 피크가 시작하는 시각(초). */
export interface PeakTune { peak1Start: number; peak2Start: number }

/** 피크인가: 하루에 두 번, 시작 시각부터 peakLen 초 동안 (시작은 포함, 끝은 제외). */
export function inPeak(time: number, peakLen: number, t: PeakTune): boolean {
  return (time >= t.peak1Start && time < t.peak1Start + peakLen) || (time >= t.peak2Start && time < t.peak2Start + peakLen);
}

/** 뽑기 후보: [값, 가중치]. */
export type Weighted<T> = readonly [T, number];

/**
 * 가중 뽑기. 가중치에 비례해 하나를 고른다.
 * @param r 0 이상 1 미만의 난수
 */
export function pickWeighted<T>(pool: readonly Weighted<T>[], r: number): T {
  const total = pool.reduce((a, p) => a + p[1], 0);
  r *= total;
  for (const p of pool) { r -= p[1]; if (r < 0) return p[0]; }
  return pool[0][0];
}

/** 주문 종류의 가중치. */
export interface OrderTune { wBurger: number; wSet: number; wFries: number; wCone: number; wBurgerCone: number; wDouble: number; wDoubleSet: number; wSeason: number; wSeasonSet: number }

/** 지금 열린 메뉴. */
export interface MenuOpen { cone: boolean; double: boolean; season: boolean }

/** 손님이 고를 수 있는 주문 목록: 열린 메뉴만 들어간다. */
export function orderPool(open: MenuOpen, t: OrderTune): Weighted<string[]>[] {
  const pool: Weighted<string[]>[] = [[['burger'], t.wBurger], [['burger', 'fries', 'drink'], t.wSet], [['fries'], t.wFries]];
  if (open.cone) pool.push([['cone'], t.wCone], [['burger', 'cone'], t.wBurgerCone]);
  if (open.double) pool.push([['double'], t.wDouble], [['double', 'fries', 'drink'], t.wDoubleSet]);
  if (open.season) pool.push([['season'], t.wSeason], [['season', 'fries', 'drink'], t.wSeasonSet]);
  return pool;
}

/** 배달 주문 하나에 담기는 메뉴의 최대 수. */
export const DELIVERY_MAX_ITEMS = 4;

/** 기다려 주는 시간의 조정값. */
export interface PatienceTune { patienceCalm: number; patiencePeak: number; patienceDayDrop: number; patienceWeekDrop: number; patienceMin: number; deliveryPatience: number; riderPatienceMul: number }

/** 주문 하나의 사정. */
export interface PatienceCase {
  peak: boolean;
  day: number;
  week: number;
  /** 파트너의 특기 (없으면 1). */
  patienceMul?: number;
  delivery?: boolean;
  /** 배달을 더 오래 기다리게 해 주는 라이더인가. */
  riderBoost?: boolean;
  /** 첫날의 안내 주문: 두 배로 기다려 준다. */
  teach?: boolean;
}

/** 손님이 기다려 주는 시간(초): 날과 주가 지날수록 줄지만 patienceMin 아래로는 내려가지 않는다. */
export function patienceOf(c: PatienceCase, t: PatienceTune): number {
  let pat = (c.peak ? t.patiencePeak : t.patienceCalm) - t.patienceDayDrop * (c.day - 1) - t.patienceWeekDrop * (c.week - 1);
  pat = Math.max(t.patienceMin, pat) * (c.patienceMul || 1);
  if (c.delivery) pat *= t.deliveryPatience * (c.riderBoost ? t.riderPatienceMul : 1);
  if (c.teach) pat *= 2;
  return pat;
}

/** 손님 간격의 조정값. */
export interface SpawnTune { spawnCalm: number; spawnPeak: number; weekSpawnMul: number; weekSpawnFloor: number }

/** 다음 손님까지의 간격(초): 주가 지날수록 짧아지지만 weekSpawnFloor 배 아래로는 줄지 않는다. */
export function spawnGap(peak: boolean, week: number, t: SpawnTune): number {
  return (peak ? t.spawnPeak : t.spawnCalm) * Math.max(t.weekSpawnFloor, Math.pow(t.weekSpawnMul, week - 1));
}

/** 빨리 냈는가: 남은 인내가 fastFrac 이상이면 팁을 받는다. */
export function servedFast(pat: number, patMax: number, fastFrac: number): boolean {
  return pat / patMax >= fastFrac;
}
