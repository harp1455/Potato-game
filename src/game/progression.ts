// 직급과 승진 심사, 업무 숙련도(경험치·레벨·편의), 근무 길이, v4 저장의 환산 (설계 3.1, 3.2, 3.6, 4.2~4.4, 4.10).
import { clamp } from './math';
import { hash32 } from './rng';
import { STATION_IDS } from './growth-types';
import type { GrowthSave, MasteryData, PerkDef, ProgressionData, RankDef, ShiftDef, ShiftLen, StationId, UnlockId, XpMap } from './growth-types';

/** 일곱 구역이 모두 0 인 경험치. */
export function zeroXp(): XpMap {
  return { assemble: 0, grill: 0, fry: 0, drink: 0, cone: 0, service: 0, delivery: 0 };
}

/** 경험치에 맞는 레벨 (0 ~ maxLevel): levelXp 중 xp 이하인 것의 개수. */
export function levelOf(xp: number, levelXp: readonly number[]): number {
  let n = 0;
  for (const need of levelXp) if (xp >= need) n++;
  return n;
}

/** 다음 레벨까지: 지금 레벨, 이 레벨에서 쌓은 양, 이 레벨의 폭. 최고 레벨이면 need 0. */
export function levelProgress(xp: number, levelXp: readonly number[]): { level: number; into: number; need: number } {
  const level = levelOf(xp, levelXp), floor = level ? levelXp[level - 1] : 0;
  return { level, into: xp - floor, need: level < levelXp.length ? levelXp[level] - floor : 0 };
}

/** 일곱 구역 레벨의 합. */
export function masterySum(xp: XpMap, levelXp: readonly number[]): number {
  return STATION_IDS.reduce((a, s) => a + levelOf(xp[s] || 0, levelXp), 0);
}

/** 지금 쓸 수 있는 편의: 구역 → 편의 id 의 목록. */
export function perksOf(xp: XpMap, data: MasteryData): Record<StationId, string[]> {
  const out = {} as Record<StationId, string[]>;
  for (const s of STATION_IDS) {
    const lv = levelOf(xp[s] || 0, data.levelXp);
    out[s] = (data.perks[s] || []).filter(p => p.level <= lv).map(p => p.id);
  }
  return out;
}

/** 그 편의의 정의. 아직 그 레벨이 아니면 null. */
export function perkOf(xp: XpMap, station: StationId, perkId: string, data: MasteryData): PerkDef | null {
  const lv = levelOf(xp[station] || 0, data.levelXp);
  return (data.perks[station] || []).find(p => p.id === perkId && p.level <= lv) || null;
}

/** 그 편의를 가졌는가. */
export function hasPerk(xp: XpMap, station: StationId, perkId: string, data: MasteryData): boolean {
  return perkOf(xp, station, perkId, data) !== null;
}

/** 구역 → 행동 → 횟수. */
export type ActionCount = Partial<Record<StationId, Record<string, number>>>;
/** 하루의 행동 집계. shop/day.ts 가 영업 중에 센다. */
export interface XpTally {
  /** 내가 한 행동 (예: fry: { basket: 4, perfect: 2 }). */
  own: ActionCount;
  /** 파트너가 담당 작업으로 만든 것. */
  partner: ActionCount;
  /** 도움 게이지로 받은 것. */
  helped: ActionCount;
  /** 사건·목표가 준 경험치 (배율을 받지 않는다). */
  flat: Partial<XpMap>;
}
/** 빈 집계. */
export function emptyTally(): XpTally { return { own: {}, partner: {}, helped: {}, flat: {} }; }

/** 경험치의 사정: 궁합 구역(파트너+라이더), 파트너의 궁합 구역, 배율(난이도×주간 계획×수정자). */
export interface XpContext { synergy: readonly StationId[]; partnerSynergy?: readonly StationId[]; xpMul: number }

/**
 * 오늘 번 경험치: 구역 → 정수 (설계 4.2).
 * 내가 한 행동은 궁합 구역이면 synergyMul 배, 파트너가 만든 것은 그 파트너의 궁합 구역이면 그대로(아니면 watchRate), 도움으로 받은 것은 watchRate.
 */
export function dayXp(t: XpTally, ctx: XpContext, data: MasteryData): XpMap {
  const out = zeroXp(), ps = ctx.partnerSynergy || ctx.synergy;
  const sum = (m: Record<string, number> | undefined, table: Record<string, number>) => {
    let a = 0;
    if (m) for (const k of Object.keys(m)) a += (m[k] || 0) * (table[k] || 0);
    return a;
  };
  for (const s of STATION_IDS) {
    const table = data.xp[s] || {};
    const raw = sum(t.own[s], table) * (ctx.synergy.includes(s) ? data.synergyMul : 1)
      + sum(t.partner[s], table) * (ps.includes(s) ? 1 : data.watchRate)
      + sum(t.helped[s], table) * data.watchRate;
    out[s] = Math.round(raw * ctx.xpMul) + Math.round(t.flat[s] || 0);
  }
  return out;
}

/** 레벨이 오른 것 하나. perk 는 그 레벨에서 열린 편의. */
export interface LevelUp { station: StationId; level: number; perk: PerkDef | null }

/** 경험치를 더한다. 오른 레벨과 바로 지갑에 들어갈 돈(레벨 축하금 + 넘친 경험치의 숙련 수당)을 같이 돌려준다. */
export function addXp(xp: XpMap, gain: Partial<XpMap>, data: ProgressionData): { xp: XpMap; levelUps: LevelUp[]; bonus: number } {
  const m = data.mastery, top = m.levelXp[m.levelXp.length - 1] ?? 0;
  const out = { ...zeroXp(), ...xp }, levelUps: LevelUp[] = [];
  let bonus = 0;
  const over = (x: number) => Math.floor(Math.max(0, x - top) / data.pay.overflowXpPer);
  for (const s of STATION_IDS) {
    const before = out[s] || 0, after = before + Math.max(0, gain[s] || 0);
    for (let lv = levelOf(before, m.levelXp) + 1; lv <= levelOf(after, m.levelXp); lv++) {
      levelUps.push({ station: s, level: lv, perk: (m.perks[s] || []).find(p => p.level === lv) || null });
      bonus += data.pay.levelUpBonus * lv;
    }
    bonus += (over(after) - over(before)) * data.pay.overflowPay;
    out[s] = after;
  }
  return { xp: out, levelUps, bonus };
}

/** 이번 주 등급의 평균 (D0 ~ S4). 등급이 없으면 0. 모르는 등급은 0 점. */
export function gradeAvg(grades: readonly string[], points: Record<string, number>): number {
  return grades.length ? grades.reduce((a, g) => a + (points[g] || 0), 0) / grades.length : 0;
}

/**
 * 평균 등급의 이름: 가장 가까운 등급, 그 등급에 못 미치면 뒤에 '-' (A·A·A·A·B 는 2.8 이라 'A-').
 * 명찰 문구처럼 '평균 A 이상'을 원점수로 재는 판정과 화면이 어긋나지 않게 한다. 등급이 없으면 '-'.
 */
export function gradeAvgName(grades: readonly string[], points: Record<string, number>): string {
  if (!grades.length) return '-';
  const avg = gradeAvg(grades, points), near = Object.entries(points).sort((a, b) => Math.abs(a[1] - avg) - Math.abs(b[1] - avg) || b[1] - a[1])[0];
  return near[0] + (avg < near[1] - 1e-9 ? '-' : '');
}

/** 승진 심사에 넣는 것. */
export interface ReviewInput { rank: number; workPts: number; xp: XpMap; grades: readonly string[]; fails: number }
/** 조건 하나: 지금 값, 기준, 통과 여부. */
export interface ReviewCheck { now: number; need: number; ok: boolean }
/** 승진 심사의 결과. */
export interface ReviewResult {
  /** 심사한 다음 직급. 최고 직급이면 null. */
  next: RankDef | null;
  promoted: boolean;
  /** 심사 뒤의 직급. */
  rank: number;
  checks: { workPts: ReviewCheck; gradeAvg: ReviewCheck & { relief: number }; mastery: ReviewCheck };
  /** 심사 뒤의 연속 탈락 횟수. */
  fails: number;
  /** 승진했으면 축하금, 새로 열린 재량. */
  bonus: number;
  unlocks: UnlockId[];
}

/** 평가 조건을 얼마나 낮춰 주는가 (설계 4.3). */
export function reviewRelief(fails: number, r: ProgressionData['review']): number {
  return Math.min(r.reliefMax, Math.max(0, fails - r.reliefAfterFails + 1) * r.reliefStep);
}

/** 주간 승진 심사. 한 번에 한 단계. 떨어져도 잃는 것은 없다. */
export function reviewPromotion(i: ReviewInput, data: ProgressionData): ReviewResult {
  const next = data.ranks[i.rank + 1] || null, mastery = masterySum(i.xp, data.mastery.levelXp), avg = gradeAvg(i.grades, data.gradePoints);
  if (!next || !next.need) {
    const done = { now: 0, need: 0, ok: true };
    return { next: null, promoted: false, rank: i.rank, checks: { workPts: { ...done, now: i.workPts }, gradeAvg: { ...done, now: avg, relief: 0 }, mastery: { ...done, now: mastery } }, fails: 0, bonus: 0, unlocks: [] };
  }
  const relief = reviewRelief(i.fails, data.review), needAvg = next.need.gradeAvg - relief;
  const checks = {
    workPts: { now: i.workPts, need: next.need.workPts, ok: i.workPts >= next.need.workPts },
    // 0.1 단위의 기준끼리 빼면 뜬소수 오차가 생기므로 아주 작은 여유를 둔다
    gradeAvg: { now: avg, need: needAvg, ok: avg >= needAvg - 1e-9, relief },
    mastery: { now: mastery, need: next.need.mastery, ok: mastery >= next.need.mastery },
  };
  const promoted = checks.workPts.ok && checks.gradeAvg.ok && checks.mastery.ok;
  const fails = promoted ? 0 : checks.workPts.ok && checks.mastery.ok ? i.fails + 1 : i.fails;
  return { next, promoted, rank: promoted ? i.rank + 1 : i.rank, checks, fails, bonus: promoted ? data.promotionBonus[i.rank + 1] || 0 : 0, unlocks: promoted ? [...next.unlock] : [] };
}

/** 그 직급까지 열린 재량 전부. */
export function unlocksOf(rank: number, data: ProgressionData): UnlockId[] {
  return data.ranks.slice(0, rank + 1).flatMap(r => r.unlock);
}

/** 그 재량이 열렸는가. */
export function hasUnlock(rank: number, id: UnlockId, data: ProgressionData): boolean {
  return unlocksOf(rank, data).includes(id);
}

/** 그 재량이 열리는 직급. 없는 재량이면 -1. */
export function unlockRank(id: UnlockId, data: ProgressionData): number {
  return data.ranks.findIndex(r => r.unlock.includes(id));
}

/** 이번 주에 라이더를 더 바꿀 수 있는 횟수 (재량 riderSay, 주 perWeek 번). 재량이 없으면 0. */
export function riderSwapsLeft(rank: number, used: number, data: ProgressionData): number {
  if (!hasUnlock(rank, 'riderSay', data)) return 0;
  return Math.max(0, (data.unlocks.riderSay.perWeek || 0) - used);
}

/** 오늘 라이더를 바꿀 수 있는가: 재량이 있고, 이번 주 횟수가 남았고(이미 바꾼 날은 되돌릴 수 있다), 그날 사건이 라이더를 정해 두지 않았다. */
export function canSwapRider(rank: number, used: number, swappedToday: boolean, incidentNeedsRider: boolean, data: ProgressionData): boolean {
  if (!hasUnlock(rank, 'riderSay', data) || incidentNeedsRider) return false;
  return swappedToday || riderSwapsLeft(rank, used, data) > 0;
}

/** 이번 주 중점을 지금 고를 수 있는가 (재량 weekFocus): 아직 안 골랐거나, 월요일(그 주 1일)이면 바꿀 수 있다. */
export function canPickFocus(rank: number, weekday: number, focus: string | null, data: ProgressionData): boolean {
  return hasUnlock(rank, 'weekFocus', data) && (focus === null || weekday === 1);
}

/** 근무 점수만으로 정하는 직급 (이관용): 근무 조건을 채운 가장 높은 직급. */
export function rankByWork(workPts: number, data: ProgressionData): number {
  let rank = 0;
  data.ranks.forEach((r, i) => { if (r.need && workPts >= r.need.workPts) rank = i; });
  return rank;
}

/** 근무 길이를 입힌 하루: 영업 시간, 둘째 피크가 있는가 (설계 4.4). */
export function shiftLength(dayLen: number, peakLen: number, peak2Start: number, def: ShiftDef): { len: number; peak2: boolean } {
  const len = Math.round(dayLen * def.lenMul);
  return { len, peak2: peak2Start + peakLen <= len };
}

/** 하루가 끝난 뒤의 체력: 근무 길이만큼 덜 쓰고, 자면 돌아온다. */
export function staminaAfter(stamina: number, t: { staminaDayCost: number; staminaSleep: number; staminaStart: number }, def: ShiftDef): number {
  return clamp(stamina - (t.staminaDayCost + def.staminaCostAdd) + t.staminaSleep, 1, t.staminaStart);
}

/** 하루에 쌓이는 근무 점수: 근무 길이의 점수 × 그날 평가의 배율. @example dayWork('S', 'normal', P)  // 15 */
export function dayWork(grade: string, len: string, data: ProgressionData): number {
  const k = data.gradeWork[grade];
  return Math.round(shiftDef(len, data).workPts * (k === undefined ? 1 : k));
}

/** 근무 길이의 정의. 모르는 이름이면 보통. */
export function shiftDef(len: string, data: ProgressionData): ShiftDef {
  return data.shift[len as ShiftLen] || data.shift.normal;
}

/** 새 게임의 성장 필드 (저장 v5 에서 더해진 것 전부의 기본값). */
export function blankGrowth(data: ProgressionData, riders: readonly string[], seedBase: number, diff: GrowthSave['diff'] = 'normal'): GrowthSave {
  return {
    diff, seedBase: seedBase | 0, rank: 0, workPts: 0, workDays: 0, xp: zeroXp(), wallet: data.pay.startWallet,
    pay: { base: 0, grade: 0, tips: 0, extra: 0, days: 0 }, earned: 0, owned: {}, wear: { tag: 'tag_white', phrase: 'ph_safe', magnet: 'mg_none' },
    gifts: {}, giftPending: {}, giftWeek: {}, bought: { snackDay: 0, shareWeek: 0, treatWeek: 0 },
    rideCount: Object.fromEntries(riders.map(r => [r, 0])), streak: { partner: '', n: 0 }, review: { fails: 0 },
    inc: { log: [], last: {}, lastCat: {}, count: {}, streak: 0, quiet: 0, queue: [] },
    today: null, weekly: { focus: null, launch: false, targetSold: 0, riderSwaps: 0, diffDays: {} }, goalsDone: {}, lastGoal: null, lastLen: 'normal',
  };
}

/** v4 저장에서 v5 의 성장 필드를 만든다 (설계 4.10): 끝낸 근무일만큼 직급·경험치·지갑을 인정한다. */
export function migrateGrowth(old: { name: string; week: number; day: number; total: number }, weekDays: number, riders: readonly string[], data: ProgressionData): Pick<GrowthSave, 'diff' | 'seedBase' | 'rank' | 'workPts' | 'workDays' | 'xp' | 'wallet' | 'rideCount'> {
  const days = Math.max(0, (old.week - 1) * weekDays + (old.day - 1)), m = data.migrateV4, per = m.xpPerDay;
  const workPts = days * data.shift.normal.workPts, xp = zeroXp();
  for (const s of STATION_IDS) xp[s] = per * (s === 'cone' ? Math.max(0, days - 1) : s === 'delivery' ? Math.max(0, days - 2) : days);
  const rideCount: Record<string, number> = {};
  riders.forEach((r, i) => { rideCount[r] = riders.length === 2 ? (i === 0 ? Math.ceil(days / 2) : Math.floor(days / 2)) : Math.floor((days + riders.length - 1 - i) / riders.length); });
  return {
    diff: 'normal', seedBase: hash32(`${old.name}:${old.total}:${days}`) | 0, rank: rankByWork(workPts, data), workPts, workDays: days, xp,
    wallet: Math.min(m.walletCap, data.pay.startWallet + m.walletPerDay * days), rideCount,
  };
}
