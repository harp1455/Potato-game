import { describe, expect, it } from 'vitest';
import { lockedStory, nextStory, pickScene, type SceneGate } from '../../src/game/story';
import { REL_MAX, relIdx } from '../../src/game/relationship';
import { STORY } from '../../src/content/index';
import { tune } from './helpers/tune';

const pool: SceneGate[] = [
  { id: 'any1' }, { id: 'any2', rel: 0 },
  { id: 'early', rel: 0, max: 1 },
  { id: 'trust', rel: 1 },
  { id: 'close', rel: 2, max: 2 },
  { id: 'love', rel: 3 },
];

describe('장면 고르기 (pickScene)', () => {
  it('목록이 없거나 비면 null', () => {
    expect(pickScene(undefined, 0, {})).toBeNull();
    expect(pickScene(null, 0, {})).toBeNull();
    expect(pickScene([], 3, {})).toBeNull();
  });
  it('관계가 모자란 장면은 고르지 않는다', () => expect(pickScene([{ id: 'x', rel: 2 }], 1, {})).toBeNull());
  it('rel 과 같은 단계부터 나온다', () => expect(pickScene([{ id: 'x', rel: 2 }], 2, {})!.id).toBe('x'));
  it('max 단계까지는 나오고, 넘으면 나오지 않는다', () => {
    expect(pickScene([{ id: 'x', rel: 0, max: 1 }], 1, {})!.id).toBe('x');
    expect(pickScene([{ id: 'x', rel: 0, max: 1 }], 2, {})).toBeNull();
  });
  it('안 본 것이 같으면 더 깊은 단계의 장면부터 (새로 열린 장면이 먼저)', () => {
    expect(pickScene(pool, 0, {})!.id).toBe('any1');
    expect(pickScene(pool, 1, {})!.id).toBe('trust');
    expect(pickScene(pool, 2, {})!.id).toBe('close');
    expect(pickScene(pool, 3, {})!.id).toBe('love');
  });
  it('가장 덜 본 것을 고른다', () => {
    expect(pickScene(pool, 3, { love: 1 })!.id).toBe('trust');
    expect(pickScene(pool, 3, { love: 1, trust: 1 })!.id).toBe('any1');
    expect(pickScene(pool, 3, { love: 1, trust: 1, any1: 1 })!.id).toBe('any2');
  });
  it('다 같은 횟수로 봤으면 다시 깊은 단계부터 (같은 장면만 되풀이하지 않는다)', () => {
    expect(pickScene(pool, 3, { love: 1, trust: 1, any1: 1, any2: 1 })!.id).toBe('love');
  });
  it('단계도 횟수도 같으면 목록의 앞쪽', () => expect(pickScene([{ id: 'a' }, { id: 'b' }], 0, { a: 2, b: 2 })!.id).toBe('a'));
  it('차례로 보면 볼 수 있는 장면을 한 번씩 다 본 뒤에야 되풀이한다', () => {
    const seen: Record<string, number> = {}, k = 1, can = pool.filter(e => k >= (e.rel || 0) && (e.max === undefined || k <= e.max));
    for (let i = 0; i < can.length; i++) { const e = pickScene(pool, k, seen)!; seen[e.id] = (seen[e.id] || 0) + 1; }
    expect(Object.keys(seen).sort()).toEqual(can.map(e => e.id).sort());
    expect(Object.values(seen).every(n => n === 1)).toBe(true);
  });
  it('받은 것을 바꾸지 않는다', () => {
    const seen = { any1: 1 }, copy = JSON.stringify(pool);
    pickScene(pool, 3, seen);
    expect(JSON.stringify(pool)).toBe(copy);
    expect(seen).toEqual({ any1: 1 });
  });
});

describe('긴 이야기 (nextStory, lockedStory)', () => {
  const events = [{ id: 'e1' }, { id: 'e2', rel: 1 }, { id: 'e3', rel: 3 }];
  it('본 수만큼 건너뛴 다음 이야기를 준다', () => {
    expect(nextStory(events, 0, 0)).toBe(events[0]);
    expect(nextStory(events, 1, 1)).toBe(events[1]);
  });
  it('관계가 모자라면 열리지 않고 잠긴 이야기로 나온다', () => {
    expect(nextStory(events, 1, 0)).toBeNull();
    expect(lockedStory(events, 1, 0)).toBe(events[1]);
    expect(nextStory(events, 2, 2)).toBeNull();
    expect(lockedStory(events, 2, 2)).toBe(events[2]);
  });
  it('관계가 딱 맞으면 열리고 잠긴 것은 없다', () => {
    expect(nextStory(events, 2, 3)).toBe(events[2]);
    expect(lockedStory(events, 2, 3)).toBeNull();
  });
  it('다 봤으면 둘 다 null', () => {
    expect(nextStory(events, events.length, REL_MAX)).toBeNull();
    expect(lockedStory(events, events.length, REL_MAX)).toBeNull();
  });
});

// 실제 대본으로: 어느 관계 단계에서도 볼 장면이 끊기지 않는다
describe('대본의 장면 고르기', () => {
  const crew = Object.keys(STORY.crew), ks = Array.from({ length: REL_MAX + 1 }, (_, k) => k);
  it.each(crew)('%s: 마감 후 일상 장면이 모든 관계 단계에 있다', id => {
    for (const k of ks) expect(pickScene(STORY.daily[id], k, {}), `rel ${k}`).not.toBeNull();
  });
  it.each(crew)('%s: 출근 전 장면이 모든 관계 단계에 있다', id => {
    for (const k of ks) expect(pickScene(STORY.before[id], k, {}), `rel ${k}`).not.toBeNull();
  });
  it.each(crew)('%s: 호감 단계에서 주말 약속 장면이 있다', id => {
    expect(pickScene(STORY.weekend[id], REL_MAX, {})).not.toBeNull();
  });
  it.each(crew)('%s: 첫 이야기는 처음부터 열려 있고, 끝까지 관계 단계 안에서 열린다', id => {
    const events = STORY.events[id];
    expect(nextStory(events, 0, relIdx(0, tune))).toBe(events[0]);
    events.forEach((_: unknown, i: number) => expect(nextStory(events, i, REL_MAX), `${i + 1}번째`).not.toBeNull());
  });
});

describe('재등장 간격 (pickScene gap, relationships.md 4.7, AC-R7)', () => {
  const pool = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  it('gap 0 이면 예전과 같은 결과', () => {
    for (const seen of [{}, { a: 1 }, { a: 1, b: 1 }, { a: 2, b: 1, c: 1 }] as Record<string, number>[]) expect(pickScene(pool, 0, seen, { seenAt: { a: 9, b: 9, c: 9 }, today: 10, gap: 0 })).toBe(pickScene(pool, 0, seen));
  });
  it('최근 gap 근무일 안에 본 장면은 빼고, 경계(today − seenAt = gap)는 다시 나온다', () => {
    const seen = { a: 1, b: 1, c: 1 };
    expect(pickScene(pool, 0, seen, { seenAt: { a: 5, b: 8, c: 9 }, today: 10, gap: 6 })!.id).toBe('a');
    expect(pickScene(pool, 0, seen, { seenAt: { a: 4, b: 8, c: 9 }, today: 10, gap: 6 })!.id).toBe('a');
    expect(pickScene([{ id: 'a' }, { id: 'b' }], 0, {}, { seenAt: { a: 5 }, today: 10, gap: 6 })!.id).toBe('b');
  });
  it('전부 간격 안이면 그중 가장 오래전에 본 것', () => {
    expect(pickScene(pool, 0, { a: 1, b: 1, c: 1 }, { seenAt: { a: 9, b: 7, c: 8 }, today: 10, gap: 6 })!.id).toBe('b');
  });
  it('같은 날 같은 장면은 두 번 나오지 않는다 (간격 1 이상)', () => {
    const seenAt: Record<string, number> = {}, seen: Record<string, number> = {}, got: string[] = [];
    for (let i = 0; i < 3; i++) { const e = pickScene(pool, 0, seen, { seenAt, today: 10, gap: 1 })!; got.push(e.id); seen[e.id] = (seen[e.id] || 0) + 1; seenAt[e.id] = 10; }
    expect(new Set(got).size).toBe(3);
  });
  it('test 로 거른 장면은 고르지 않는다', () => expect(pickScene(pool, 0, {}, { seenAt: {}, today: 1, gap: 0, test: e => e.id === 'c' })!.id).toBe('c'));
});

describe('같은 대화를 다시 틀지 않는다 (pickScene once)', () => {
  const pool = [{ id: 'a' }, { id: 'b' }, { id: 'c', rel: 1 }];
  const opts = { seenAt: {}, today: 10, gap: 0, once: true };
  it('한 번 본 장면은 빼고 고른다', () => {
    expect(pickScene(pool, 1, { a: 1, c: 1 }, opts)!.id).toBe('b');
  });
  it('다 봤으면 null (가장 덜 본 것을 다시 고르지 않는다)', () => {
    expect(pickScene(pool, 1, { a: 1, b: 2, c: 1 }, opts)).toBeNull();
    expect(pickScene(pool, 1, { a: 1, b: 2, c: 1 }, { ...opts, once: false })!.id).toBe('c');
  });
  it('limit: 회차마다 줄이 달라지는 장면은 판 수만큼 다시 나온다', () => {
    const limit = (e: { id: string }) => (e.id === 'a' ? 3 : 1);
    expect(pickScene(pool, 1, { a: 2, b: 1, c: 1 }, { ...opts, limit })!.id).toBe('a');
    expect(pickScene(pool, 1, { a: 3, b: 1, c: 1 }, { ...opts, limit })).toBeNull();
  });
});
