// 난이도(src/game/difficulty.ts): 보통은 항등, 어려움·아주 어려움의 배율과 상한 (설계 3.9, 4.5, 인수 기준 1~2).
import { describe, expect, it } from 'vitest';
import { applyDifficulty, difficultyOf, isDifficulty } from '../../src/game/difficulty';
import { gradeOf } from '../../src/game/rating';
import { orderPool, patienceOf, spawnGap } from '../../src/game/orders';
import type { DifficultyData } from '../../src/game/growth-types';
import { DIFFICULTY, tune } from './helpers/growth';

const NORMAL = DIFFICULTY.levels.normal, HARD = DIFFICULTY.levels.hard, EXPERT = DIFFICULTY.levels.expert;
const OPEN = { cone: true, double: true, season: true };

describe('보통 난이도는 항등이다', () => {
  const out = applyDifficulty(tune, NORMAL, DIFFICULTY);
  it('모든 조정값이 data/config.json 과 완전히 같다', () => {
    expect(out).toEqual(tune);
    for (const k of Object.keys(tune)) expect(Object.is(out[k], tune[k]), k).toBe(true);
    expect(Object.keys(out)).toEqual(Object.keys(tune));
  });
  it('받은 객체를 고치지 않고 새 객체를 돌려준다', () => {
    const before = JSON.stringify(tune);
    const hard = applyDifficulty(tune, HARD, DIFFICULTY);
    expect(hard).not.toBe(tune);
    expect(JSON.stringify(tune)).toBe(before);
  });
  it('규칙의 결과가 그대로다: 손님 간격, 인내, 주문 가중치, 등급 문턱', () => {
    for (const week of [1, 3, 12]) for (const peak of [false, true]) expect(spawnGap(peak, week, out)).toBe(spawnGap(peak, week, tune));
    for (const peak of [false, true]) expect(patienceOf({ peak, day: 3, week: 2 }, out)).toBe(patienceOf({ peak, day: 3, week: 2 }, tune));
    expect(orderPool(OPEN, out)).toEqual(orderPool(OPEN, tune));
    for (const score of [tune.gradeC, tune.gradeB, tune.gradeA, tune.gradeS]) expect(gradeOf(score, out)).toBe(gradeOf(score, tune));
  });
  it('조정값이 상한을 넘어 있어도(조정 패널) 보통은 건드리지 않는다', () => {
    const over = { ...tune, deliveryRate: DIFFICULTY.chanceCap.deliveryRate + 0.2, gradeS: DIFFICULTY.gradeCap.gradeS + 1 };
    expect(applyDifficulty(over, NORMAL, DIFFICULTY)).toEqual(over);
  });
  it('기본 난이도가 보통이고, 모르는 id 는 기본으로 간다', () => {
    expect(DIFFICULTY.default).toBe('normal');
    expect(difficultyOf('nightmare', DIFFICULTY)).toBe(NORMAL);
    expect(difficultyOf('hard', DIFFICULTY)).toBe(HARD);
    expect([isDifficulty('expert', DIFFICULTY), isDifficulty('nightmare', DIFFICULTY), isDifficulty(3, DIFFICULTY)]).toEqual([true, false, false]);
  });
});

describe('어려움', () => {
  const T = applyDifficulty(tune, HARD, DIFFICULTY);
  it('손님 간격: 한산할 때 8.5 × 0.88', () => {
    expect(spawnGap(false, 1, T)).toBeCloseTo(tune.spawnCalm * HARD.spawnMul, 10);
    expect(spawnGap(true, 1, T)).toBeCloseTo(tune.spawnPeak * HARD.spawnMul, 10);
  });
  it('인내: 바닥값까지 같은 배율', () => {
    expect(patienceOf({ peak: false, day: 1, week: 1 }, T)).toBeCloseTo(tune.patienceCalm * HARD.patienceMul, 10);
    expect(T.patienceMin).toBeCloseTo(tune.patienceMin * HARD.patienceMul, 10);
  });
  it('평가 문턱이 2 오른다: 문턱의 아래, 같음, 위', () => {
    const s = tune.gradeS + HARD.gradeShift;
    expect([gradeOf(s - 1, T), gradeOf(s, T), gradeOf(s + 1, T)]).toEqual(['A', 'S', 'S']);
    expect(gradeOf(tune.gradeS + 1, T)).toBe('A'); // 보통이면 S 였을 93점
    expect(gradeOf(tune.gradeS + 1, tune)).toBe('S');
    expect([T.gradeA, T.gradeB, T.gradeC]).toEqual([tune.gradeA + 2, tune.gradeB + 2, tune.gradeC + 2]);
  });
  it('복잡한 주문의 가중치만 오른다', () => {
    for (const k of DIFFICULTY.complexKeys) expect(T[k], k).toBeCloseTo(tune[k] * HARD.complexMul, 10);
    expect([T.wBurger, T.wFries, T.wCone, T.wSeason]).toEqual([tune.wBurger, tune.wFries, tune.wCone, tune.wSeason]);
  });
  it('배달 비율, 피클 빼기 확률, 콘 노즐 속도', () => {
    expect(T.deliveryRate).toBeCloseTo(tune.deliveryRate * HARD.deliveryMul, 10);
    expect(T.customChance).toBeCloseTo(tune.customChance * HARD.customMul, 10);
    expect(T.coneSpeed).toBeCloseTo(tune.coneSpeed * HARD.coneSpeedMul, 10);
    expect(T.coneSpeedCap).toBeCloseTo(tune.coneSpeedCap * HARD.coneSpeedMul, 10);
  });
  it('난이도가 닿지 않는 값은 그대로다 (값, 조리 시간, 팁)', () => {
    for (const k of ['priceBurger', 'grillTime', 'fryTime', 'fryPerfect', 'tipFast', 'dayLen', 'peakLen', 'fastFrac', 'weekSpawnFloor']) expect(T[k], k).toBe(tune[k]);
  });
});

describe('아주 어려움과 상한', () => {
  it('보통 < 어려움 < 아주 어려움 순서로 빡빡해진다', () => {
    const h = applyDifficulty(tune, HARD, DIFFICULTY), e = applyDifficulty(tune, EXPERT, DIFFICULTY);
    expect(e.spawnCalm).toBeLessThan(h.spawnCalm); expect(h.spawnCalm).toBeLessThan(tune.spawnCalm);
    expect(e.patiencePeak).toBeLessThan(h.patiencePeak); expect(e.gradeS).toBeGreaterThan(h.gradeS);
  });
  it('확률과 문턱은 상한에서 멈춘다: 바로 아래, 같음, 넘김', () => {
    const cap = DIFFICULTY.chanceCap.deliveryRate, capS = DIFFICULTY.gradeCap.gradeS;
    const with_ = (deliveryMul: number, gradeShift: number) => applyDifficulty(tune, { ...EXPERT, deliveryMul, gradeShift }, DIFFICULTY);
    const exact = cap / tune.deliveryRate;
    expect(with_(exact * 0.99, 0).deliveryRate).toBeLessThan(cap);
    expect(with_(exact, 0).deliveryRate).toBeCloseTo(cap, 10);
    expect(with_(exact * 3, 0).deliveryRate).toBe(cap);
    expect([with_(1, capS - tune.gradeS - 1).gradeS, with_(1, capS - tune.gradeS).gradeS, with_(1, capS - tune.gradeS + 5).gradeS]).toEqual([capS - 1, capS, capS]);
  });
  it('어느 난이도에도 급여·경험치 배율이 1 이상이다 (어려운 만큼 더 받는다)', () => {
    for (const id of DIFFICULTY.order) { expect(DIFFICULTY.levels[id].wageMul).toBeGreaterThanOrEqual(1); expect(DIFFICULTY.levels[id].xpMul).toBeGreaterThanOrEqual(1); }
  });
  it('조정값에 없는 키는 만들지 않는다', () => {
    const small = { spawnCalm: 8 }, data: DifficultyData = DIFFICULTY;
    expect(applyDifficulty(small, EXPERT, data)).toEqual({ spawnCalm: 8 * EXPERT.spawnMul });
  });
});
