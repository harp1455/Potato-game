import { describe, expect, it } from 'vitest';
import { openedOn } from '../../src/game/unlocks';
import { unlocked } from '../../src/game/calendar';
import { STORY } from '../../src/content/index';
import { tune, tuneWith } from './helpers/tune';

const seasons = STORY.seasons as unknown[], ids = (day: number, t: ReturnType<typeof tuneWith> = tune) => openedOn(day, t, seasons).map(o => o.id);

describe('오늘 새로 열린 것 (openedOn)', () => {
  it('첫 출근 날에는 알릴 것이 없다', () => expect(ids(1)).toEqual([]));
  it('조정값의 그날에만 나온다', () => {
    expect(ids(tune.dayCone)).toContain('cone');
    expect(ids(tune.dayDelivery)).toContain('delivery');
    expect(ids(tune.dayDouble)).toContain('double');
    expect(ids(tune.dayCustom)).toContain('custom');
    expect(ids(tune.dayDouble + 1)).not.toContain('double');
  });
  it('한 번 열린 것은 두 번 알리지 않고, 실제로 열리는 규칙(unlocked)과 같은 날이다', () => {
    const seen: Record<string, number[]> = {};
    for (let d = 1; d <= tune.weekDays * 4; d++) for (const id of ids(d)) (seen[id] = seen[id] || []).push(d);
    for (const id of ['cone', 'delivery', 'double', 'custom']) {
      expect(seen[id], id).toHaveLength(1);
      const d = seen[id]![0]!;
      expect(unlocked(id, d, tune, false)).toBe(true); expect(unlocked(id, d - 1, tune, false)).toBe(false);
    }
  });
  it('같은 날 여럿이 열리면 다 나온다', () => expect(ids(3, tuneWith({ dayCone: 3, dayDouble: 3, dayDelivery: 3 }))).toEqual(['cone', 'delivery', 'double']));
});

describe('시즌 메뉴', () => {
  const day1 = (week: number) => (week - 1) * tune.weekDays + 1;
  it('시즌이 시작되는 주의 첫날에 처음(first)으로 나온다', () => {
    expect(openedOn(day1(tune.seasonWeek), tune, seasons)).toContainEqual({ id: 'season', first: true });
  });
  it('그 뒤로는 메뉴가 바뀌는 주의 첫날마다 나오고, 주 중간에는 나오지 않는다', () => {
    expect(openedOn(day1(tune.seasonWeek + 1), tune, seasons)).toEqual([{ id: 'season', first: false }]);
    for (let k = 1; k < tune.weekDays; k++) expect(ids(day1(tune.seasonWeek + 1) + k)).not.toContain('season');
  });
  it('시즌 메뉴가 없거나 하나뿐이면 바뀌었다고 하지 않는다', () => {
    expect(openedOn(day1(tune.seasonWeek), tune, [])).toEqual([]);
    expect(openedOn(day1(tune.seasonWeek + 1), tune, ['하나'])).toEqual([]);
  });
});
