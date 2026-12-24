import { describe, expect, it } from 'vitest';
import { wonFull, wonShort } from '../../src/game/money';

describe('좁은 칸의 금액 (wonShort)', () => {
  it('백만 원부터는 만 원 단위로 줄인다', () => {
    expect(wonShort(999_999)).toBe('999,999원');
    expect(wonShort(1_000_000)).toBe('100만 원');
    expect(wonShort(1_194_500)).toBe('119만 원');
  });
  it('버림이라 가진 돈보다 많아 보이지 않는다', () => expect(wonShort(1_199_999)).toBe('119만 원'));
  it('천만 원이 넘으면 쉼표를 넣는다', () => expect(wonShort(12_345_678)).toBe('1,234만 원'));
  it('줄이기 시작하는 금액을 바꿀 수 있다', () => {
    expect(wonShort(997_500, 100_000)).toBe('99만 원');
    expect(wonShort(86_000, 100_000)).toBe('86,000원');
    expect(wonShort(500, 0)).toBe('500원'); // 만 원 아래는 언제나 원 단위
  });
  it('원 단위 금액은 반올림한다', () => expect(wonFull(1234.6)).toBe('1,235원'));
});
