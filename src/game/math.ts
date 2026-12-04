// 규칙이 같이 쓰는 셈

/** v 를 a 이상 b 이하로 자른다. */
export function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

/** 100원 단위로 반올림한다. */
export function round100(v: number): number {
  return Math.round(v / 100) * 100;
}
