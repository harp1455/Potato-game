// 마감 후 화면의 자리 계산: 크고 낮은 카드가 몇 장이든 화면 아래를 넘지 않게 큰 카드의 높이를 정한다 (scenes/day.ts 가 쓴다)

/** 카드 사이 간격, 낮은 줄(회식, 다인 장면, 줄인 제안)의 높이, 큰 카드의 가장 큰 높이. */
export const AFTER = { gap: 14, row: 98, max: 232, roomy: 204, least: 150 } as const;

/** 그날 늘어놓을 것: rows = 낮은 줄의 수, big = 큰 카드의 수(답·화해, 크루, 제안 받기), invite = '내가 먼저 제안하기' 가 있는가. */
export interface AfterItems { rows: number; big: number; invite: boolean }
/** 정한 자리: h = 큰 카드의 높이, slimInvite = 제안하기를 낮은 줄로 줄였는가. */
export interface AfterFit { h: number; slimInvite: boolean }

/**
 * top 에서 bottom 까지에 다 들어가는 큰 카드의 높이를 고른다.
 * 먼저 모두 크게 놓아 보고, 큰 카드가 roomy 보다 낮아지면 '내가 먼저 제안하기' 를 낮은 줄로 줄인 뒤 남은 높이를 나눈다.
 */
export function afterFit(it: AfterItems, top: number, bottom: number): AfterFit {
  const each = (big: number, rows: number) => (big > 0 ? Math.floor((bottom - top + AFTER.gap - rows * (AFTER.row + AFTER.gap)) / big) - AFTER.gap : AFTER.max);
  const wide = each(it.big + (it.invite ? 1 : 0), it.rows);
  if (!it.invite || wide >= AFTER.roomy) return { h: Math.max(AFTER.least, Math.min(AFTER.max, wide)), slimInvite: false };
  return { h: Math.max(AFTER.least, Math.min(AFTER.max, each(it.big, it.rows + 1))), slimInvite: true };
}
/** 다 놓았을 때의 아래 끝 (화면을 넘지 않는지 시험이 본다). */
export function afterEnd(it: AfterItems, f: AfterFit, top: number): number {
  const rows = it.rows + (it.invite && f.slimInvite ? 1 : 0), big = it.big + (it.invite && !f.slimInvite ? 1 : 0);
  return top + rows * (AFTER.row + AFTER.gap) + big * (f.h + AFTER.gap) - AFTER.gap;
}
