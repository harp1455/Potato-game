// 색 대비 계산 (WCAG 2.x 상대 휘도). 크루 색 이름표처럼 색이 데이터에서 오는 곳에서, 흰 글자가 읽히는 바탕색을 만든다.
// 브라우저 API 를 쓰지 않는 순수 함수라 tests/unit/contrast.test.ts 가 확인한다.

/** '#rrggbb' -> [r, g, b] (0~255). 형식이 아니면 null. */
export function hexRgb(c: string): [number, number, number] | null {
  if (typeof c !== 'string' || !/^#[0-9a-f]{6}$/i.test(c)) return null;
  const n = parseInt(c.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}
/** [r, g, b] -> '#rrggbb'. */
export function rgbHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
/** 상대 휘도 (0 검정 ~ 1 흰색). */
export function relLum(c: string): number {
  const rgb = hexRgb(c);
  if (!rgb) return 0;
  const [r, g, b] = rgb.map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
/** 두 색의 대비 (1~21). */
export function contrastRatio(a: string, b: string): number {
  const la = relLum(a), lb = relLum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
/**
 * 글자색(fg, 기본 흰색)과 min(기본 4.5:1) 이상 대비가 나도록 바탕색 c 를 같은 색조로 조금씩 어둡게 한 값.
 * 이미 넘으면 그대로 돌려준다. 예: onColor('#ff7a45') 는 흰 글자와 4.5:1 이 넘는 짙은 주황.
 */
export function onColor(c: string, min = 4.5, fg = '#ffffff'): string {
  const rgb = hexRgb(c);
  if (!rgb) return c;
  for (let k = 0; k <= 1.0001; k += 0.02) {
    const v = rgbHex(rgb[0] * (1 - k), rgb[1] * (1 - k), rgb[2] * (1 - k));
    if (contrastRatio(v, fg) >= min) return v;
  }
  return '#000000';
}
