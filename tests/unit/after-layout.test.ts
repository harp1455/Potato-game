import { describe, expect, it } from 'vitest';
import { AFTER, afterEnd, afterFit } from '../../src/render/after-layout';

const TOP = 164, BOTTOM = 1262, SAID = 1148; // 화면 아래 끝, 한마디 창이 떠 있을 때의 아래 끝 (scenes/day.ts)

describe('마감 후 카드의 높이 (afterFit)', () => {
  it('카드가 적으면 가장 큰 높이 그대로다', () => {
    expect(afterFit({ rows: 0, big: 2, invite: true }, TOP, BOTTOM)).toEqual({ h: AFTER.max, slimInvite: false });
    expect(afterFit({ rows: 0, big: 0, invite: false }, TOP, BOTTOM)).toEqual({ h: AFTER.max, slimInvite: false });
  });
  it('모자라면 제안하기부터 낮은 줄로 줄인다', () => {
    const f = afterFit({ rows: 1, big: 4, invite: true }, TOP, BOTTOM);
    expect(f.slimInvite).toBe(true); expect(f.h).toBeGreaterThanOrEqual(AFTER.roomy);
  });
  it('실제로 나올 수 있는 어떤 조합도 화면 아래를 넘지 않는다', () => {
    // 회식 0~1줄 + 답 카드 0~2장(크루 둘) + 크루 1~2장 + 제안 받기 0~1장(답 카드가 둘이면 없다) + 제안하기
    for (const bottom of [BOTTOM, SAID]) for (const rows of [0, 1]) for (const card of [0, 1, 2]) for (const crew of [1, 2]) for (const req of [0, 1]) for (const invite of [false, true]) {
      if (card === 2 && (req || crew < 2)) continue;
      if (req && bottom === SAID) continue; // 한마디 창은 제안을 거절한 뒤에 뜬다
      const it = { rows, big: card + crew + req, invite }, f = afterFit(it, TOP, bottom);
      expect(afterEnd(it, f, TOP), JSON.stringify({ it, bottom, f })).toBeLessThanOrEqual(bottom);
      expect(f.h).toBeGreaterThanOrEqual(170);
    }
  });
});
