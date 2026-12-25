// 사이에 따라 달라지는 짧은 말 고르기 (src/game/lines.ts, 24·27·39번): 어떤 판을 쓰는가, 같은 줄을 되풀이하지 않는가.
import { describe, expect, it } from 'vitest';
import { FRIEND_STAGE, linePool, lineStage, nextLine } from '../../src/game/lines';
import type { LineSet, LineState } from '../../src/game/lines';

const st = (over: Partial<LineState> = {}): LineState => ({ stage: 0, dating: false, tense: false, ...over });
const SET: LineSet = { base: ['처음'], r1: ['신뢰'], r3: ['호감'], dating: ['연인'], tense: ['다툼'] };

describe('어떤 판을 쓰는가 (linePool)', () => {
  it('관계 단계부터 그 판을 쓰고, 없는 단계는 바로 아래 판으로 내려간다', () => {
    expect([0, 1, 2, 3].map(stage => linePool(SET, st({ stage }))[0])).toEqual(['처음', '신뢰', '신뢰', '호감']);
  });
  it('사귀는 동안은 연인 판, 다투는 동안은 다툼 판이 먼저다', () => {
    expect(linePool(SET, st({ stage: 3, dating: true }))).toEqual(['연인']);
    expect(linePool(SET, st({ stage: 3, dating: true, tense: true }))).toEqual(['다툼']);
  });
  it('다툼 판이 없으면 말하지 않는다 (다툰 날에 평소의 다정한 말이 나오지 않게)', () => {
    expect(linePool({ base: 'a', r3: 'b', dating: 'c' }, st({ stage: 3, dating: true, tense: true }))).toEqual([]);
    expect(linePool('한 줄', st({ tense: true }))).toEqual(['한 줄']); // 판을 나누지 않은 줄은 그대로
  });
  it('친구로 정한 사이는 r2 까지만 쓴다 (r3 은 설레는 줄)', () => {
    expect([0, 1, 2, 3].map(k => lineStage(k, 'friend'))).toEqual([0, 1, FRIEND_STAGE, FRIEND_STAGE]);
    expect([0, 3].map(k => lineStage(k, 'none'))).toEqual([0, 3]);
    expect(linePool(SET, st({ stage: lineStage(3, 'friend') }))).toEqual(['신뢰']);
  });
  it('줄 하나, 목록, 없음도 받는다', () => {
    expect([linePool('한 줄', st()), linePool(['a', 'b'], st({ stage: 3 })), linePool(undefined, st()), linePool({ base: [] }, st())]).toEqual([['한 줄'], ['a', 'b'], [], []]);
  });
});

describe('다음 줄 (nextLine)', () => {
  it('덜 쓴 줄부터 돌아가며, 모두 cap 번 쓰면 말하지 않는다', () => {
    const used: Record<string, number> = {}, got = Array.from({ length: 7 }, () => nextLine(['a', 'b', 'c'], used, 1, 2));
    expect(got).toEqual(['b', 'c', 'a', 'b', 'c', 'a', null]);
    expect(used).toEqual({ a: 2, b: 2, c: 2 });
  });
  it('빈 목록이면 null, 시작 자리는 음수여도 된다', () => {
    expect(nextLine([], {}, 0, 2)).toBeNull();
    expect(nextLine(['a', 'b'], {}, -1, 1)).toBe('b');
  });
});
