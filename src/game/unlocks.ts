// 그날 아침 처음 열리는 메뉴와 규칙 (오늘의 근무 화면의 알림). 여는 날의 규칙 자체는 calendar.ts 의 unlocked 하나뿐이다.
import { seasonOf, unlocked } from './calendar';
import type { Unlock, UnlockTune } from './calendar';

/** 여는 날을 세는 데 필요한 조정값 (data/config.json). */
export interface OpenTune extends UnlockTune { weekDays: number; seasonWeek: number }

/** 오늘 열린 것 하나. first 는 시즌 메뉴에만 뜻이 있다: 시즌 메뉴가 처음 나온 주면 true, 이번 주 메뉴로 바뀐 것이면 false. */
export interface Opened { id: Unlock; first: boolean }

/** 날짜로 열리는 것들의 순서 (알림에 이 차례로 나온다). */
const BY_DAY: readonly Unlock[] = ['cone', 'delivery', 'double', 'custom'];

/**
 * 그날 새로 열린 것의 목록: 오늘은 열려 있고 어제는 닫혀 있던 것. 첫 출근 날(1일)은 처음부터 있던 것이라 비어 있다.
 * 시즌 메뉴는 시즌이 시작되는 주와 메뉴가 바뀌는 주의 첫날에 든다.
 * @param day 개업부터 센 날짜 (totalDay)
 * @param seasons 시즌 메뉴 목록 (STORY.seasons). 하나뿐이면 첫 주에만 알린다
 */
export function openedOn(day: number, t: OpenTune, seasons: readonly unknown[]): Opened[] {
  if (day <= 1) return [];
  const out: Opened[] = BY_DAY.filter(id => unlocked(id, day, t, false) && !unlocked(id, day - 1, t, false)).map(id => ({ id, first: true }));
  const weekOf = (d: number) => Math.floor((d - 1) / Math.max(1, t.weekDays)) + 1;
  const now = seasons.length ? seasonOf(weekOf(day), t.seasonWeek, seasons) : null, before = seasons.length ? seasonOf(weekOf(day - 1), t.seasonWeek, seasons) : null;
  if (now !== null && now !== before) out.push({ id: 'season', first: before === null });
  return out;
}
