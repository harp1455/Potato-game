// 날짜, 근무조, 시즌, 메뉴가 열리는 날

/** 주와 요일 (저장 데이터의 week, day: 둘 다 1부터). */
export interface WeekDay { week: number; day: number }

/** 개업부터 센 날짜 (1부터). */
export function totalDay(sv: WeekDay, weekDays: number): number {
  return (sv.week - 1) * weekDays + sv.day;
}

/** 그 요일의 근무조. 근무조 목록이 요일 수보다 짧으면 처음부터 다시 돈다. */
export function shiftOf<T>(day: number, shifts: readonly T[]): T {
  return shifts[(day - 1) % shifts.length];
}

/** 그 주의 시즌 메뉴. 시즌이 열리는 주(seasonWeek) 전에는 null, 그 뒤로는 주마다 차례로 돈다. */
export function seasonOf<T>(week: number, seasonWeek: number, seasons: readonly T[]): T | null {
  return week >= seasonWeek ? seasons[(week - seasonWeek) % seasons.length] : null;
}

/** 창밖의 계절. 순서대로 돈다. */
export const WEATHER_SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
/** 계절 id. */
export type WeatherSeason = typeof WEATHER_SEASONS[number];
/**
 * 그 주의 계절 (시즌 메뉴와는 따로 돈다). seasonLen 주마다 다음 계절로 넘어간다.
 * @param start 첫 주의 계절 (WEATHER_SEASONS 의 자리). 본편 앞쪽의 장마 이야기와 맞게 여름에서 시작한다.
 */
export function weatherOf(week: number, seasonLen: number, start: number): WeatherSeason {
  const n = WEATHER_SEASONS.length, i = Math.floor((Math.max(1, week) - 1) / Math.max(1, seasonLen)) + start;
  return WEATHER_SEASONS[((i % n) + n) % n];
}

/** 그날의 배달 라이더: 날마다 번갈아 맡는다. */
export function riderOf<T>(day: number, riders: readonly T[]): T {
  return riders[(day - 1) % riders.length];
}

/** 메뉴와 규칙이 열리는 날짜 (data/config.json). */
export interface UnlockTune { dayCone: number; dayDouble: number; dayCustom: number; dayDelivery: number }

/** 날짜로 열리는 것들. */
export type Unlock = 'cone' | 'double' | 'custom' | 'delivery' | 'season';

/**
 * 그 메뉴나 규칙이 열렸는가. 여는 날 당일부터 열린다.
 * @param what 메뉴나 규칙. 목록에 없는 이름은 늘 열려 있다.
 * @param day 개업부터 센 날짜 (totalDay)
 * @param seasonOn 이번 주에 시즌 메뉴가 있는가
 */
export function unlocked(what: string, day: number, t: UnlockTune, seasonOn: boolean): boolean {
  if (what === 'cone') return day >= t.dayCone;
  if (what === 'double') return day >= t.dayDouble;
  if (what === 'custom') return day >= t.dayCustom;
  if (what === 'delivery') return day >= t.dayDelivery;
  if (what === 'season') return seasonOn;
  return true;
}

/** 하루 영업 시간과 피크 길이: 요일이 지날수록 길어진다. */
export interface DayLenTune { dayLen: number; dayLenGrow: number; peakLen: number; peakLenGrow: number }

/** 그 요일의 영업 시간(초). */
export function dayLength(day: number, t: DayLenTune): number {
  return t.dayLen + t.dayLenGrow * (day - 1);
}

/** 그 요일의 피크 한 번의 길이(초). */
export function peakLength(day: number, t: DayLenTune): number {
  return t.peakLen + t.peakLenGrow * (day - 1);
}
