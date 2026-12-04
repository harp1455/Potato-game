// 추억(src/game/memory.ts): 목록 만들기, 저장에서 본 장면 읽기, 해금 판정, 기기 기록의 읽기·쓰기.
// 대본은 작은 가짜(MINI)와 실제 STORY 둘 다로 본다. 저장소는 메모리 구현.
import { describe, expect, it } from 'vitest';
import { MEMORY_KEY, MEMORY_MAX, catalogFor, catalogTogether, countOpen, sceneInfo, createMemoryStore, dateKey, incKey, keysForScene, keysFromSave, parseMemory, serializeMemory } from '../../src/game/memory';
import type { MemStory } from '../../src/game/memory';
import type { StorageLike } from '../../src/save/store';
import { SETTINGS_KEY } from '../../src/settings/store';
import { slotKey } from '../../src/save/store';
import { STORY } from '../../src/content/index';

class MemStorage implements StorageLike {
  map = new Map<string, string>(); broken = false; full = false;
  getItem(k: string) { if (this.broken) throw new Error('denied'); return this.map.has(k) ? this.map.get(k)! : null; }
  setItem(k: string, v: string) { if (this.broken || this.full) throw new Error('quota'); this.map.set(k, v); }
  removeItem(k: string) { this.map.delete(k); }
}
const line = [{ n: '지문' }];
/** 크루 한 명(a)과 크루 간 장면 하나만 있는 작은 대본. */
function mini(): MemStory {
  return {
    events: { a: [{ id: 'a1', loc: 'hall', place: '홀', nodes: line }, { id: 'a2', loc: 'alley', place: '골목', nodes: line }] },
    daily: { a: [{ id: 'a_d1', loc: 'hall', place: '홀', nodes: line }] },
    before: { a: [{ id: 'a_g0', loc: 'counter', place: '출근', nodes: line }] },
    weekend: { a: [] },
    dates: { a: { coffee: { loc: 'cafe', place: '카페', nodes: line } } },
    dateTypes: [{ id: 'coffee', name: '커피' }, { id: 'walk', name: '산책' }],
    arc: { a: [{ id: 'a_ans', loc: 'hall', place: '홀', nodes: line }, { id: 'a_wip', pending: true, nodes: [] }] },
    ensemble: [{ id: 'ens_x', cast: ['a', 'b'], loc: 'bar', place: '술집', nodes: line }],
    incidents: { back: { scene: { a: line } }, rain: {}, party: { scene: line } },
  };
}

describe('목록', () => {
  it('크루 탭은 이야기 → 순간 장면 → 연애 길 → 사건 장면 순서이고 작성 대기 장면은 빠진다', () => {
    const secs = catalogFor(mini(), 'a');
    expect(secs.map(s => s.kind)).toEqual(['story', 'moment', 'arc', 'inc']);
    expect(secs[0].entries.map(e => [e.key, e.n])).toEqual([['a1', 1], ['a2', 2]]);
    expect(secs[1].entries.map(e => e.key)).toEqual(['a_d1', 'a_g0', dateKey('a', 'coffee')]);
    expect(secs[2].entries.map(e => e.key)).toEqual(['a_ans']);
    expect(secs[3].entries.map(e => e.key)).toEqual([incKey('back', 'a')]);
  });
  it('크루끼리 장면은 함께 탭에 등장 크루와 같이 나온다', () => {
    const t = catalogTogether(mini());
    expect(t).toHaveLength(1);
    expect(t[0].entries[0]).toMatchObject({ key: 'ens_x', kind: 'ens', owner: null, cast: ['a', 'b'] });
  });
  it('실제 대본: 크루마다 이야기 9개, 열쇠가 겹치지 않는다', () => {
    const S = STORY as unknown as MemStory, keys = new Set<string>();
    let n = 0;
    for (const c of Object.keys(STORY.crew)) {
      const secs = catalogFor(S, c);
      expect(secs[0].kind).toBe('story');
      expect(secs[0].entries).toHaveLength(9);
      for (const s of secs) for (const e of s.entries) { keys.add(e.key); n++; }
    }
    for (const e of catalogTogether(S)[0].entries) { keys.add(e.key); n++; }
    expect(keys.size).toBe(n);
  });
});

describe('저장에서 본 장면 읽기', () => {
  it('이야기는 본 수만큼, 순간 장면은 본 횟수, 약속은 dates, 연애 길·크루끼리는 seenAt 으로 열린다', () => {
    const sv = { seen: { a: 1 }, daily: { a_d1: 2 }, before: { a_g0: 0 }, weekend: {}, dates: { 'a:coffee': 1 }, seenAt: { a_ans: 12, ens_x: 3 } };
    const k = new Set(keysFromSave(sv, ['a'], mini()));
    expect([...k].sort()).toEqual(['a1', 'a_ans', 'a_d1', dateKey('a', 'coffee'), 'ens_x'].sort());
    expect(k.has('a2')).toBe(false); expect(k.has('a_g0')).toBe(false);
  });
  it('저장은 읽기만 한다 (객체가 그대로)', () => {
    const sv = { seen: { a: 2 }, daily: { a_d1: 1 }, dates: {}, seenAt: { a_ans: 4 } }, before = JSON.stringify(sv);
    keysFromSave(sv, ['a'], mini());
    expect(JSON.stringify(sv)).toBe(before);
  });
  it('칸이 없거나 이상한 저장에서도 던지지 않는다', () => {
    expect(keysFromSave({}, ['a'], mini())).toEqual([]);
    expect(keysFromSave({ seen: { a: 'x' as unknown as number } }, ['a'], mini())).toEqual([]);
  });
  it('장면이 끝나면 id 와 id@주인 을 남긴다 (사건 장면은 주인이 갈래)', () => {
    expect(keysForScene('inc_back', 'a')).toEqual(['inc_back', incKey('back', 'a')]);
    expect(keysForScene('ens_x', null)).toEqual(['ens_x']);
    expect(keysForScene('', 'a')).toEqual([]);
  });
  it('열린 칸 수를 센다', () => {
    const secs = catalogFor(mini(), 'a'), open = new Set(['a1', 'a_ans']);
    expect(countOpen(secs, k => open.has(k))).toEqual({ open: 2, all: 7 });
  });
});

describe('기기 전체 해금 기록', () => {
  it('슬롯 · 설정과 다른 키에 남고, 새로 만든 창구가 다시 읽는다', () => {
    const mem = new MemStorage(), a = createMemoryStore({ storage: mem });
    a.load(); expect(a.add(['a1', 'a1', 'ens_x'])).toBe(2);
    expect([...mem.map.keys()]).toEqual([MEMORY_KEY]);
    expect(MEMORY_KEY).not.toBe(SETTINGS_KEY); for (const s of [1, 2, 3]) expect(slotKey(s)).not.toBe(MEMORY_KEY);
    const b = createMemoryStore({ storage: mem }); b.load();
    expect(b.has('a1') && b.has('ens_x')).toBe(true); expect(b.has('a2')).toBe(false);
  });
  it('새로 더한 것이 없으면 쓰지 않는다', () => {
    const mem = new MemStorage(), a = createMemoryStore({ storage: mem }); a.load();
    a.add(['a1']); mem.map.clear();
    expect(a.add(['a1'])).toBe(0);
    expect(mem.map.size).toBe(0);
  });
  it('저장소가 막혀도 이번 실행 동안은 열린 채로 있고 던지지 않는다', () => {
    const mem = new MemStorage(); mem.broken = true;
    const a = createMemoryStore({ storage: mem });
    expect(() => { a.load(); a.add(['a1']); }).not.toThrow();
    expect(a.has('a1')).toBe(true); expect(a.persistent()).toBe(false);
    const n = createMemoryStore({ storage: null }); n.add(['x']); expect(n.has('x')).toBe(true); expect(n.persistent()).toBe(false);
  });
  it('깨진 기록 · 이상한 열쇠는 버린다', () => {
    for (const t of [null, '', '{', '[]', '{"seen":3}']) expect(parseMemory(t)).toEqual([]);
    expect(parseMemory(JSON.stringify({ v: 1, seen: ['a1', 3, '', 'a1', 'x'.repeat(81), 'b'] }))).toEqual(['a1', 'b']);
  });
  it('왕복: 쓴 것을 그대로 읽는다', () => {
    expect(parseMemory(serializeMemory(['a1', 'ens_x']))).toEqual(['a1', 'ens_x']);
  });
  it('상한을 넘으면 더 받지 않는다 (메모리·저장 공간 보호)', () => {
    const a = createMemoryStore({ storage: new MemStorage() });
    a.add(Array.from({ length: MEMORY_MAX + 10 }, (_, i) => 'k' + i));
    expect(a.size()).toBe(MEMORY_MAX);
  });
});

describe('칸 구분 정보 (sceneInfo)', () => {
  it('takes each crew first face and the first spoken line, then looks inside choices', () => {
    const info = sceneInfo([
      { n: '마감 후 골목.' },
      { s: 'daeheon', t: '아, 이거요?', f: 'neutral' },
      { c: [{ t: '응', then: [{ s: 'minjun', t: '뭐야', f: 'annoyed' }, { s: 'daeheon', t: '…', f: 'smile' }] }] },
    ]);
    expect(info.faces).toEqual({ daeheon: 'neutral', minjun: 'annoyed' });
    expect(info.line).toBe('아, 이거요?');
  });
  it('falls back to the first narration when nobody speaks', () => {
    expect(sceneInfo([{ n: '빈 홀.' }]).line).toBe('빈 홀.');
  });
});

describe('추억 칸이 서로 구별된다 (실제 대본)', () => {
  it('gives no two tiles in one tab the same title and subtitle', async () => {
    const { STORY } = await import('../../src/content/index');
    const S = STORY as unknown as MemStory, CREW_IDS = Object.keys(STORY.crew);
    const tabs = [...CREW_IDS.map(c => catalogFor(S, c)), catalogTogether(S)];
    for (const secs of tabs) {
      const seen = new Map<string, string>();
      for (const s of secs) for (const e of s.entries) {
        // 화면과 같은 규칙: 이야기는 번호, 약속은 종류, 크루끼리는 카드 문구, 나머지는 장소 + 첫 대사 부제
        const title = e.kind === 'story' ? `story${e.n}` : e.date ? `date:${e.date}` : e.kind === 'inc' ? e.key : (e.label || e.place);
        const sub = e.kind === 'story' || e.date ? e.place : e.kind === 'ens' ? (e.cast ? e.cast.join() : e.line || e.place) : (e.line || '');
        const k = `${title}|${sub}`;
        expect(seen.get(k), `${e.key} 와 ${seen.get(k)} 가 같은 제목·부제`).toBeUndefined();
        seen.set(k, e.key);
      }
    }
  });
});
