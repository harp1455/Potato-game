import { describe, expect, it } from 'vitest';
import { advanceSeed, createRng, sampleSeed } from '../../src/game/rng';

// 널리 쓰이는 mulberry32 의 원형 (비교 기준)
function reference(a: number) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const SEEDS = [0, 1, 7, 12345, -1, 0x7fffffff, 0x80000000 | 0];
const DRAWS = 2000;

describe('시드 난수 (mulberry32)', () => {
  it('같은 시드는 같은 순서를 낸다', () => {
    for (const seed of SEEDS) {
      const a = createRng(seed), b = createRng(seed);
      for (let i = 0; i < DRAWS; i++) expect(a.next()).toBe(b.next());
      expect(a.seed).toBe(b.seed);
    }
  });
  it('mulberry32 원형과 같은 값을 낸다', () => {
    for (const seed of SEEDS) {
      const a = createRng(seed), ref = reference(seed);
      for (let i = 0; i < DRAWS; i++) expect(a.next()).toBe(ref());
    }
  });
  it('시드 1 의 처음 값 (바뀌면 모든 재생이 달라진다)', () => {
    const r = createRng(1);
    expect([r.next(), r.next(), r.next()]).toEqual([0.6270739405881613, 0.002735721180215478, 0.5274470399599522]);
  });
  it('값은 0 이상 1 미만이다', () => {
    for (const seed of SEEDS) {
      const r = createRng(seed);
      for (let i = 0; i < DRAWS; i++) { const v = r.next(); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); }
    }
  });
  it('상태는 32비트 정수로 남는다 (경계에서 넘쳐도)', () => {
    for (const seed of SEEDS) { const s = advanceSeed(seed); expect(s).toBe(s | 0); }
    expect(advanceSeed(0x7fffffff)).toBeLessThan(0);
  });
  it('다른 시드는 다른 순서를 낸다', () => {
    const a = createRng(1), b = createRng(2);
    const same = Array.from({ length: 20 }, () => a.next() === b.next()).filter(Boolean).length;
    expect(same).toBe(0);
  });
  it('뽑기는 상태를 바꾸지 않는다 (옮기기와 뽑기가 나뉘어 있다)', () => {
    const s = advanceSeed(7);
    expect(sampleSeed(s)).toBe(sampleSeed(s));
  });
  it('고르게 퍼진다: 열 칸 어디에도 치우치지 않는다', () => {
    const r = createRng(7), bins = new Array(10).fill(0), n = 20000;
    for (let i = 0; i < n; i++) bins[Math.floor(r.next() * 10)]++;
    for (const b of bins) expect(Math.abs(b - n / 10)).toBeLessThan(n / 10 * 0.1);
  });
});
