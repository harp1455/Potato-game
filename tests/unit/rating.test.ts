import { describe, expect, it } from 'vitest';
import { GRADES, gradeAffBonus, gradeAtLeast, gradeOf, perfectBonus, rating, riderAffGain } from '../../src/game/rating';
import { tune, tuneWith } from './helpers/tune';

const tally = (o: Partial<{ n: number; qsum: number; wastes: number; perfects: number; pperfects: number }> = {}) => ({ n: 0, qsum: 0, wastes: 0, perfects: 0, ...o });
const N = 10; // 주문 수 (예시)

describe('근무 평가 점수 (rating)', () => {
  it('주문이 하나도 없으면 100', () => expect(rating(tally({ wastes: 3 }), tune)).toBe(100));
  it('전부 빨리 내면 100', () => expect(rating(tally({ n: N, qsum: N }), tune)).toBe(100));
  it('전부 놓치면 0', () => expect(rating(tally({ n: N, qsum: 0 }), tune)).toBe(0));
  it('전부 늦게 내면 slowQuality 만큼', () => expect(rating(tally({ n: N, qsum: N * tune.slowQuality }), tune)).toBeCloseTo(100 * tune.slowQuality));
  it('폐기 한 번에 wastePenalty 만큼 깎인다', () => {
    const base = rating(tally({ n: N, qsum: N * tune.slowQuality }), tune);
    expect(rating(tally({ n: N, qsum: N * tune.slowQuality, wastes: 1 }), tune)).toBeCloseTo(base - tune.wastePenalty);
  });
  it('완벽한 조리 한 번에 perfectPts 만큼 오른다', () => {
    const base = rating(tally({ n: N, qsum: N * tune.slowQuality }), tune);
    expect(rating(tally({ n: N, qsum: N * tune.slowQuality, perfects: 2 }), tune)).toBeCloseTo(base + 2 * tune.perfectPts);
  });
  it('100 을 넘지 않는다', () => expect(rating(tally({ n: N, qsum: N, perfects: 50 }), tune)).toBe(100));
  it('0 아래로 내려가지 않는다', () => expect(rating(tally({ n: N, qsum: 0, wastes: 50 }), tune)).toBe(0));
  it('받은 조정값만 읽는다', () => expect(rating(tally({ n: 1, qsum: 1, wastes: 1 }), { wastePenalty: 40, perfectPts: 0, perfectMax: 0, partnerPerfectMul: 0 })).toBe(60));
});

describe('완벽한 조리의 가산점 (perfectBonus)', () => {
  const T = { perfectPts: 2, partnerPerfectMul: 0.5, perfectMax: 7 };
  it('파트너가 만든 완벽은 partnerPerfectMul 만큼만 친다', () => {
    expect(perfectBonus({ perfects: 1, pperfects: 0 }, T)).toBe(2);
    expect(perfectBonus({ perfects: 0, pperfects: 1 }, T)).toBe(1);
    expect(perfectBonus({ perfects: 1, pperfects: 2 }, T)).toBe(4);
  });
  it('하루에 perfectMax 까지만 오른다', () => {
    expect(perfectBonus({ perfects: 3, pperfects: 1 }, T)).toBe(7);
    expect(perfectBonus({ perfects: 40, pperfects: 40 }, T)).toBe(7);
  });
  it('파트너의 완벽을 세지 않은 예전 기록도 읽는다', () => expect(perfectBonus({ perfects: 2 }, T)).toBe(4));
  it('상한만으로는 등급이 두 단계 뛰지 않는다 (data/config.json)', () => expect(tune.perfectMax).toBeLessThan(tune.gradeS - tune.gradeB));
});

describe('등급 (gradeOf)', () => {
  const steps: ['S' | 'A' | 'B' | 'C', number, string][] = [['S', tune.gradeS, 'A'], ['A', tune.gradeA, 'B'], ['B', tune.gradeB, 'C'], ['C', tune.gradeC, 'D']];
  it.each(steps)('%s: 문턱부터 그 등급, 바로 아래는 한 등급 아래', (grade, at, below) => {
    expect(gradeOf(at, tune)).toBe(grade);
    expect(gradeOf(at - 0.01, tune)).toBe(below);
  });
  it('0 점은 D, 100 점은 S', () => {
    expect(gradeOf(0, tune)).toBe('D');
    expect(gradeOf(100, tune)).toBe('S');
  });
  it('문턱은 오름차순이고 100 이하다 (data/config.json)', () => {
    expect(tune.gradeC).toBeLessThan(tune.gradeB);
    expect(tune.gradeB).toBeLessThan(tune.gradeA);
    expect(tune.gradeA).toBeLessThan(tune.gradeS);
    expect(tune.gradeS).toBeLessThanOrEqual(100);
  });
  it('문턱은 받은 값을 쓴다', () => expect(gradeOf(50, tuneWith({ gradeS: 50 }))).toBe('S'));
  it('등급 순서: D 가 가장 낮고 S 가 가장 높다', () => {
    expect(GRADES[0]).toBe('D');
    expect(GRADES.at(-1)).toBe('S');
    expect(gradeAtLeast('A', 'A')).toBe(true);
    expect(gradeAtLeast('S', 'A')).toBe(true);
    expect(gradeAtLeast('B', 'A')).toBe(false);
  });
});

describe('평가에 따른 호감도', () => {
  it('S, A, B 만 보너스를 받는다', () => {
    expect(gradeAffBonus('S', tune)).toBe(tune.affS);
    expect(gradeAffBonus('A', tune)).toBe(tune.affA);
    expect(gradeAffBonus('B', tune)).toBe(tune.affB);
    expect(gradeAffBonus('C', tune)).toBe(0);
    expect(gradeAffBonus('D', tune)).toBe(0);
  });
  it('높은 등급일수록 적지 않게 받는다 (data/config.json)', () => {
    expect(tune.affS).toBeGreaterThanOrEqual(tune.affA);
    expect(tune.affA).toBeGreaterThanOrEqual(tune.affB);
  });
  it('라이더: 배달 riderAffPer 건마다 1, riderAffMax 까지', () => {
    expect(riderAffGain(0, tune)).toBe(0);
    expect(riderAffGain(tune.riderAffPer - 1, tune)).toBe(0);
    expect(riderAffGain(tune.riderAffPer, tune)).toBe(1);
    expect(riderAffGain(tune.riderAffPer * tune.riderAffMax, tune)).toBe(tune.riderAffMax);
    expect(riderAffGain(tune.riderAffPer * (tune.riderAffMax + 5), tune)).toBe(tune.riderAffMax);
  });
});
