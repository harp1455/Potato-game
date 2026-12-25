import { describe, expect, it } from 'vitest';
import * as sh from '../../src/game/shift';
import { PROGRESSION } from '../../src/game/data';
import { tune } from './helpers/tune';

const BASIC = ['bun', 'patty', 'pickle', 'gold', 'bun'], NO_PICKLE = ['bun', 'patty', 'gold', 'bun'], DOUBLE = ['bun', 'patty', 'cheese', 'patty', 'pickle', 'ketchup', 'bun'];
const RECS = [BASIC, NO_PICKLE, DOUBLE];

describe('잘못 쌓은 버거 (stackOk, wrongDepth, expectedNext)', () => {
  it('빈 접시와 어느 레시피의 앞부분이든 맞는 접시는 괜찮다', () => {
    expect(sh.stackOk([], RECS)).toBe(true);
    expect(sh.stackOk(['bun', 'patty'], RECS)).toBe(true);
    expect(sh.stackOk(['bun', 'patty', 'cheese'], RECS)).toBe(true);
  });
  it('피클 빼기도 레시피 하나다: 피클 없이 소스를 올려도 틀린 것이 아니다', () => {
    expect(sh.stackOk(['bun', 'patty', 'gold'], RECS)).toBe(true);
    expect(sh.stackOk(['bun', 'patty', 'gold'], [BASIC])).toBe(false);
  });
  it('어느 레시피와도 안 맞으면 그 순간 틀린 것이다', () => {
    expect(sh.stackOk(['bun', 'pickle'], RECS)).toBe(false);
    expect(sh.stackOk(['patty'], RECS)).toBe(false);
  });
  it('레시피보다 길어도 틀린 것이다', () => expect(sh.stackOk([...NO_PICKLE, 'bun'], [NO_PICKLE])).toBe(false));
  it('몇 장을 빼야 하는지 센다', () => {
    expect(sh.wrongDepth(['bun', 'patty'], RECS)).toBe(0);
    expect(sh.wrongDepth(['bun', 'pickle'], RECS)).toBe(1);
    expect(sh.wrongDepth(['bun', 'pickle', 'gold', 'cheese'], RECS)).toBe(3);
    expect(sh.wrongDepth(['cheese'], RECS)).toBe(1);
  });
  it('올렸어야 할 재료는 앞에 넣은 레시피(주문이 남은 버거)를 따른다', () => {
    expect(sh.expectedNext(['bun', 'pickle'], RECS)).toBe('patty');
    expect(sh.expectedNext(['bun', 'patty', 'ketchup'], [DOUBLE, BASIC])).toBe('cheese');
    expect(sh.expectedNext(['bun', 'patty', 'ketchup'], [BASIC, DOUBLE])).toBe('pickle');
    expect(sh.expectedNext(['bun', 'patty', 'gold', 'cheese'], RECS)).toBe('bun');
  });
  it('맞는 접시에는 할 말이 없다', () => expect(sh.expectedNext(['bun', 'patty'], RECS)).toBeNull());
});

describe('되돌리기 횟수 (undoCount)', () => {
  const perk = PROGRESSION.mastery.perks.assemble.find(p => p.id === 'undo')!;
  it('숙련이 없어도 처음부터 쓸 수 있고, 숙련의 편의가 있으면 더 많다', () => {
    expect(sh.undoCount(tune.undoBase, 0)).toBeGreaterThan(0);
    expect(sh.undoCount(tune.undoBase, perk.uses!)).toBe(tune.undoBase + perk.uses!);
  });
  it('설명 글의 횟수가 데이터와 같다', () => expect(perk.desc).toContain(`${perk.uses}번 더`));
});

describe('파트너와 같이 하기', () => {
  it('첫날 감자튀김은 플레이어 몫이고, 이튿날부터는 담당대로다', () => {
    expect(sh.partnerJobs(['patty', 'fries'], true)).toEqual(['patty']);
    expect(sh.partnerJobs(['patty', 'fries'], false)).toEqual(['patty', 'fries']);
  });
  it('파트너의 완벽은 every 번에 한 번, 0 이면 없다', () => {
    expect([1, 2, 3, 4].map(n => sh.partnerPerfect(n, 2))).toEqual([false, true, false, true]);
    expect(sh.partnerPerfect(4, 0)).toBe(false);
  });
  it('같이 하면 혼자 할 때보다 빠르다. 지친 날의 느려짐은 그대로 곱한다', () => {
    expect(sh.cookMul(1, false, tune)).toBe(1);
    expect(sh.cookMul(1, true, tune)).toBeLessThan(1);
    expect(sh.cookMul(1.3, true, { coopCook: 0.5 })).toBeCloseTo(0.65);
  });
});

describe('도움 게이지 (helpRate, helpDelay)', () => {
  const calm = { stage: 0, peak: false, tired: false, tense: false }, rate = (o: Partial<typeof calm>) => sh.helpRate({ ...calm, ...o }, tune);
  it('평소에는 helpCharge 초에 가득 찬다', () => expect(rate({}) * tune.helpCharge).toBeCloseTo(1));
  it('가까울수록, 피크일수록 빠르다', () => {
    expect(rate({ stage: 3 })).toBeGreaterThan(rate({ stage: 1 }));
    expect(rate({ peak: true })).toBeGreaterThan(rate({}));
  });
  it('지친 날과 서먹한 날은 느리지만 멈추지는 않는다', () => {
    expect(rate({ tired: true })).toBeLessThan(rate({}));
    expect(rate({ tense: true })).toBeLessThan(rate({}));
    expect(rate({ tired: true, tense: true })).toBeGreaterThan(rate({}) / 2);
  });
  it('서먹한 날에만 자동 도움이 늦는다', () => {
    expect(sh.helpDelay(false, tune)).toBe(0);
    expect(sh.helpDelay(true, tune)).toBe(tune.tenseHelpLate);
  });
});

describe('지친 날 (isTired)', () => {
  it('문턱 이하면 지친 날이고, 그날 조리는 눈에 띄게 느리다', () => {
    expect(sh.isTired(tune.staminaLow, tune)).toBe(true);
    expect(sh.isTired(tune.staminaLow + 1, tune)).toBe(false);
    expect(tune.tiredSlow).toBeGreaterThanOrEqual(1.2);
  });
});

describe('피크 직전의 눈 맞춤 (eyeContact)', () => {
  const T = { eyeBefore: 5 }, PEAKS = [50, 100];
  it('피크 직전 eyeBefore 초 동안에만', () => {
    expect(sh.eyeContact(44.9, PEAKS, 0, T)).toBe(-1);
    expect(sh.eyeContact(45, PEAKS, 0, T)).toBe(0);
    expect(sh.eyeContact(50, PEAKS, 0, T)).toBe(-1);
  });
  it('피크마다 한 번: 이미 마주친 피크는 건너뛴다', () => {
    expect(sh.eyeContact(46, PEAKS, 1, T)).toBe(-1);
    expect(sh.eyeContact(96, PEAKS, 1, T)).toBe(1);
    expect(sh.eyeContact(96, PEAKS, 0, T)).toBe(1); // 첫 번째를 놓쳤어도 두 번째는 온다
    expect(sh.eyeContact(96, PEAKS, 2, T)).toBe(-1);
  });
});

describe('알림의 우선순위 (pushToast, pullToast)', () => {
  const HOLD = 1.6, toast = (kind: string, age = 0, t = 2.4) => ({ text: kind, kind, age, t });
  it('막 뜬 나쁜 알림은 좋은 알림에 덮이지 않고, 좋은 알림은 기다린다', () => {
    const r = sh.pushToast(toast('bad', 0.2), null, toast('good'), HOLD);
    expect(r.cur.kind).toBe('bad');
    expect(r.wait!.kind).toBe('good');
  });
  it('지킬 시간이 지나면 기다리던 알림이 뜬다', () => {
    expect(sh.pullToast(toast('bad', 1), toast('good'), HOLD).cur.kind).toBe('bad');
    const r = sh.pullToast(toast('bad', 1.7), toast('good'), HOLD);
    expect(r.cur.kind).toBe('good');
    expect(r.wait).toBeNull();
  });
  it('나쁜 알림끼리는 새것이 바로 뜨고, 기다리던 것은 남는다', () => {
    const w = toast('good'), r = sh.pushToast({ ...toast('bad', 0.2), text: '옛것' }, w, { ...toast('bad'), text: '새것' }, HOLD);
    expect(r.cur.text).toBe('새것');
    expect(r.wait).toBe(w);
  });
  it('나쁜 알림이 아니면 늘 새것으로 바뀐다', () => {
    expect(sh.pushToast(toast('good', 0.1), null, toast('info'), HOLD).cur.kind).toBe('info');
    expect(sh.pushToast(toast('bad', 0.1, 0), null, toast('info'), HOLD).cur.kind).toBe('info'); // 이미 사라진 알림
  });
});
