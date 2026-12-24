// 오늘의 목표(src/game/goals.ts)와 하루·한 주 마감(src/game/growth.ts): 후보 뽑기, 기준, 달성의 문턱, 보상 (설계 3.7, 인수 기준 30~32).
import { describe, expect, it } from 'vitest';
import { eligibleGoals, emptyGoalTally, goalProgress, goalReward, goalTarget, rewardKind, rollGoals } from '../../src/game/goals';
import type { GoalContext } from '../../src/game/goals';
import { PROMO_FLAG, closeDay, closeWeek, weekHonor } from '../../src/game/growth';
import type { DayResult } from '../../src/game/growth';
import { emptyTally, zeroXp } from '../../src/game/progression';
import { createRng } from '../../src/game/rng';
import { modsFor, weekModsFor } from '../../src/game/incidents';
import { ALL_OPEN, GROWTH, PROGRESSION as P, RIDERS, fresh, inc, mem, tune } from './helpers/growth';

const G = P.goals, goal = (id: string) => G.list.find(g => g.id === id)!;
const ctx = (over: Partial<GoalContext> = {}): GoalContext => ({ totalDay: 12, week: 3, len: 'normal', rank: 5, open: ALL_OPEN, lastGoal: null, ...over });
const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 13);
const result = (over: Partial<DayResult> = {}): DayResult => ({ totalDay: 12, week: 3, len: 'normal', diff: 'normal', grade: 'B', tips: 0, partner: 'seongdo', rider: RIDERS[0], tally: emptyTally(), goalTally: emptyGoalTally(), goal: null, mods: [], incidentHappened: false, ...over });

describe('후보 뽑기', () => {
  it('1일차에는 없고 2일차부터 있다', () => {
    expect(rollGoals(G, ctx({ totalDay: G.fromDay - 1 }), P, createRng(1))).toEqual([]);
    expect(rollGoals(G, ctx({ totalDay: G.fromDay }), P, createRng(1)).length).toBe(G.offer);
  });
  it('같은 시드면 같은 후보, 세 개가 서로 다르다', () => {
    for (const seed of SEEDS.slice(0, 30)) {
      const a = rollGoals(G, ctx(), P, createRng(seed)), b = rollGoals(G, ctx(), P, createRng(seed));
      expect(a).toEqual(b);
      expect(new Set(a).size).toBe(G.offer);
    }
    expect(new Set(SEEDS.map(s => rollGoals(G, ctx(), P, createRng(s)).join())).size).toBeGreaterThan(20);
  });
  it('보상 종류가 적어도 둘은 섞인다', () => {
    for (const seed of SEEDS) expect(new Set(rollGoals(G, ctx(), P, createRng(seed)).map(id => rewardKind(goal(id)))).size, String(seed)).toBeGreaterThanOrEqual(2);
  });
  it('어제 고른 목표는 오늘 후보에서 빠진다', () => {
    for (const seed of SEEDS) expect(rollGoals(G, ctx({ lastGoal: 'fast' }), P, createRng(seed))).not.toContain('fast');
  });
  it('조건: 배달·콘은 열린 뒤, 프로모션은 시니어 크루부터', () => {
    const ids = (c: Partial<GoalContext>) => eligibleGoals(G, ctx(c), P).map(g => g.id);
    expect(ids({ open: [] })).not.toContain('delivery'); expect(ids({ open: [] })).not.toContain('cone');
    expect(ids({ open: ['delivery'] })).toContain('delivery');
    expect([ids({ rank: 1 }).includes('promo'), ids({ rank: 2 }).includes('promo')]).toEqual([false, true]);
    for (const seed of SEEDS) expect(rollGoals(G, ctx({ rank: 0, open: [] }), P, createRng(seed)).filter(id => ['promo', 'cone', 'delivery'].includes(id))).toEqual([]);
  });
  it('후보가 모자라면 있는 만큼만 보여 준다', () => {
    const two = { ...G, list: G.list.slice(0, 2) };
    expect(rollGoals(two, ctx(), P, createRng(3)).sort()).toEqual(['fast', 'noclaim']);
    expect(rollGoals({ ...G, list: [] }, ctx(), P, createRng(3))).toEqual([]);
  });
});

describe('기준과 달성', () => {
  it('빠른 제공: 보통 12건, 짧게 7건. 11건은 미달, 12건부터 달성', () => {
    const g = goal('fast'), t = (fast: number) => goalProgress(g, { ...emptyGoalTally(), fast }, ctx());
    expect([goalTarget(g, ctx()), goalTarget(g, ctx({ len: 'short' }))]).toEqual([12, 7]);
    expect([t(11).done, t(12).done, t(13).done]).toEqual([false, true, true]);
    expect(t(11)).toEqual({ now: 11, need: 12, done: false });
  });
  it('클레임·폐기 없이: 0 이면 달성, 1 이면 미달', () => {
    const t = (lost: number, wastes: number) => [goalProgress(goal('noclaim'), { ...emptyGoalTally(), lost, wastes }, ctx()).done, goalProgress(goal('nowaste'), { ...emptyGoalTally(), lost, wastes }, ctx()).done];
    expect([t(0, 0), t(1, 0), t(0, 1)]).toEqual([[true, true], [false, true], [true, false]]);
  });
  it('매출: 110,000 에서 주마다 8,000, 190,000 에서 멈춤, 짧은 근무는 0.6배', () => {
    const g = goal('sales');
    expect([1, 2, 10, 11, 12, 40].map(week => goalTarget(g, { week, len: 'normal' }))).toEqual([110000, 118000, 182000, 190000, 190000, 190000]);
    expect(goalTarget(g, { week: 1, len: 'short' })).toBe(66000);
    const t = (total: number) => goalProgress(g, { ...emptyGoalTally(), total }, { week: 1, len: 'normal' }).done;
    expect([t(109900), t(110000), t(110100)]).toEqual([false, true, true]);
  });
  it('평가 A 이상: B 는 미달, A 와 S 는 달성', () => {
    const t = (gradeIdx: number) => goalProgress(goal('gradeA'), { ...emptyGoalTally(), gradeIdx }, ctx(), P.gradePoints.A).done;
    expect([t(P.gradePoints.B), t(P.gradePoints.A), t(P.gradePoints.S)]).toEqual([false, true, true]);
  });
  it('콘은 판 개수로, 특기 목표는 특기를 쓰고 A 이상일 때만', () => {
    expect(goalProgress(goal('cone'), { ...emptyGoalTally(), sold: { cone: 4 } }, ctx()).done).toBe(true);
    expect(goalProgress(goal('cone'), { ...emptyGoalTally(), sold: { cone: 3, fries: 9 } }, ctx()).done).toBe(false);
    const sp = (specialUsed: boolean, gradeIdx: number) => goalProgress(goal('special'), { ...emptyGoalTally(), specialUsed, gradeIdx }, ctx()).done;
    expect([sp(true, 3), sp(false, 4), sp(true, 2)]).toEqual([true, false, false]);
  });
  it('모든 목표에 기준이 있고 보상은 한 종류다', () => {
    for (const g of G.list) { expect(goalTarget(g, ctx()), g.id).toBeGreaterThanOrEqual(0); expect(Object.keys(g.reward).length, g.id).toBe(1); }
  });
});

describe('하루 마감', () => {
  it("'빠른 제공 12건'을 고르고 12건을 채우면 응대 경험치 +20 (지갑은 그대로). 11건이면 아무 변화 없음", () => {
    const s = fresh(), run = (fast: number) => closeDay(s, result({ goal: 'fast', goalTally: { ...emptyGoalTally(), fast } }), 0, GROWTH);
    const hit = run(12), miss = run(11);
    expect([hit.save.wallet - s.wallet, hit.report.goal!.done, hit.save.goalsDone.fast, (hit.report.xp.service || 0) - (miss.report.xp.service || 0)]).toEqual([0, true, 1, 20]);
    expect([miss.save.wallet - s.wallet, miss.report.goal, miss.save.goalsDone.fast]).toEqual([0, { id: 'fast', now: 11, need: 12, done: false, reward: null }, undefined]);
  });
  it('목표를 안 고르면 조건을 채워도 보상이 없다', () => {
    const r = closeDay(fresh(), result({ goalTally: { ...emptyGoalTally(), fast: 30 } }), 0, GROWTH);
    expect([r.report.goal, r.report.walletIn.goal, r.save.lastGoal]).toEqual([null, 0, null]);
  });
  it('경험치 보상은 배율 없이 더해지고, 호감도 보상은 파트너에게 간다 (혼자면 없음)', () => {
    const xp = closeDay(fresh(), result({ goal: 'nowaste', diff: 'expert' }), 0, GROWTH);
    expect(xp.report.xp.assemble).toBe(goal('nowaste').reward.xp!.n);
    const aff = closeDay(fresh(), result({ goal: 'gradeA', grade: 'A', goalTally: { ...emptyGoalTally(), gradeIdx: 3 } }), 0, GROWTH);
    expect(aff.report.aff).toEqual({ seongdo: 1 });
    expect(closeDay(fresh(), result({ goal: 'gradeA', grade: 'A', partner: null, goalTally: { ...emptyGoalTally(), gradeIdx: 3 } }), 0, GROWTH).report.aff).toEqual({});
  });
  it('짧은 근무: 근무 점수 +6, 기본급은 시급 × 3. 보통은 +10', () => {
    const short = closeDay(fresh(), result({ len: 'short' }), 0, GROWTH), normal = closeDay(fresh(), result(), 0, GROWTH);
    expect([short.save.workPts, short.save.workDays, short.report.pay.base, short.save.lastLen]).toEqual([6, 1, P.ranks[0].wage * 3, 'short']);
    expect([normal.save.workPts, normal.report.pay.base]).toEqual([10, P.ranks[0].wage * 5]);
  });
  it('일급은 지갑이 아니라 이번 주 급여에 쌓인다. 레벨 축하금은 바로 지갑에', () => {
    const s = fresh(), t = emptyTally(); t.own.assemble = { burger: 50 };
    const r = closeDay(s, result({ grade: 'A', tips: 9000, tally: t }), 0, GROWTH);
    expect(r.save.pay).toEqual({ base: 52500, grade: 4000, tips: 4500, extra: 0, days: 1 });
    expect(r.report.levelUps.map(l => [l.station, l.level])).toEqual([['assemble', 1]]);
    expect(r.save.wallet).toBe(s.wallet + P.pay.levelUpBonus);
    expect(s.pay.days).toBe(0); // 받은 저장은 고치지 않는다
  });
  it('난이도와 교육 주간의 경험치 배율이 곱해진다', () => {
    const t = emptyTally(); t.own.grill = { batch: 10 };
    const base = closeDay(fresh(), result({ tally: t, partner: null }), 0, GROWTH).report.xp.grill;
    const hard = closeDay(fresh({ weekly: { focus: 'training', launch: false, targetSold: 0, riderSwaps: 0 } }), result({ tally: t, partner: null, diff: 'hard' }), 0, GROWTH).report.xp.grill;
    expect([base, hard]).toEqual([30, Math.round(30 * GROWTH.difficulty.levels.hard.xpMul * 1.15)]); // 어려움 × 교육 주간
  });
  it('라이더와 뛴 날 수, 연속 근무, 조용한 날, 오늘의 계획 비우기', () => {
    const s = fresh({ today: { day: 12, incident: null, param: {}, choice: null, at: -1, goals: [], goal: null, len: 'normal', promo: null, rider: null } });
    const r = closeDay(s, result({ partner: 'gwancheol' }), 0, GROWTH).save;
    expect([r.rideCount[RIDERS[0]], r.streak, r.inc.quiet, r.inc.streak, r.today]).toEqual([1, { partner: 'gwancheol', n: 1 }, 1, 0, null]);
    expect(closeDay(s, result({ incidentHappened: true }), 0, GROWTH).save.inc.quiet).toBe(0);
  });
  it('호흡이 오른 날을 알려 준다: 다섯 번째 근무', () => {
    const at = GROWTH.crew.teamwork.partnerAt[0];
    expect(closeDay(fresh(), result(), at - 2, GROWTH).report.teamworkUp).toEqual({});
    expect(closeDay(fresh(), result(), at - 1, GROWTH).report.teamworkUp).toEqual({ seongdo: 1 });
    expect(closeDay(fresh({ rideCount: { [RIDERS[0]]: at - 1, [RIDERS[1]]: 0 } }), result({ partner: null }), 0, GROWTH).report.teamworkUp).toEqual({ [RIDERS[0]]: 1 });
  });
  it('본사 점검: 그날 A 이상이면 수당과 표시, B 면 없다', () => {
    const mods = modsFor(inc('hq_inspection'), 'calm', []);
    const pass = closeDay(fresh(), result({ grade: 'A', mods }), 0, GROWTH), fail = closeDay(fresh(), result({ grade: 'B', mods }), 0, GROWTH);
    expect([pass.report.pay.extra, pass.report.flags, fail.report.pay.extra, fail.report.flags]).toEqual([10000, ['hq_pass'], 0, []]);
  });
});

describe('목표 보상 추가 (부점장의 재량, 36번)', () => {
  const at = P.ranks.findIndex(r => (r.unlock as string[]).includes('goalBoost')), mul = P.unlocks.goalBoost.mul!;
  it('열리기 전에는 그대로, 열리면 배율만큼: 돈은 100원 단위, 나머지는 올림', () => {
    for (const g of G.list) {
      expect(goalReward(g, at - 1, P), g.id).toEqual(g.reward);
      const r = goalReward(g, at, P);
      if (g.reward.wallet) { expect(r.wallet).toBe(Math.ceil(g.reward.wallet * mul / 100) * 100); expect(r.wallet! % 100).toBe(0); }
      if (g.reward.xp) expect(r.xp).toEqual({ ...g.reward.xp, n: Math.ceil(g.reward.xp.n * mul) });
      if (g.reward.aff) expect(r.aff!.n).toBe(Math.ceil(g.reward.aff.n * mul));
    }
  });
});

describe('어려운 난이도의 칭호 (37번)', () => {
  const D = GROWTH.difficulty, H = D.weekHonor, avg = H.gradeAvg;
  it('기준 일수를 그 난이도 이상으로 채우고 평균이 넘으면 그 난이도, 하루나 0.1 이 모자라면 없다', () => {
    expect(weekHonor({ hard: H.days }, avg, D)).toBe('hard');
    expect(weekHonor({ hard: H.days - 1, normal: 1 }, avg, D)).toBeNull();
    expect(weekHonor({ hard: H.days }, avg - 0.1, D)).toBeNull();
    expect(weekHonor({ normal: H.days }, 4, D)).toBeNull();
    expect(weekHonor(undefined, 4, D)).toBeNull();
  });
  it('섞었으면 낮은 쪽으로 친다. 아주 어려움으로만 채우면 두 칭호를 다 받는다', () => {
    expect(weekHonor({ hard: 1, expert: H.days - 1 }, avg, D)).toBe('hard');
    const r = closeWeek(fresh({ weekly: { focus: null, launch: false, targetSold: 0, riderSwaps: 0, diffDays: { expert: H.days } } }), ['A', 'A', 'A', 'A', 'S'], [], GROWTH).report;
    expect([r.honor, r.flags]).toEqual(['expert', [H.flags.hard, H.flags.expert]]);
  });
});

describe('주간 마감', () => {
  const launch = inc('new_menu_week'), weekMods = weekModsFor([launch], mem({ last: { new_menu_week: 6 } }), 6);
  it('주급이 지갑으로 들어오고 급여 기록이 비워진다', () => {
    const s = fresh({ pay: { base: 262500, grade: 14000, tips: 24000, extra: 5000, days: 5 }, workPts: 10 });
    const r = closeWeek(s, ['B', 'A', 'B', 'A', 'B'], [], GROWTH);
    expect([r.report.total, r.save.wallet, r.save.earned, r.save.pay.days, r.report.target]).toEqual([305500, s.wallet + 305500, 305500, 0, null]);
  });
  it('신메뉴 30개를 채우면 주급에 20,000: 29개는 미달', () => {
    const t = (targetSold: number) => closeWeek(fresh({ weekly: { focus: null, launch: true, targetSold, riderSwaps: 0 } }), [], weekMods, GROWTH).report.target;
    expect([t(29), t(30)]).toEqual([{ item: 'season', sold: 29, n: 30, pay: 0, done: false }, { item: 'season', sold: 30, n: 30, pay: 20000, done: true }]);
  });
  it('신메뉴 주간에는 판 시즌 메뉴가 주간 집계에 쌓인다', () => {
    const r = closeDay(fresh(), result({ mods: weekMods, goalTally: { ...emptyGoalTally(), sold: { season: 7 } } }), 0, GROWTH);
    expect(r.save.weekly.targetSold).toBe(7);
    expect(closeDay(fresh(), result({ goalTally: { ...emptyGoalTally(), sold: { season: 7 } } }), 0, GROWTH).save.weekly.targetSold).toBe(0);
  });
  it('승진한 주: 직급, 축하금, 회식 표시. 근무가 1점 모자라면 아무것도 줄지 않는다', () => {
    const need = P.ranks[1].need!, xp = { ...zeroXp(), assemble: 100, grill: 100, fry: 100, drink: 100, cone: 100, service: 100, delivery: 100 }, grades = ['B', 'B', 'B', 'B', 'B'];
    const up = closeWeek(fresh({ workPts: need.workPts, xp }), grades, [], GROWTH), stay = closeWeek(fresh({ workPts: need.workPts - 1, xp }), grades, [], GROWTH);
    expect([up.save.rank, up.save.wallet, up.report.flags]).toEqual([1, P.pay.startWallet + P.promotionBonus[1], [PROMO_FLAG]]);
    expect([stay.save.rank, stay.save.wallet, stay.save.xp, stay.save.workPts, stay.report.flags]).toEqual([0, P.pay.startWallet, xp, need.workPts - 1, []]);
  });
  it('주간 상태(중점, 주간 목표, 라이더 바꾸기)는 새 주에 비워진다', () => {
    const r = closeWeek(fresh({ weekly: { focus: 'sales', launch: true, targetSold: 31, riderSwaps: 2 } }), [], weekMods, GROWTH).save;
    expect(r.weekly).toEqual({ focus: null, launch: false, targetSold: 0, riderSwaps: 0, diffDays: {} });
  });
  it('난이도별 근무 수가 하루에 하나씩 쌓인다', () => {
    let s = fresh(); for (const diff of ['normal', 'hard', 'hard'] as const) s = closeDay(s, result({ diff }), 0, GROWTH).save;
    expect(s.weekly.diffDays).toEqual({ normal: 1, hard: 2 });
  });
  it('체력 흐름은 조정값 그대로다 (월 5 → 금 1)', () => {
    expect([tune.staminaStart, tune.staminaDayCost, tune.staminaSleep]).toEqual([5, 2, 1]);
  });
});
