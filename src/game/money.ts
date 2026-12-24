// 돈을 화면에 짧게 적는 규칙. 정확한 금액이 필요한 곳(정산, 사기)은 쓰지 않는다.

/** 원 단위까지 적은 금액. 예: 997500 → '997,500원' */
export function wonFull(n: number): string { return Math.round(n).toLocaleString('en-US') + '원'; }

/**
 * 좁은 칸의 금액: from 원 이상이면 만 원 아래를 버리고 '119만 원' 처럼 적는다. 그 아래는 원 단위까지.
 * 버림이라 실제보다 많아 보이지 않는다. 예: wonShort(1194500) → '119만 원', wonShort(86000) → '86,000원'
 */
export function wonShort(n: number, from = 1_000_000): string {
  if (n < Math.max(10_000, from)) return wonFull(n);
  return Math.floor(n / 10_000).toLocaleString('en-US') + '만 원';
}

/** 영업 화면 매출 칸의 짧은 금액: 만 원 아래 한 자리까지, 버림. 예: 172500 → '17.2만'. 만 원 아래는 원 단위 숫자 그대로. */
export function salesShort(n: number): string {
  if (n < 10_000) return Math.round(n).toLocaleString('en-US');
  return (Math.floor(n / 1_000) / 10).toLocaleString('en-US', { minimumFractionDigits: 1 }) + '만';
}
