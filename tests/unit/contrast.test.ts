// 이름표 색 대비 (src/render/contrast.ts). 5단계 화면 비평: 성도·대헌·민준 이름표의 흰 글자가 3:1 언저리였다.
import { describe, expect, it } from 'vitest';

import { contrastRatio, onColor } from '../../src/render/contrast';

// 크루 색은 대본(src/content)에 있다. 비평에서 잰 세 색을 그대로 쓴다 (이 숫자 자체가 시험의 요점).
const CREW_COLORS = ['#ff6b7d', '#ff7a45', '#5b8cff'];

describe('contrastRatio', () => {
  it('gives 21 for black on white and 1 for the same colour', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1);
    expect(contrastRatio('#123456', '#123456')).toBeCloseTo(1, 5);
  });
  it('measures the raw crew colours below 4.5 against white', () => {
    for (const c of CREW_COLORS) expect(contrastRatio(c, '#ffffff')).toBeLessThan(4.5);
  });
});

describe('onColor', () => {
  it('darkens each crew colour until white text reaches 4.5:1', () => {
    for (const c of CREW_COLORS) expect(contrastRatio(onColor(c), '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });
  it('keeps a colour that already passes', () => {
    expect(onColor('#1b2638')).toBe('#1b2638');
  });
  it('returns an unknown format unchanged', () => {
    expect(onColor('rgb(1,2,3)')).toBe('rgb(1,2,3)');
  });
});
