import { describe, expect, it } from 'vitest';
import { DELIVERY_MAX_ITEMS, inPeak, orderPool, patienceOf, pickWeighted, servedFast, spawnGap, type Weighted } from '../../src/game/orders';
import { peakLength } from '../../src/game/calendar';
import { ITEMS } from '../../src/game/menu';
import { createRng } from '../../src/game/rng';
import { tune, tuneWith } from './helpers/tune';

const EPS = 1e-6;
const ALL = { cone: true, double: true, season: true }, NONE = { cone: false, double: false, season: false };

describe('피크 구간 (inPeak)', () => {
  const len = peakLength(1, tune);
  it.each([['첫 번째', tune.peak1Start], ['두 번째', tune.peak2Start]])('%s 피크: 시작은 포함, 끝은 제외', (_, start) => {
    expect(inPeak(start - EPS, len, tune)).toBe(false);
    expect(inPeak(start, len, tune)).toBe(true);
    expect(inPeak(start + len - EPS, len, tune)).toBe(true);
    expect(inPeak(start + len, len, tune)).toBe(false);
  });
  it('문을 열자마자와 두 피크 사이는 한산하다', () => {
    expect(inPeak(0, len, tune)).toBe(false);
    expect(inPeak((tune.peak1Start + len + tune.peak2Start) / 2, len, tune)).toBe(false);
  });
  it('가장 긴 피크도 두 번째 피크와 겹치지 않는다 (data/config.json)', () => {
    expect(tune.peak1Start + peakLength(tune.weekDays, tune)).toBeLessThanOrEqual(tune.peak2Start);
  });
  it('시작 시각은 받은 값을 쓴다', () => expect(inPeak(5, 10, { peak1Start: 0, peak2Start: 100 })).toBe(true));
});

describe('가중 뽑기 (pickWeighted)', () => {
  const pool: Weighted<string>[] = [['a', 1], ['b', 2], ['c', 1]];
  it('난수 구간이 가중치에 비례한다 (경계 포함)', () => {
    expect(pickWeighted(pool, 0)).toBe('a');
    expect(pickWeighted(pool, 0.25 - EPS)).toBe('a');
    expect(pickWeighted(pool, 0.25)).toBe('b');
    expect(pickWeighted(pool, 0.75 - EPS)).toBe('b');
    expect(pickWeighted(pool, 0.75)).toBe('c');
    expect(pickWeighted(pool, 1 - EPS)).toBe('c');
  });
  it('가중치가 0 인 것은 뽑히지 않는다', () => {
    const p: Weighted<string>[] = [['never', 0], ['always', 3]];
    for (const r of [0, 0.5, 1 - EPS]) expect(pickWeighted(p, r)).toBe('always');
  });
  it('많이 뽑으면 가중치 비율에 가까워진다', () => {
    const r = createRng(7), n = 20000, count: Record<string, number> = { a: 0, b: 0, c: 0 };
    for (let i = 0; i < n; i++) count[pickWeighted(pool, r.next())]++;
    expect(count.b / n).toBeCloseTo(0.5, 1);
    expect(count.a / n).toBeCloseTo(0.25, 1);
  });
  it('같은 난수는 같은 것을 뽑는다', () => expect(pickWeighted(pool, 0.4)).toBe(pickWeighted(pool, 0.4)));
});

describe('주문 목록 (orderPool)', () => {
  const kinds = (open: typeof ALL) => orderPool(open, tune).map(p => p[0].join('+'));
  it('처음에는 버거, 세트, 감자튀김만', () => expect(kinds(NONE)).toEqual(['burger', 'burger+fries+drink', 'fries']));
  it('콘이 열리면 콘 주문이 더해진다', () => expect(kinds({ ...NONE, cone: true })).toEqual(expect.arrayContaining(['cone', 'burger+cone'])));
  it('닫힌 메뉴는 어떤 주문에도 없다', () => {
    const items = orderPool({ ...NONE, cone: true }, tune).flatMap(p => p[0]);
    expect(items).not.toContain('double');
    expect(items).not.toContain('season');
    expect(orderPool(NONE, tune).flatMap(p => p[0])).not.toContain('cone');
  });
  it('다 열리면 모든 종류가 있고, 아는 메뉴만 나온다', () => {
    const pool = orderPool(ALL, tune);
    for (const id of pool.flatMap(p => p[0])) expect(ITEMS).toContain(id);
    for (const id of ['burger', 'double', 'season', 'fries', 'drink', 'cone']) expect(pool.flatMap(p => p[0])).toContain(id);
  });
  it('가중치는 조정값 그대로다', () => {
    const pool = orderPool(ALL, tune), w = (k: string) => pool.find(p => p[0].join('+') === k)![1];
    expect(w('burger')).toBe(tune.wBurger);
    expect(w('burger+fries+drink')).toBe(tune.wSet);
    expect(w('double+fries+drink')).toBe(tune.wDoubleSet);
    expect(w('season')).toBe(tune.wSeason);
  });
  it('열린 메뉴만으로도 뽑을 것이 있다 (가중치의 합이 0 보다 크다)', () => {
    expect(orderPool(NONE, tune).reduce((a, p) => a + p[1], 0)).toBeGreaterThan(0);
  });
  it('배달 주문은 두 주문을 합쳐도 선반 넷을 넘지 않게 자른다', () => {
    const longest = Math.max(...orderPool(ALL, tune).map(p => p[0].length));
    expect(longest * 2).toBeGreaterThan(DELIVERY_MAX_ITEMS); // 자르는 일이 실제로 생긴다
    expect(DELIVERY_MAX_ITEMS).toBe(4);
  });
  it('가중치는 받은 값을 쓴다', () => expect(orderPool(NONE, tuneWith({ wFries: 9 }))[2][1]).toBe(9));
});

describe('기다려 주는 시간 (patienceOf)', () => {
  const first = { peak: false, day: 1, week: 1 };
  it('첫날 한산할 때는 patienceCalm, 피크에는 patiencePeak', () => {
    expect(patienceOf(first, tune)).toBe(tune.patienceCalm);
    expect(patienceOf({ ...first, peak: true }, tune)).toBe(tune.patiencePeak);
  });
  it('날과 주가 지날수록 줄어든다', () => {
    expect(patienceOf({ ...first, day: 2 }, tune)).toBe(tune.patienceCalm - tune.patienceDayDrop);
    expect(patienceOf({ ...first, week: 2 }, tune)).toBe(tune.patienceCalm - tune.patienceWeekDrop);
  });
  it('patienceMin 아래로는 내려가지 않는다', () => {
    expect(patienceOf({ peak: true, day: tune.weekDays, week: 1000 }, tune)).toBe(tune.patienceMin);
  });
  it('파트너 특기는 바닥값에도 곱해진다', () => {
    expect(patienceOf({ peak: true, day: 1, week: 1000, patienceMul: 1.5 }, tune)).toBe(tune.patienceMin * 1.5);
  });
  it('배달은 더 오래 기다리고, 그 라이더면 더 오래', () => {
    const d = patienceOf({ ...first, delivery: true }, tune), b = patienceOf({ ...first, delivery: true, riderBoost: true }, tune);
    expect(d).toBeCloseTo(tune.patienceCalm * tune.deliveryPatience);
    expect(b).toBeCloseTo(tune.patienceCalm * tune.deliveryPatience * tune.riderPatienceMul);
  });
  it('매장 주문에는 라이더가 영향을 주지 않는다', () => expect(patienceOf({ ...first, riderBoost: true }, tune)).toBe(tune.patienceCalm));
  it('안내 주문은 두 배', () => expect(patienceOf({ ...first, teach: true }, tune)).toBe(tune.patienceCalm * 2));
});

describe('손님 간격 (spawnGap)', () => {
  it('첫 주: 한산할 때 spawnCalm, 피크에 spawnPeak', () => {
    expect(spawnGap(false, 1, tune)).toBe(tune.spawnCalm);
    expect(spawnGap(true, 1, tune)).toBe(tune.spawnPeak);
  });
  it('주마다 weekSpawnMul 배로 짧아진다', () => expect(spawnGap(false, 2, tune)).toBeCloseTo(tune.spawnCalm * tune.weekSpawnMul));
  it('weekSpawnFloor 배 아래로는 줄지 않는다', () => {
    expect(spawnGap(true, 1000, tune)).toBeCloseTo(tune.spawnPeak * tune.weekSpawnFloor);
    expect(spawnGap(false, 1000, tune)).toBeCloseTo(tune.spawnCalm * tune.weekSpawnFloor);
  });
  it('피크에는 한산할 때보다 손님이 자주 온다 (data/config.json)', () => expect(tune.spawnPeak).toBeLessThan(tune.spawnCalm));
});

describe('빨리 냈는가 (servedFast)', () => {
  const max = 40; // 예시 인내
  it('남은 인내가 fastFrac 과 같으면 빠른 것', () => expect(servedFast(max * tune.fastFrac, max, tune.fastFrac)).toBe(true));
  it('그보다 조금이라도 모자라면 늦은 것', () => expect(servedFast(max * tune.fastFrac - EPS, max, tune.fastFrac)).toBe(false));
  it('바로 내면 빠른 것', () => expect(servedFast(max, max, tune.fastFrac)).toBe(true));
});
