import { describe, expect, it } from 'vitest';
import { REL_MAX, closeness, relCuts, relIdx } from '../../src/game/relationship';
import { STORY } from '../../src/content/index';
import { tune, tuneWith } from './helpers/tune';

describe('관계 단계 (relIdx)', () => {
  it('문턱 바로 아래는 앞 단계, 문턱부터 그 단계', () => {
    const steps = [tune.rel1, tune.rel2, tune.rel3];
    steps.forEach((at, i) => {
      expect(relIdx(at - 1, tune)).toBe(i);
      expect(relIdx(at, tune)).toBe(i + 1);
      expect(relIdx(at + 1, tune)).toBe(i + 1);
    });
  });
  it('0 과 음수는 첫 단계, 아주 큰 값은 마지막 단계', () => {
    expect(relIdx(0, tune)).toBe(0);
    expect(relIdx(-5, tune)).toBe(0);
    expect(relIdx(tune.rel3 * 100, tune)).toBe(REL_MAX);
  });
  it('문턱은 오름차순이다 (data/config.json)', () => {
    expect(tune.rel1).toBeLessThan(tune.rel2);
    expect(tune.rel2).toBeLessThan(tune.rel3);
  });
  it('받은 조정값만 읽는다', () => {
    const t = tuneWith({ rel1: 1, rel2: 2, rel3: 3 });
    expect([0, 1, 2, 3, 4].map(a => relIdx(a, t))).toEqual([0, 1, 2, 3, 3]);
  });
  it('같은 단계의 문턱에 선 라이더와 파트너는 똑같이 가깝다 (closeness)', () => {
    const p = relCuts(tune, false), r = relCuts(tune, true);
    p.forEach((at, i) => expect(closeness(r[i], tune, true)).toBeCloseTo(closeness(at, tune), 5));
    expect(closeness(r[2], tune, true)).toBeGreaterThan(closeness(p[2] - 1, tune)); // 사귈 만큼 가까운 라이더가 호감도 숫자만 큰 파트너에게 밀리지 않는다
    expect(closeness(0, tune, true)).toBe(0);
  });
  it('단계마다 이름과 크루의 속마음이 있다 (대본)', () => {
    expect(STORY.rel).toHaveLength(REL_MAX + 1);
    for (const id of Object.keys(STORY.crew)) expect(STORY.crew[id].mind, id).toHaveLength(REL_MAX + 1);
  });
  it('길·서운함 판 속마음과 주간 평가가 크루마다 다 있다 (A.4)', () => {
    for (const id of Object.keys(STORY.crew)) {
      const c = STORY.crew[id];
      for (const k of ['held', 'dating', 'friend', 'strain'] as const) expect(c.mindR?.[k], `${id}.mindR.${k}`).toBeTruthy();
      for (const k of ['dating', 'friend', 'strain'] as const) expect(c.weeklyR?.[k], `${id}.weeklyR.${k}`).toBeTruthy();
    }
  });
});
