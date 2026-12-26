// 직급·숙련·근무 길이(src/game/progression.ts): 문턱의 아래·같음·위, 심사와 완화, 경험치와 편의 (설계 3.1, 3.2, 3.6, 인수 기준 5~12, 30).
import { describe, expect, it } from 'vitest';
import {
  canPickFocus, canSwapRider, riderSwapsLeft,
  addXp, blankGrowth, dayWork, dayXp, emptyTally, gradeAvg, gradeAvgName, hasPerk, hasUnlock, levelOf, levelProgress, masterySum, migrateGrowth, perkOf, perksOf, rankByWork, reviewPromotion, reviewRelief,
  shiftDef, shiftLength, staminaAfter, unlockRank, unlocksOf, zeroXp,
} from '../../src/game/progression';
import { dayLength, peakLength } from '../../src/game/calendar';
import { STATION_IDS } from '../../src/game/growth-types';
import type { StationId, XpMap } from '../../src/game/growth-types';
import { PROGRESSION as P, RIDERS, SEED, tune } from './helpers/growth';

const LV = P.mastery.levelXp, TOP = LV[LV.length - 1], M = P.mastery;
/** 구역마다 같은 레벨인 경험치. */
const xpAt = (levels: Partial<Record<StationId, number>>): XpMap => { const x = zeroXp(); for (const s of STATION_IDS) x[s] = levels[s] ? LV[(levels[s] as number) - 1] : 0; return x; };
/** 숙련 합이 n 인 경험치 (앞 구역부터 한 레벨씩). */
const xpSum = (n: number): XpMap => { const lv: Partial<Record<StationId, number>> = {}; for (let i = 0; i < n; i++) { const s = STATION_IDS[i % STATION_IDS.length]; lv[s] = (lv[s] || 0) + 1; } return xpAt(lv); };
const need = (rank: number) => { const n = P.ranks[rank].need; if (!n) throw new Error('need'); return n; };
const gradesOf = (g: string, n = tune.weekDays) => Array.from({ length: n }, () => g);

describe('레벨', () => {
  it('문턱의 아래, 같음, 위', () => {
    expect([levelOf(LV[0] - 1, LV), levelOf(LV[0], LV), levelOf(LV[0] + 1, LV)]).toEqual([0, 1, 1]);
    expect([levelOf(TOP - 1, LV), levelOf(TOP, LV), levelOf(TOP + 100, LV)]).toEqual([M.maxLevel - 1, M.maxLevel, M.maxLevel]);
    expect(levelOf(0, LV)).toBe(0);
  });
  it('다음 레벨까지의 진행', () => {
    expect(levelProgress(LV[0] + 50, LV)).toEqual({ level: 1, into: 50, need: LV[1] - LV[0] });
    expect(levelProgress(0, LV)).toEqual({ level: 0, into: 0, need: LV[0] });
    expect(levelProgress(TOP + 30, LV)).toEqual({ level: M.maxLevel, into: 30, need: 0 });
  });
  it('숙련 합은 일곱 구역 레벨의 합', () => {
    expect(masterySum(zeroXp(), LV)).toBe(0);
    expect(masterySum(xpAt({ grill: 2, fry: 1 }), LV)).toBe(3);
    const full = zeroXp(); for (const s of STATION_IDS) full[s] = TOP;
    expect(masterySum(full, LV)).toBe(M.maxLevel * STATION_IDS.length);
  });
});

describe('경험치 더하기', () => {
  it('99 → 100 이면 Lv1 과 축하금, 99 에 머물면 아무것도 없다', () => {
    const base = { ...zeroXp(), fry: LV[0] - 1 };
    const stay = addXp(base, { grill: 5 }, P), up = addXp(base, { fry: 1 }, P);
    expect([stay.levelUps.filter(l => l.station === 'fry').length, stay.bonus]).toEqual([0, 0]);
    expect(up.levelUps).toEqual([{ station: 'fry', level: 1, perk: null }]);
    expect(up.bonus).toBe(P.pay.levelUpBonus);
    expect(base.fry).toBe(LV[0] - 1); // 받은 것은 고치지 않는다
  });
  it('한 번에 두 레벨을 넘으면 둘 다 알리고 축하금도 둘 다', () => {
    const r = addXp(zeroXp(), { assemble: LV[1] }, P);
    expect(r.levelUps.map(l => [l.level, l.perk && l.perk.id])).toEqual([[1, null], [2, 'undo']]);
    expect(r.bonus).toBe(P.pay.levelUpBonus * (1 + 2));
  });
  it('최고 레벨을 넘긴 경험치는 100 마다 숙련 수당: 99 는 0, 100 은 한 번', () => {
    const top = { ...zeroXp(), cone: TOP }, per = P.pay.overflowXpPer;
    expect(addXp(top, { cone: per - 1 }, P).bonus).toBe(0);
    expect(addXp(top, { cone: per }, P).bonus).toBe(P.pay.overflowPay);
    expect(addXp({ ...top, cone: TOP + per - 1 }, { cone: 1 }, P).bonus).toBe(P.pay.overflowPay);
    expect(addXp(top, { cone: per * 3 + 5 }, P).bonus).toBe(P.pay.overflowPay * 3);
    expect(addXp(top, { cone: per }, P).levelUps).toEqual([]);
  });
  it('경험치는 깎이지 않는다 (음수는 0 으로 본다)', () => {
    expect(addXp({ ...zeroXp(), grill: 50 }, { grill: -30 }, P).xp.grill).toBe(50);
  });
});

describe('하루의 경험치', () => {
  const none = { synergy: [], xpMul: 1 };
  it('버거 10개 조립 → 조립 +20', () => {
    const t = emptyTally(); t.own.assemble = { burger: 10 };
    expect(dayXp(t, none, M).assemble).toBe(10 * M.xp.assemble.burger);
  });
  it('민준이 패티 4판을 구우면 그릴 +12 (궁합 구역: 내가 한 것과 같다)', () => {
    const t = emptyTally(); t.partner.grill = { batch: 4 };
    expect(dayXp(t, { synergy: ['grill', 'fry', 'delivery'], partnerSynergy: ['grill', 'fry'], xpMul: 1 }, M).grill).toBe(12);
  });
  it('내가 한 행동이 궁합 구역이면 1.3배, 아니면 그대로', () => {
    const t = emptyTally(); t.own.fry = { basket: 4, perfect: 2 }; t.own.drink = { cup: 5 };
    const r = dayXp(t, { synergy: ['fry'], xpMul: 1 }, M), raw = 4 * M.xp.fry.basket + 2 * M.xp.fry.perfect;
    expect(r.fry).toBe(Math.round(raw * M.synergyMul));
    expect(r.drink).toBe(5 * M.xp.drink.cup);
  });
  it('도움 게이지로 받은 것은 절반, 파트너의 궁합이 아닌 구역도 절반', () => {
    const t = emptyTally(); t.helped.drink = { cup: 4 }; t.partner.cone = { done: 2 };
    const r = dayXp(t, { synergy: [], partnerSynergy: [], xpMul: 1 }, M);
    expect([r.drink, r.cone]).toEqual([4 * M.xp.drink.cup * M.watchRate, 2 * M.xp.cone.done * M.watchRate]);
  });
  it('배율은 행동에만 붙고 사건·목표가 준 경험치에는 붙지 않는다', () => {
    const t = emptyTally(); t.own.service = { serve: 20, fast: 10 }; t.flat.service = 12;
    expect(dayXp(t, { synergy: [], xpMul: 1.5 }, M).service).toBe(Math.round(30 * 1.5) + 12);
  });
  it('모르는 행동은 세지 않고, 빈 집계는 전부 0', () => {
    const t = emptyTally(); t.own.grill = { juggle: 9 };
    expect(dayXp(t, none, M)).toEqual(zeroXp());
  });
});

describe('편의', () => {
  it('조립 Lv2 전에는 되돌리기가 없고 Lv2 부터 있다', () => {
    const lo = { ...zeroXp(), assemble: LV[1] - 1 }, hi = { ...zeroXp(), assemble: LV[1] };
    expect([hasPerk(lo, 'assemble', 'undo', M), hasPerk(hi, 'assemble', 'undo', M)]).toEqual([false, true]);
    expect(perkOf(hi, 'assemble', 'undo', M)!.uses).toBe(3);
    expect(perksOf(hi, M).assemble).toEqual(['undo']);
    expect(perksOf(lo, M).assemble).toEqual([]);
  });
  it('프라이어 Lv4 에서만 완벽 구간이 1초 넓다 (Lv3 이하에서는 data/config.json 그대로)', () => {
    const add = (xp: number) => { const p = perkOf({ ...zeroXp(), fry: xp }, 'fry', 'perfectWide', M); return tune.fryPerfect + (p ? (p.fryPerfectAdd as number) : 0); };
    expect([add(LV[3] - 1), add(LV[3]), add(TOP)]).toEqual([tune.fryPerfect, tune.fryPerfect + 1, tune.fryPerfect + 1]);
  });
  it('구역마다 2·4·6 레벨 가운데 하나에서 셋, Lv6 에는 모두 있고 전부 13개', () => {
    for (const s of STATION_IDS) {
      const at = M.perks[s].map(p => p.level);
      expect(at, s).toEqual([2, 4, 6].filter(l => at.includes(l)));
      expect(at.at(-1), s).toBe(6);
    }
    const full = zeroXp(); for (const s of STATION_IDS) full[s] = TOP;
    expect(Object.values(perksOf(full, M)).flat().length).toBe(13);
  });
  it('다른 구역의 같은 이름 편의와 섞이지 않는다', () => {
    const x = { ...zeroXp(), grill: LV[1] };
    expect([hasPerk(x, 'grill', 'queue1', M), hasPerk(x, 'drink', 'queue1', M)]).toEqual([true, false]);
  });
});

describe('승진 심사', () => {
  it('보통 근무 10일(100점), 등급 전부 B, 숙련 합 5 → 크루로 승진', () => {
    const r = reviewPromotion({ rank: 0, workPts: need(1).workPts, xp: xpSum(need(1).mastery), grades: gradesOf('B'), fails: 0 }, P);
    expect([r.promoted, r.rank, r.bonus, r.unlocks, r.fails]).toEqual([true, 1, P.promotionBonus[1], ['shiftLength'], 0]);
    expect(r.next!.id).toBe('crew');
  });
  it('조건마다 문턱의 바로 아래면 떨어진다', () => {
    const ok = { rank: 0, workPts: need(1).workPts, xp: xpSum(need(1).mastery), grades: gradesOf('B'), fails: 0 };
    const a = reviewPromotion({ ...ok, workPts: ok.workPts - 1 }, P), b = reviewPromotion({ ...ok, xp: xpSum(need(1).mastery - 1) }, P), c = reviewPromotion({ ...ok, grades: ['B', 'B', 'C', 'C', 'C'] }, P); // 1.4 < 1.5
    expect([a.promoted, a.checks.workPts.ok, a.checks.mastery.ok, a.checks.gradeAvg.ok]).toEqual([false, false, true, true]);
    expect([b.promoted, b.checks.mastery.ok]).toEqual([false, false]);
    expect([c.promoted, c.checks.gradeAvg.ok]).toEqual([false, false]);
    for (const r of [a, b, c]) expect([r.rank, r.bonus, r.unlocks]).toEqual([0, 0, []]);
    expect(reviewPromotion({ ...ok, workPts: ok.workPts + 1 }, P).promoted).toBe(true);
  });
  it('연속 탈락은 평가만 모자랄 때만 센다', () => {
    const base = { rank: 0, workPts: need(1).workPts, xp: xpSum(need(1).mastery), grades: gradesOf('D'), fails: 0 };
    expect(reviewPromotion(base, P).fails).toBe(1);
    expect(reviewPromotion({ ...base, fails: 1 }, P).fails).toBe(2);
    expect(reviewPromotion({ ...base, workPts: 0, fails: 1 }, P).fails).toBe(1);
    expect(reviewPromotion({ ...base, xp: zeroXp(), fails: 1 }, P).fails).toBe(1);
  });
  it('완화: 두 번 떨어진 뒤 세 번째 심사는 0.4, 그다음은 0.8 에서 멈춘다', () => {
    const R = P.review;
    expect([0, 1, 2, 3, 4, 9].map(f => reviewRelief(f, R))).toEqual([0, 0, R.reliefStep, R.reliefMax, R.reliefMax, R.reliefMax]);
  });
  it('스윙매니저 심사(2.8): 평균 2.4 로 두 번 떨어지면 세 번째의 기준은 2.4', () => {
    const swing = 4, base = { rank: swing - 1, workPts: need(swing).workPts, xp: xpSum(need(swing).mastery), grades: ['A', 'A', 'B', 'B', 'B'], fails: 0 };
    expect(gradeAvg(base.grades, P.gradePoints)).toBeCloseTo(2.4, 10);
    const first = reviewPromotion(base, P), second = reviewPromotion({ ...base, fails: first.fails }, P), third = reviewPromotion({ ...base, fails: second.fails }, P);
    expect([first.promoted, first.fails, second.promoted, second.fails]).toEqual([false, 1, false, 2]);
    expect(third.checks.gradeAvg.need).toBeCloseTo(need(swing).gradeAvg - P.review.reliefStep, 10);
    expect([third.promoted, third.fails, third.rank]).toEqual([true, 0, swing]);
  });
  it('완화된 기준의 아래, 같음, 위', () => {
    const swing = 4, mk = (grades: string[]) => reviewPromotion({ rank: swing - 1, workPts: need(swing).workPts, xp: xpSum(need(swing).mastery), grades, fails: 2 }, P).promoted;
    expect([mk(['A', 'B', 'B', 'B', 'B']), mk(['A', 'A', 'B', 'B', 'B']), mk(['A', 'A', 'A', 'B', 'B'])]).toEqual([false, true, true]); // 2.2, 2.4, 2.6 (기준 2.8 − 0.4)
  });
  it('조건을 두 단계치 채워도 한 번에 한 단계만 오른다', () => {
    const top = P.ranks.length - 1, r = reviewPromotion({ rank: 0, workPts: need(top).workPts, xp: xpSum(need(top).mastery), grades: gradesOf('S'), fails: 0 }, P);
    expect([r.promoted, r.rank]).toEqual([true, 1]);
  });
  it('최고 직급은 더 심사하지 않는다', () => {
    const top = P.ranks.length - 1, r = reviewPromotion({ rank: top, workPts: 99999, xp: zeroXp(), grades: gradesOf('S'), fails: 3 }, P);
    expect([r.next, r.promoted, r.rank, r.bonus, r.fails]).toEqual([null, false, top, 0, 0]);
  });
  it('이번 주 등급이 없으면 평균은 0', () => {
    expect(gradeAvg([], P.gradePoints)).toBe(0);
    expect(gradeAvg(['S', 'A', 'B', 'C', 'D'], P.gradePoints)).toBe(2);
  });
  it('주간 평가의 평균 이름은 반올림해 올라가면 \'-\'가 붙는다: 명찰 문구의 \'평균 A 이상\'과 어긋나지 않게', () => {
    expect(gradeAvgName(['A', 'A', 'A', 'A', 'B'], P.gradePoints)).toBe('A-'); // 2.8: 명찰 문구 기준(3.0)에 못 미친다
    expect(gradeAvgName(['A', 'A', 'A', 'A', 'A'], P.gradePoints)).toBe('A');
    expect(gradeAvgName(['S', 'A', 'A', 'A', 'A'], P.gradePoints)).toBe('A'); // 3.2: A 를 넘으면 그대로
    expect(gradeAvgName(['B', 'B', 'B', 'B', 'A'], P.gradePoints)).toBe('B');
    expect(gradeAvgName([], P.gradePoints)).toBe('-');
  });
});

describe('재량', () => {
  it('그 직급부터만 열린다: 바로 아래 직급, 그 직급, 위 직급', () => {
    for (const id of ['shiftLength', 'promoMenu', 'riderSay', 'tasteSay', 'repairSign', 'weekFocus', 'goalBoost'] as const) {
      const at = unlockRank(id, P);
      expect(at, id).toBeGreaterThan(0);
      expect([hasUnlock(at - 1, id, P), hasUnlock(at, id, P), hasUnlock(Math.min(at + 1, P.ranks.length - 1), id, P)], id).toEqual([false, true, true]);
    }
  });
  it('수습은 재량이 없고 부점장은 전부 가진다', () => {
    expect(unlocksOf(0, P)).toEqual([]);
    expect(unlocksOf(P.ranks.length - 1, P)).toHaveLength(Object.keys(P.unlocks).length);
  });
  it('근무 점수만으로 정하는 직급 (이관)', () => {
    expect([99, 100, 259, 260, 479, 480, 739, 740, 999, 1000, 99999].map(w => rankByWork(w, P))).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  });
});

describe('근무 길이', () => {
  const N = shiftDef('normal', P), S = shiftDef('short', P);
  it('보통 근무는 영업 시간이 그대로고 피크가 두 번', () => {
    for (const day of [1, 3, tune.weekDays]) expect(shiftLength(dayLength(day, tune), peakLength(day, tune), tune.peak2Start, N)).toEqual({ len: dayLength(day, tune), peak2: true });
  });
  it('짧은 근무는 0.6배고 둘째 피크가 없다 (1일차 90초, 5일차 104초)', () => {
    expect(shiftLength(dayLength(1, tune), peakLength(1, tune), tune.peak2Start, S)).toEqual({ len: 90, peak2: false });
    expect(shiftLength(dayLength(5, tune), peakLength(5, tune), tune.peak2Start, S)).toEqual({ len: 104, peak2: false });
  });
  it('둘째 피크는 끝까지 들어갈 때만 있다: 1초 모자람, 딱 맞음', () => {
    const one = { ...N, lenMul: 1 };
    expect([shiftLength(123, 24, 100, one).peak2, shiftLength(124, 24, 100, one).peak2]).toEqual([false, true]);
  });
  it('체력: 보통은 하루에 1 줄고, 짧게는 그대로, 1 아래로 안 내려간다', () => {
    const ST = { staminaDayCost: Number(tune['staminaDayCost']), staminaSleep: Number(tune['staminaSleep']), staminaStart: Number(tune['staminaStart']) };
    expect([staminaAfter(5, ST, N), staminaAfter(2, ST, N), staminaAfter(1, ST, N)]).toEqual([4, 1, 1]);
    expect([staminaAfter(5, ST, S), staminaAfter(3, ST, S), staminaAfter(1, ST, S)]).toEqual([5, 3, 1]);
  });
  it('근무 점수: 보통 10, 짧게 6. 모르는 길이는 보통', () => {
    expect([N.workPts, S.workPts, shiftDef('long', P)]).toEqual([10, 6, N]);
  });
  it('하루의 근무 점수는 그날 평가로 달라진다: S 15, A 12, B 10, C 7, D 4 (36번)', () => {
    expect(['S', 'A', 'B', 'C', 'D'].map(g => dayWork(g, 'normal', P))).toEqual([15, 12, 10, 7, 4]);
    expect(['S', 'B', 'D'].map(g => dayWork(g, 'short', P))).toEqual([9, 6, 2]);
    expect(dayWork('?', 'normal', P)).toBe(10); // 모르는 등급은 배율 없이
  });
});

describe('새 게임과 이관', () => {
  it('새 게임: 수습, 지갑 30,000, 경험치 0, 사건의 기억 없음', () => {
    const b = blankGrowth(P, RIDERS, SEED);
    expect([b.rank, b.wallet, b.workPts, b.diff, b.today, b.seedBase]).toEqual([0, P.pay.startWallet, 0, 'normal', null, SEED]);
    expect(b.xp).toEqual(zeroXp());
    expect(Object.keys(b.rideCount)).toEqual(RIDERS);
    expect(b.inc.log).toEqual([]);
  });
  it('3주차 2일(끝낸 근무 11일) → 110점, 크루, 지갑 250,000', () => {
    const g = migrateGrowth({ name: '감자', week: 3, day: 2, total: 987600 }, tune.weekDays, RIDERS, P);
    expect([g.workPts, g.workDays, g.rank, g.wallet, g.diff]).toEqual([110, 11, 1, 250000, 'normal']);
    expect([g.xp.assemble, g.xp.cone, g.xp.delivery]).toEqual([264, 240, 216]);
    expect(g.rideCount).toEqual({ [RIDERS[0]]: 6, [RIDERS[1]]: 5 });
  });
  const migrated = (days: number) => migrateGrowth({ name: 'x', week: Math.floor(days / tune.weekDays) + 1, day: (days % tune.weekDays) + 1, total: 0 }, tune.weekDays, RIDERS, P);
  it('이관한 숙련은 시니어 크루까지 그 직급의 숙련 조건을 넘는다 (그 위는 근무 점수가 등급만큼 빨라져 숙련이 뒤따른다)', () => {
    for (const days of [10, 26]) { // 그 직급의 근무 점수를 막 채운 날
      const g = migrated(days);
      expect(g.workDays).toBe(days);
      expect(masterySum(g.xp, LV), `${days}일`).toBeGreaterThanOrEqual(need(g.rank).mastery);
    }
  });
  it('이관 직급은 일한 만큼만 본다: 150일은 부점장, 숙련 합이 모자란 80일도 근무 기준의 직급 (평가·숙련 조건은 보지 않는다)', () => {
    const g = migrated(150);
    expect(g.rank).toBe(P.ranks.length - 1);
    const h = migrated(80);
    expect(h.rank).toBe(rankByWork(800, P));
    expect(masterySum(h.xp, LV)).toBe(28); // 하루 24 × 80일 = 1,920 → 구역마다 Lv4
  });
  it('1주차 1일(아무것도 안 함)은 새 게임과 같다. 시드는 이름·매출·날짜에서 나온다', () => {
    const a = migrateGrowth({ name: '가', week: 1, day: 1, total: 0 }, tune.weekDays, RIDERS, P);
    expect([a.rank, a.workPts, a.wallet, a.xp]).toEqual([0, 0, P.pay.startWallet, zeroXp()]);
    const again = migrateGrowth({ name: '가', week: 1, day: 1, total: 0 }, tune.weekDays, RIDERS, P), other = migrateGrowth({ name: '나', week: 1, day: 1, total: 0 }, tune.weekDays, RIDERS, P);
    expect(again.seedBase).toBe(a.seedBase);
    expect(other.seedBase).not.toBe(a.seedBase);
    expect(Number.isInteger(a.seedBase)).toBe(true);
  });
});

describe('재량: 라이더 바꾸기와 주간 중점', () => {
  const rankOf = (u: string) => P.ranks.findIndex(r => (r.unlock as string[]).includes(u));
  it('라이더 바꾸기는 트레이너부터, 한 주에 perWeek 번', () => {
    const r = rankOf('riderSay');
    expect(riderSwapsLeft(r - 1, 0, P)).toBe(0);
    expect(riderSwapsLeft(r, 0, P)).toBe(P.unlocks.riderSay.perWeek);
    expect(riderSwapsLeft(r, 5, P)).toBe(0);
    expect(canSwapRider(r, P.unlocks.riderSay.perWeek!, false, false, P)).toBe(false);
    expect(canSwapRider(r, P.unlocks.riderSay.perWeek!, true, false, P)).toBe(true); // 오늘 바꾼 것은 되돌릴 수 있다
    expect(canSwapRider(r, 0, false, true, P)).toBe(false); // 사건이 라이더를 정해 둔 날
  });
  it('주간 중점은 트레이너부터: 안 골랐으면 언제든, 골랐으면 월요일에만 바꾼다', () => {
    const r = rankOf('weekFocus');
    expect(canPickFocus(r - 1, 1, null, P)).toBe(false);
    expect([canPickFocus(r, 3, null, P), canPickFocus(r, 3, 'sales', P), canPickFocus(r, 1, 'sales', P)]).toEqual([true, false, true]);
  });
});
