import { describe, expect, it } from 'vitest';
import { dayLength, peakLength, riderOf, seasonOf, shiftOf, totalDay, unlocked } from '../../src/game/calendar';
import { STORY } from '../../src/content/index';
import { tune, tuneWith } from './helpers/tune';

const W = tune.weekDays;

describe('날짜 (totalDay)', () => {
  it('첫 주 첫날이 1일', () => expect(totalDay({ week: 1, day: 1 }, W)).toBe(1));
  it('주의 마지막 날 다음이 다음 주 첫날', () => {
    expect(totalDay({ week: 1, day: W }, W)).toBe(W);
    expect(totalDay({ week: 2, day: 1 }, W)).toBe(W + 1);
    expect(totalDay({ week: 3, day: 2 }, W)).toBe(2 * W + 2);
  });
  it('주의 길이는 받은 값을 쓴다', () => expect(totalDay({ week: 2, day: 1 }, 7)).toBe(8));
});

describe('근무조 (shiftOf)', () => {
  const shifts: { name: string }[] = STORY.shifts;
  it('요일 순서대로 돌아간다', () => {
    shifts.forEach((s, i) => expect(shiftOf(i + 1, shifts)).toBe(s));
  });
  it('목록 끝을 넘으면 처음으로 돌아온다', () => expect(shiftOf(shifts.length + 1, shifts)).toBe(shifts[0]));
  it('한 주의 모든 요일에 근무조가 있다', () => {
    for (let d = 1; d <= W; d++) expect(shiftOf(d, shifts)).toBeTruthy();
  });
});

describe('시즌 메뉴 (seasonOf)', () => {
  const seasons: { name: string; recipe: string[] }[] = STORY.seasons;
  it('시즌이 열리는 주 전에는 없다', () => {
    for (let w = 1; w < tune.seasonWeek; w++) expect(seasonOf(w, tune.seasonWeek, seasons)).toBeNull();
  });
  it('열리는 주에 첫 시즌 메뉴가 나온다', () => expect(seasonOf(tune.seasonWeek, tune.seasonWeek, seasons)).toBe(seasons[0]));
  it('주마다 다음 메뉴로, 다 돌면 처음으로', () => {
    seasons.forEach((s, i) => expect(seasonOf(tune.seasonWeek + i, tune.seasonWeek, seasons)).toBe(s));
    expect(seasonOf(tune.seasonWeek + seasons.length, tune.seasonWeek, seasons)).toBe(seasons[0]);
  });
  it('시즌 메뉴마다 레시피가 번으로 시작해 번으로 끝난다 (대본)', () => {
    for (const s of seasons) { expect(s.recipe[0], s.name).toBe('bun'); expect(s.recipe.at(-1), s.name).toBe('bun'); }
  });
});

describe('라이더 (riderOf)', () => {
  const riders = ['a', 'b'];
  it('날마다 번갈아 맡는다', () => expect([1, 2, 3, 4].map(d => riderOf(d, riders))).toEqual(['a', 'b', 'a', 'b']));
});

describe('메뉴가 열리는 날 (unlocked)', () => {
  const days: [string, number][] = [['cone', tune.dayCone], ['double', tune.dayDouble], ['custom', tune.dayCustom], ['delivery', tune.dayDelivery]];
  it.each(days)('%s: 여는 날 전날은 닫혀 있고 당일부터 열린다', (what, at) => {
    expect(unlocked(what, at - 1, tune, false)).toBe(false);
    expect(unlocked(what, at, tune, false)).toBe(true);
    expect(unlocked(what, at + 1, tune, false)).toBe(true);
  });
  it('시즌은 날짜가 아니라 이번 주에 시즌 메뉴가 있는지로 정해진다', () => {
    expect(unlocked('season', 999, tune, false)).toBe(false);
    expect(unlocked('season', 1, tune, true)).toBe(true);
  });
  it('목록에 없는 것은 늘 열려 있다 (기본 메뉴)', () => {
    for (const what of ['burger', 'fries', 'drink']) expect(unlocked(what, 1, tune, false)).toBe(true);
  });
  it('여는 날은 받은 값을 쓴다', () => {
    const t = tuneWith({ dayCone: 10 });
    expect(unlocked('cone', 9, t, false)).toBe(false);
    expect(unlocked('cone', 10, t, false)).toBe(true);
  });
});

describe('영업 시간 (dayLength, peakLength)', () => {
  it('첫날은 기본 길이', () => {
    expect(dayLength(1, tune)).toBe(tune.dayLen);
    expect(peakLength(1, tune)).toBe(tune.peakLen);
  });
  it('요일마다 정해진 만큼 길어진다', () => {
    expect(dayLength(W, tune)).toBe(tune.dayLen + tune.dayLenGrow * (W - 1));
    expect(peakLength(W, tune)).toBe(tune.peakLen + tune.peakLenGrow * (W - 1));
  });
  it('주의 마지막 날에도 두 번째 피크가 마감 전에 시작한다 (data/config.json)', () => {
    expect(tune.peak2Start).toBeLessThan(dayLength(W, tune));
  });
});
