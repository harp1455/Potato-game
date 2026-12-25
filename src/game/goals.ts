// 오늘의 목표: 후보 뽑기와 달성 판정 (설계 3.7). 못 해도 아무 일 없고, 해내면 보상을 받는다.
import { round100 } from './math';
import { hasUnlock } from './progression';
import type { Rng } from './rng';
import type { GoalDef, ProgressionData, ShiftLen } from './growth-types';

/** 목표를 뽑고 기준을 정할 때 보는 것. open 은 열린 메뉴·규칙 (cone, double, custom, delivery). */
export interface GoalContext { totalDay: number; week: number; len: ShiftLen; rank: number; open: readonly string[]; lastGoal: string | null }

/** 보상의 종류. */
export type RewardKind = 'wallet' | 'xp' | 'aff';
/** 그 목표의 보상 종류. */
export function rewardKind(g: GoalDef): RewardKind {
  return g.reward.wallet !== undefined ? 'wallet' : g.reward.xp ? 'xp' : 'aff';
}

/** 오늘 후보가 될 수 있는 목표: 조건(열린 메뉴, 재량)이 맞고 어제 고른 것이 아닌 것. */
export function eligibleGoals(data: ProgressionData['goals'], ctx: GoalContext, prog: ProgressionData): GoalDef[] {
  if (ctx.totalDay < data.fromDay) return [];
  return data.list.filter(g => g.id !== ctx.lastGoal && (!g.when || ((!g.when.open || ctx.open.includes(g.when.open)) && (!g.when.unlock || hasUnlock(ctx.rank, g.when.unlock, prog)))));
}

/** 오늘의 목표 후보 (최대 offer 개). 후보가 되는 한 보상 종류가 둘 이상 섞인다. 후보가 모자라면 있는 만큼만. */
export function rollGoals(data: ProgressionData['goals'], ctx: GoalContext, prog: ProgressionData, rng: Rng): string[] {
  const pool = eligibleGoals(data, ctx, prog), picked: GoalDef[] = [];
  while (picked.length < data.offer && pool.length) picked.push(pool.splice(Math.floor(rng.next() * pool.length), 1)[0]);
  if (picked.length > 1 && picked.every(g => rewardKind(g) === rewardKind(picked[0]))) {
    const other = pool.filter(g => rewardKind(g) !== rewardKind(picked[0]));
    if (other.length) picked[picked.length - 1] = other[Math.floor(rng.next() * other.length)];
  }
  return picked.map(g => g.id);
}

/** 그 목표의 오늘 기준값 (건수나 금액). '넘기지 않기' 형(클레임 0, 폐기 0)이면 그 상한. */
export function goalTarget(g: GoalDef, ctx: Pick<GoalContext, 'week' | 'len'>): number {
  if (g.max !== undefined) return g.max;
  const short = ctx.len === 'short';
  if (g.base !== undefined) {
    const full = Math.min(g.cap ?? Infinity, g.base + (g.perWeek || 0) * (ctx.week - 1));
    return round100(full * (short ? g.shortMul ?? 1 : 1));
  }
  return short && g.nShort !== undefined ? g.nShort : g.n || 0;
}

/** 하루 집계에서 목표가 읽는 값들. gradeIdx 는 D0 ~ S4. */
export interface GoalTally { fast: number; lost: number; wastes: number; perfects: number; gradeIdx: number; total: number; helped: number; riderPts: number; sold: Readonly<Record<string, number>>; promoSold: number; specialUsed: boolean }
/** 빈 집계. */
export function emptyGoalTally(): GoalTally {
  return { fast: 0, lost: 0, wastes: 0, perfects: 0, gradeIdx: 0, total: 0, helped: 0, riderPts: 0, sold: {}, promoSold: 0, specialUsed: false };
}

/** 그 목표가 보는 값. 'specialA' 는 특기를 쓰고 A 이상이면 1. 모르는 이름이면 0. */
export function goalStat(g: GoalDef, t: GoalTally, gradeA: number): number {
  const s = g.stat;
  if (s.startsWith('sold.')) return t.sold[s.slice(5)] || 0;
  if (s === 'specialA') return t.specialUsed && t.gradeIdx >= gradeA ? 1 : 0;
  if (s === 'fast' || s === 'lost' || s === 'wastes' || s === 'perfects' || s === 'gradeIdx' || s === 'total' || s === 'helped' || s === 'riderPts' || s === 'promoSold') return t[s];
  return 0;
}

/** 목표가 읽을 수 있는 집계 이름 (검사가 쓴다). */
export const GOAL_STATS = ['fast', 'lost', 'wastes', 'perfects', 'gradeIdx', 'total', 'helped', 'riderPts', 'promoSold', 'specialA'];

/**
 * 진행: 지금 값, 기준, 달성 여부. '넘기지 않기' 형은 지금 값이 상한 이하면 달성이다.
 * @param gradeA 등급 A 의 번호 (data/progression.json 의 gradePoints.A)
 */
export function goalProgress(g: GoalDef, t: GoalTally, ctx: Pick<GoalContext, 'week' | 'len'>, gradeA = 3): { now: number; need: number; done: boolean } {
  const now = goalStat(g, t, gradeA), need = goalTarget(g, ctx);
  return { now, need, done: g.max !== undefined ? now <= need : now >= need };
}

/** 목표의 보상: 재량 goalBoost 가 열린 직급이면 mul 배 (돈은 100원, 나머지는 1 단위로 올림). */
export function goalReward(g: GoalDef, rank: number, data: ProgressionData): GoalDef['reward'] {
  const mul = hasUnlock(rank, 'goalBoost', data) ? data.unlocks.goalBoost.mul || 1 : 1, r = g.reward;
  if (mul === 1) return r;
  return { ...r, ...(r.wallet ? { wallet: Math.ceil(r.wallet * mul / 100) * 100 } : {}), ...(r.xp ? { xp: { ...r.xp, n: Math.ceil(r.xp.n * mul) } } : {}), ...(r.aff ? { aff: { ...r.aff, n: Math.ceil(r.aff.n * mul) } } : {}) };
}
