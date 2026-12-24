// 하루와 한 주의 성장 흐름을 순수 규칙으로 잇는다: 오늘의 계획 세우기, 하루 마감(경험치·일급·목표), 주간 마감(주급·승진 심사).
// 게임 쪽(scenes/, shop/day.ts, narrative/vn.ts)과 모의 실행기(tools/qa/growth-sim.ts)가 같은 함수를 부른다.
// 받은 저장을 고치지 않고 새 값을 돌려준다. 설계: design/gdd/growth-and-incidents.md 3.0, 4.1~4.4.
import { GRADES } from './rating';
import { createRng } from './rng';
import { difficultyOf } from './difficulty';
import { addPay, dayPay, emptyPay, weekPay } from './economy';
import type { DayPay } from './economy';
import { goalProgress, goalReward, rollGoals } from './goals';
import type { GoalTally } from './goals';
import { SALT, daySeed, modMul, modsOf, rememberQuiet, rollIncident, rollParam, rollShiftAt } from './incidents';
import type { ParamContext } from './incidents';
import { addXp, dayWork, dayXp, gradeAvg, hasUnlock, reviewPromotion, shiftDef } from './progression';
import type { LevelUp, ReviewResult, XpTally } from './progression';
import { nextStreak, synergyStations, teamworkBonus, teamworkLevel } from './crewskills';
import type { CrewSkillData, DifficultyData, DifficultyId, GoalDef, GrowthSave, IncidentData, Mod, PayAcc, ProgressionData, ShiftLen, StationId, TodayPlan, XpMap } from './growth-types';

/** 계획을 세울 때 보는 것. */
export interface PlanContext extends ParamContext {
  totalDay: number; week: number; weekday: number;
  /** 열린 메뉴·규칙 (cone, double, custom, delivery). */
  open: readonly string[];
  season: boolean;
  flags: Readonly<Record<string, unknown>>;
  /** 연습이나 저장하지 않는 판: 사건도 목표도 없다. */
  off?: boolean;
}

/**
 * 오늘의 계획 (설계 3.0): 사건과 그 인자·시각, 목표 후보, 기본 근무 길이. 이미 오늘 것이 있으면 그대로 돌려준다(다시 굴리지 않는다).
 * 난수는 저장의 바탕 시드와 날짜로 만든 것만 써서, 몇 번을 불러도 결과가 같다.
 */
export function planDay(s: Pick<GrowthSave, 'seedBase' | 'rank' | 'inc' | 'today' | 'weekly' | 'lastGoal' | 'lastLen'>, ctx: PlanContext, data: { progression: ProgressionData; incidents: IncidentData }): TodayPlan {
  if (s.today && s.today.day === ctx.totalDay) return s.today;
  const P = data.progression, I = data.incidents;
  const len: ShiftLen = hasUnlock(s.rank, 'shiftLength', P) ? s.lastLen : 'normal';
  const focus = s.weekly.focus ? P.weekFocus[s.weekly.focus] : null;
  const hit = rollIncident(I.incidents, { ...ctx, rank: s.rank, memory: s.inc, weightMul: (focus && focus.incidentWeightMul) || undefined }, I.rules, createRng(daySeed(s.seedBase, ctx.totalDay, SALT.incident)));
  const def = hit ? I.incidents.find(d => d.id === hit.id) || null : null;
  const prng = createRng(daySeed(s.seedBase, ctx.totalDay, SALT.param));
  const param = def && hit ? rollParam(def, ctx, prng, hit.param) : {};
  const at = def ? rollShiftAt(def, len, I.rules, prng) : -1;
  const goals = ctx.off ? [] : rollGoals(P.goals, { totalDay: ctx.totalDay, week: ctx.week, len, rank: s.rank, open: ctx.open, lastGoal: s.lastGoal }, P, createRng(daySeed(s.seedBase, ctx.totalDay, SALT.goals)));
  return { day: ctx.totalDay, incident: def ? def.id : null, param, choice: null, at, goals, goal: null, len, promo: null, rider: null };
}

/** 하루 영업의 결과. shop/day.ts 가 영업이 끝날 때 채운다. */
export interface DayResult {
  totalDay: number; week: number;
  len: ShiftLen;
  /** 그날 시작 때의 난이도 (d.diff). */
  diff: string;
  grade: string;
  /** 그날 받은 팁 전부. */
  tips: number;
  partner: string | null;
  rider: string | null;
  tally: XpTally;
  goalTally: GoalTally;
  /** 고른 목표. 안 골랐으면 null. */
  goal: string | null;
  /** 그날의 수정자 (점검 수당, 주간 목표의 집계, 경험치 배율을 여기서 읽는다). */
  mods: readonly Mod[];
  /** 오늘 사건이 일어났는가 (기억은 remember 로 이미 적었다). false 면 조용한 하루로 적는다. */
  incidentHappened: boolean;
}

/** 하루 마감의 보고: '오늘의 성장' 화면이 읽는다. */
export interface DayReport {
  xp: XpMap;
  levelUps: LevelUp[];
  pay: DayPay;
  /** 바로 지갑에 들어온 돈: 레벨 축하금·숙련 수당, 목표 보상. */
  walletIn: { level: number; goal: number };
  goal: { id: string; now: number; need: number; done: boolean; reward: GoalDef['reward'] | null } | null;
  /** 더할 호감도 (크루 id → 양). 호감도 규칙은 부른 쪽이 적용한다. */
  aff: Record<string, number>;
  /** 세울 표시. */
  flags: string[];
  /** 오늘 오른 호흡: 크루 id → 새 레벨. */
  teamworkUp: Record<string, number>;
}

/**
 * 하루를 마감한다: 경험치(궁합·난이도·주간 계획·수정자 배율), 일급을 주급에 쌓기, 목표 보상, 근무 점수, 라이더와 뛴 날 수, 연속 근무, 주간 목표 집계.
 * 파트너와 같이 근무한 횟수(count)와 체력은 지금처럼 부른 쪽이 올린다. countBefore 는 오늘을 세기 전의 count[partner].
 */
export function closeDay(s: GrowthSave, r: DayResult, countBefore: number, data: { progression: ProgressionData; difficulty: DifficultyData; crew: CrewSkillData }): { save: GrowthSave; report: DayReport } {
  const P = data.progression, D = difficultyOf(r.diff, data.difficulty), L = shiftDef(r.len, P);
  const focus = s.weekly.focus ? P.weekFocus[s.weekly.focus] : null;
  const flags: string[] = [], aff: Record<string, number> = {};
  const riderLv = r.rider ? teamworkLevel(r.rider, s.rideCount[r.rider] || 0, data.crew) : 0;
  const tally: XpTally = { own: { ...r.tally.own }, partner: r.tally.partner, helped: r.tally.helped, flat: { ...r.tally.flat } };
  // 호흡: 배달 지원 경험치 배율은 내가 보낸 배달에만 붙는다
  const dMul = teamworkBonus(0, riderLv, data.crew).deliveryXpMul;
  if (dMul !== 1 && tally.own.delivery) { const scaled: Record<string, number> = {}; for (const k of Object.keys(tally.own.delivery)) scaled[k] = tally.own.delivery[k] * dMul; tally.own.delivery = scaled; }
  // 목표
  let goal: DayReport['goal'] = null, goalWallet = 0;
  const def = r.goal ? P.goals.list.find(g => g.id === r.goal) : undefined;
  const goalsDone = { ...s.goalsDone };
  if (def) {
    const reward = goalReward(def, s.rank, P), pr = goalProgress(def, r.goalTally, { week: r.week, len: r.len }, P.gradePoints.A);
    goal = { id: def.id, ...pr, reward: pr.done ? reward : null };
    if (pr.done) {
      goalsDone[def.id] = (goalsDone[def.id] || 0) + 1;
      if (reward.wallet) goalWallet = reward.wallet;
      if (reward.xp) { const st: StationId = reward.xp.station; tally.flat[st] = (tally.flat[st] || 0) + reward.xp.n; }
      if (reward.aff && r.partner) aff[r.partner] = (aff[r.partner] || 0) + reward.aff.n;
    }
  }
  const xpMul = D.xpMul * ((focus && focus.xpMul) || 1) * modMul(r.mods, 'xpMul') * (L.xpMul || 1); // 근무 길이의 배율 (짧게: 시간에 맞춘 보정)
  const gain = dayXp(tally, { synergy: synergyStations(r.partner, r.rider, data.crew), partnerSynergy: synergyStations(r.partner, null, data.crew), xpMul }, P.mastery);
  const grown = addXp(s.xp, gain, P);
  // 급여: 점검 수당은 그날 등급이 기준 이상일 때
  let extra = 0;
  for (const m of modsOf(r.mods, 'inspection')) if (GRADES.indexOf(r.grade as typeof GRADES[number]) >= GRADES.indexOf(m.passGrade as typeof GRADES[number])) { extra += m.pay; flags.push(m.flagPass); }
  const pay = dayPay({ rank: s.rank, len: r.len, grade: r.grade, tips: r.tips, extra, wageMul: D.wageMul, tipShareAdd: (focus && focus.tipShareAdd) || 0 }, P);
  let targetSold = s.weekly.targetSold;
  for (const m of modsOf(r.mods, 'weeklyTarget')) targetSold += r.goalTally.sold[m.item] || 0;
  // 호흡이 오른 것
  const teamworkUp: Record<string, number> = {};
  if (r.partner) { const a = teamworkLevel(r.partner, countBefore, data.crew), b = teamworkLevel(r.partner, countBefore + 1, data.crew); if (b > a) teamworkUp[r.partner] = b; }
  const rideCount = { ...s.rideCount };
  if (r.rider) { rideCount[r.rider] = (rideCount[r.rider] || 0) + 1; const b = teamworkLevel(r.rider, rideCount[r.rider], data.crew); if (b > riderLv) teamworkUp[r.rider] = b; }
  const save: GrowthSave = {
    ...s, xp: grown.xp, wallet: s.wallet + grown.bonus + goalWallet, pay: addPay(s.pay, pay),
    workPts: s.workPts + dayWork(r.grade, r.len, P), workDays: s.workDays + 1, rideCount, streak: nextStreak(s.streak, r.partner),
    inc: r.incidentHappened ? s.inc : rememberQuiet(s.inc), today: null, weekly: { ...s.weekly, targetSold, diffDays: { ...s.weekly.diffDays, [r.diff]: ((s.weekly.diffDays || {})[r.diff as DifficultyId] || 0) + 1 } },
    goalsDone, lastGoal: r.goal, lastLen: r.len,
  };
  return { save, report: { xp: gain, levelUps: grown.levelUps, pay, walletIn: { level: grown.bonus, goal: goalWallet }, goal, aff, flags, teamworkUp } };
}

/** 주간 마감의 보고: '급여와 심사' 화면이 읽는다. */
export interface WeekReport {
  /** 이번 주에 쌓인 급여의 명세. */
  pay: PayAcc;
  /** 주간 목표 수당과 그 진행 (주간 목표가 없던 주면 null). */
  target: { item: string; sold: number; n: number; pay: number; done: boolean } | null;
  /** 지갑에 들어온 주급. */
  total: number;
  review: ReviewResult;
  /** 어려운 난이도로 한 주를 잘 마쳐 받은 칭호의 난이도 (가장 높은 것). 없으면 null. */
  honor: DifficultyId | null;
  /** 세울 표시 (승진했으면 promo_party, 어려운 주의 칭호 표시). */
  flags: string[];
}

/** 승진한 주에 서는 표시: 다음 회식이 꼭 열린다. */
export const PROMO_FLAG = 'promo_party';

/**
 * 어려운 난이도의 주간 칭호 (37번): 그 난이도나 더 어려운 난이도로 days 일을 채우고 주간 평가 평균이 기준 이상이면 그 난이도.
 * 여럿이면 가장 어려운 것. 없으면 null.
 */
export function weekHonor(diffDays: Partial<Record<DifficultyId, number>> | undefined, avg: number, data: DifficultyData): DifficultyId | null {
  const H = data.weekHonor, order = data.order;
  if (!diffDays || avg < H.gradeAvg) return null;
  let days = 0;
  for (let i = order.length - 1; i >= 0; i--) { days += diffDays[order[i]] || 0; if (H.flags[order[i]] && days >= H.days) return order[i]; }
  return null;
}

/**
 * 한 주를 마감한다: 주급을 지갑으로 옮기고, 승진 심사를 하고(축하금은 바로 지갑), 주간 상태를 새로 만든다.
 * @param grades 이번 주의 등급 (save.grades)
 * @param weekMods 이번 주 내내 간 수정자 (weekModsFor): 주간 목표 수당을 여기서 읽는다
 */
export function closeWeek(s: GrowthSave, grades: readonly string[], weekMods: readonly Mod[], data: { progression: ProgressionData; difficulty: DifficultyData }): { save: GrowthSave; report: WeekReport } {
  const P = data.progression, t = modsOf(weekMods, 'weeklyTarget')[0];
  const target = t ? { item: t.item, sold: s.weekly.targetSold, n: t.n, pay: s.weekly.targetSold >= t.n ? t.pay : 0, done: s.weekly.targetSold >= t.n } : null;
  const total = weekPay(s.pay, target ? target.pay : 0);
  const review = reviewPromotion({ rank: s.rank, workPts: s.workPts, xp: s.xp, grades, fails: s.review.fails }, P);
  const save: GrowthSave = {
    ...s, wallet: s.wallet + total + review.bonus, earned: s.earned + total, pay: emptyPay(), rank: review.rank, review: { fails: review.fails },
    weekly: { focus: null, launch: false, targetSold: 0, riderSwaps: 0, diffDays: {} },
  };
  const D = data.difficulty, honor = weekHonor(s.weekly.diffDays, gradeAvg(grades, P.gradePoints), D), flags = review.promoted ? [PROMO_FLAG] : [];
  if (honor) for (const id of D.order.slice(0, D.order.indexOf(honor) + 1)) { const f = D.weekHonor.flags[id]; if (f) flags.push(f); } // 더 어려운 난이도로 해내면 아래 칭호도 같이
  return { save, report: { pay: s.pay, target, total, review, honor, flags } };
}
