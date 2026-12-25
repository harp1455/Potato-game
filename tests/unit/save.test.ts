// 저장소(src/save/store.ts): 왕복, 옛 저장 이관, 체크섬과 백업 복구, 쓰기 실패, 슬롯, 내보내기·가져오기, 마이그레이션 체인.
// 저장소는 메모리 구현으로 준다: 브라우저 없이 돈다.
import { describe, expect, it } from 'vitest';
import {
  LEGACY_BACKUP_KEY, LEGACY_KEY, MIGRATIONS, SCHEMA_V, SLOT_COUNT, backupKey, checksumOf, createSaveStore, slotKey,
} from '../../src/save/store';
import type { Migration, StorageLike } from '../../src/save/store';
import type { SaveData } from '../../src/core/types';
import { PROGRESSION } from '../../src/game/data';
import { blankGrowth } from '../../src/game/progression';
import { STATION_IDS } from '../../src/game/growth-types';
import { blankBondSave, cutsOf, rescaleAff } from '../../src/game/bond';
import { cfgOf } from './helpers/bond';

const CREW = ['seongdo', 'minjun', 'gwangsik', 'daeheon', 'yuna', 'rider'];
const RIDERS = ['daeheon', 'rider'], WEEK_DAYS = 5, SEED = 20261204;
const STAMINA_START = 5, T0 = 1_700_000_000_000;
/** 저장소에 넘기는 3단계 데이터 (게임의 save.ts 가 넘기는 것과 같다). */
const BOND_CFG = cfgOf(CREW);
const GROWTH_OPT = { weekDays: WEEK_DAYS, riders: RIDERS, progression: PROGRESSION, bonds: BOND_CFG };

/** 6 → 7 이관이 옮긴 호감도 (문턱이 올라 자리를 그대로 옮긴다). */
const moved = (aff: Record<string, number>) => Object.fromEntries(CREW.map(c => [c, rescaleAff(aff[c] || 0, cutsOf(c, BOND_CFG))]));

/** 메모리 저장소. failOn 에 걸리는 키는 쓰기가 던진다. */
class MemStorage implements StorageLike {
  map = new Map<string, string>();
  failOn: ((key: string) => boolean) | null = null;
  failName = 'QuotaExceededError';
  writes = 0;
  getItem(k: string) { return this.map.has(k) ? this.map.get(k)! : null; }
  setItem(k: string, v: string) {
    if (this.failOn && this.failOn(k)) { const e = new Error('nope'); e.name = this.failName; throw e; }
    this.writes++; this.map.set(k, v);
  }
  removeItem(k: string) { this.map.delete(k); }
}

function blank(name: string): SaveData {
  const zero = () => Object.fromEntries(CREW.map(k => [k, 0]));
  return { v: SCHEMA_V, name: name || '신입', week: 1, day: 1, aff: zero(), count: zero(), seen: zero(), dates: {}, flags: {}, grades: [],
    sales: 0, total: 0, stamina: STAMINA_START, closing: null, daily: {}, before: {}, weekend: {}, ...blankGrowth(PROGRESSION, RIDERS, SEED), ...blankBondSave(zero(), BOND_CFG) };
}
/** v4 가 쓰던 모양의 저장 (성장 필드가 없다). */
function v4Save(name = '감자', week = 3, day = 2): Record<string, unknown> {
  const s: Record<string, unknown> = { ...played(name, week, day), v: 4 };
  for (const k of Object.keys(blankGrowth(PROGRESSION, RIDERS, SEED))) delete s[k];
  for (const k of Object.keys(blankBondSave({}, BOND_CFG))) delete s[k]; // v6 필드도 없다
  return s;
}
/** 조금 진행한 저장. */
function played(name = '감자', week = 3, day = 2): SaveData {
  const s = blank(name);
  s.week = week; s.day = day; s.aff.seongdo = 42.5; s.aff.yuna = -3; s.count.seongdo = 7; s.seen.seongdo = 3;
  s.flags.tut_done = true; s.flags.banmal_seongdo = true; s.grades = ['A', 'S']; s.sales = 123400; s.total = 987600; s.stamina = 3;
  s.daily.seongdo_d1 = 2; s.dates.seongdo = { cafe: 1 };
  return s;
}
function setup(over: Partial<Parameters<typeof createSaveStore>[0]> = {}) {
  const mem = new MemStorage();
  let t = T0;
  const store = createSaveStore({ storage: mem, crewIds: CREW, blank, now: () => (t += 1000), ...GROWTH_OPT, ...over });
  return { mem, store };
}

describe('왕복', () => {
  it('쓴 것을 그대로 읽는다', () => {
    const { store } = setup(), s = played();
    expect(store.write(1, s)).toMatchObject({ ok: true, changed: true });
    const r = store.read(1);
    expect(r.status).toBe('ok');
    expect(r.status === 'ok' && r.data).toEqual(s);
  });
  it('봉투에 버전, 슬롯, 시각, 체크섬이 들어간다', () => {
    const { mem, store } = setup(), s = played();
    store.write(2, s);
    const env = JSON.parse(mem.getItem(slotKey(2))!);
    expect(env).toMatchObject({ v: SCHEMA_V, slot: 2, data: s });
    expect(env.savedAt).toBeGreaterThan(T0);
    expect(env.checksum).toBe(checksumOf(env.v, env.slot, env.savedAt, env.data));
  });
  it('정산까지 저장한 하루(closing)도 그대로 읽고, 모양이 틀리면 거른다', () => {
    const { store } = setup(), s = played(), closing = { day: 12, partner: 'seongdo', rider: 'daeheon', grade: 'A', len: 'normal' as const, request: { id: 'seongdo', type: 'coffee' } };
    s.closing = closing;
    expect(store.write(1, s)).toMatchObject({ ok: true });
    const r = store.read(1);
    expect(r.status === 'ok' && r.data.closing).toEqual(closing);
    for (const bad of [{ ...closing, partner: 'nobody' }, { ...closing, len: 'long' }, { ...closing, day: '12' }, { ...closing, request: { id: 'x', type: 'coffee' } }, 'oops'])
      expect(store.write(1, { ...s, closing: bad as never })).toMatchObject({ ok: false, reason: 'invalid' });
  });
  it('빈 슬롯은 empty', () => {
    expect(setup().store.read(1)).toEqual({ status: 'empty' });
  });
  it('쓴 뒤에 원본을 고쳐도 저장된 것은 그대로다', () => {
    const { store } = setup(), s = played();
    store.write(1, s); s.week = 99;
    const r = store.read(1);
    expect(r.status === 'ok' && r.data.week).toBe(3);
  });
  it('내용이 같으면 다시 쓰지 않아 직전 판 백업이 밀리지 않는다', () => {
    const { mem, store } = setup(), a = played('가', 1, 1), b = played('가', 1, 2);
    store.write(1, a); store.write(1, b);
    const bak = mem.getItem(backupKey(1));
    expect(store.write(1, b)).toMatchObject({ ok: true, changed: false });
    expect(mem.getItem(backupKey(1))).toBe(bak);
    expect(JSON.parse(bak!).data.day).toBe(1);
  });
});

describe('다른 탭과의 부딪힘 (판 표시 expect)', () => {
  /** 같은 저장소를 쓰는 두 탭: 저장소 창구가 둘이다. */
  function twoTabs() {
    const mem = new MemStorage();
    let t = T0;
    const tab = () => createSaveStore({ storage: mem, crewIds: CREW, blank, now: () => (t += 1000), ...GROWTH_OPT });
    return { mem, a: tab(), b: tab() };
  }
  it('연 뒤에 아무도 안 썼으면 쓰고, 다음 쓰기에 넘길 판 표시를 돌려준다', () => {
    const { a } = twoTabs();
    const w0 = a.write(1, played('감자', 1, 1), null);
    expect(w0).toMatchObject({ ok: true, changed: true });
    expect(w0.ok && w0.stamp).toBe(a.stamp(1));
    const w1 = a.write(1, played('감자', 1, 2), w0.ok ? w0.stamp : null);
    expect(w1).toMatchObject({ ok: true, changed: true });
  });
  it('다른 탭이 그 사이에 썼으면 conflict 로 멈추고, 본 판과 백업을 건드리지 않는다', () => {
    const { mem, a, b } = twoTabs();
    a.write(1, played('감자', 1, 1));
    const opened = b.stamp(1); // B 가 1일차를 연다
    a.write(1, played('감자', 1, 4)); // A 가 4일차까지
    const main = mem.getItem(slotKey(1)), bak = mem.getItem(backupKey(1));
    expect(b.write(1, played('감자', 1, 2), opened)).toEqual({ ok: false, reason: 'conflict' });
    expect(mem.getItem(slotKey(1))).toBe(main);
    expect(mem.getItem(backupKey(1))).toBe(bak);
    const r = a.read(1);
    expect(r.status === 'ok' && r.data.day).toBe(4);
  });
  it('빈 슬롯을 연 뒤 다른 탭이 새 게임을 썼어도 멈춘다', () => {
    const { a, b } = twoTabs();
    const opened = b.stamp(1);
    expect(opened).toBeNull();
    a.write(1, played('감자', 1, 1));
    expect(b.write(1, played('감자', 1, 1), opened)).toMatchObject({ ok: false, reason: 'conflict' });
  });
  it('expect 를 주지 않으면 예전처럼 대조하지 않는다 (가져오기, 옛 저장 이관)', () => {
    const { a, b } = twoTabs();
    a.write(1, played('감자', 1, 4));
    expect(b.write(1, played('감자', 1, 2))).toMatchObject({ ok: true });
  });
  it('슬롯을 비우면 판 표시는 null', () => {
    const { a } = twoTabs();
    a.write(1, played());
    expect(a.remove(1)).toMatchObject({ ok: true, stamp: null });
    expect(a.stamp(1)).toBeNull();
  });
});

describe('형식 검증', () => {
  const bad: [string, (s: SaveData) => void][] = [
    ['week 0', s => { s.week = 0; }],
    ['week 소수', s => { s.week = 1.5; }],
    ['day 0', s => { s.day = 0; }],
    ['day 7', s => { s.day = 7; }],
    ['크루 키 빠짐', s => { delete s.aff.yuna; }],
    ['호감도 NaN', s => { s.aff.seongdo = NaN; }],
    ['매출 Infinity', s => { s.sales = Infinity; }],
    ['근무 횟수 음수', s => { s.count.minjun = -1; }],
    ['flags 가 배열', s => { (s as Record<string, unknown>).flags = []; }],
    ['grades 에 숫자', s => { (s.grades as unknown[]).push(3); }],
    ['본 횟수가 글자', s => { (s.daily as Record<string, unknown>).x = 'many'; }],
    ['이름이 숫자', s => { (s as Record<string, unknown>).name = 7; }],
    ['지갑이 소수', s => { (s as Record<string, unknown>).wallet = 0.5; }],
    ['지갑이 상한 초과', s => { (s as Record<string, unknown>).wallet = 1e300; }],
    ['숙련 경험치가 상한 초과', s => { ((s as Record<string, unknown>).xp as Record<string, number>).grill = 1e12; }],
    ['오늘의 라이더가 없는 크루', s => { (s as Record<string, unknown>).today = { day: 1, incident: null, param: {}, choice: null, at: -1, goals: [], goal: null, len: 'normal', promo: null, rider: 'ghost' }; }],
  ];
  for (const [name, breakIt] of bad) {
    it(`거부: ${name}`, () => {
      const { mem, store } = setup(), s = played();
      breakIt(s);
      expect(store.write(1, s)).toMatchObject({ ok: false, reason: 'invalid' });
      expect(mem.getItem(slotKey(1))).toBeNull();
    });
  }
  it('오늘의 라이더가 있는 라이더면 받는다', () => {
    const { store } = setup(), s = played();
    (s as Record<string, unknown>).today = { day: 1, incident: null, param: {}, choice: null, at: -1, goals: [], goal: null, len: 'normal', promo: null, rider: RIDERS[0] };
    expect(store.write(1, s)).toMatchObject({ ok: true });
  });
  it('day 는 6(주간 평가를 기다리는 날)까지 받는다', () => {
    const { store } = setup();
    expect(store.write(1, played('가', 2, 6)).ok).toBe(true);
  });
  it('체크섬이 맞아도 내용이 형식에 어긋나면 읽지 않는다', () => {
    const { mem, store } = setup(), s = played();
    (s as Record<string, unknown>).week = 'three';
    const savedAt = T0;
    mem.setItem(slotKey(1), JSON.stringify({ v: SCHEMA_V, slot: 1, savedAt, checksum: checksumOf(SCHEMA_V, 1, savedAt, s), data: s }));
    expect(store.read(1)).toEqual({ status: 'corrupt', reason: 'invalid' });
  });
});

describe('옛 저장 이관', () => {
  /** 프로토타입 초기(버전 표시 없음)의 저장: 일상 장면까지 seen 에 세었고, 나중에 생긴 필드가 없다. */
  function legacyNoV() {
    return { name: '옛날', week: 5, day: 3, aff: { seongdo: 60, minjun: 10 }, count: { seongdo: 9 }, seen: { seongdo: 9, minjun: 2 }, dates: {}, flags: { banmal_seongdo: true },
      grades: ['B'], sales: 5000, total: 90000, stamina: 4 };
  }
  it('버전 없는 저장: 슬롯 1 로 옮기고, seen 을 4 로 자르고, tut_done 을 세운다', () => {
    const { mem, store } = setup(), raw = JSON.stringify(legacyNoV());
    mem.setItem(LEGACY_KEY, raw);
    expect(store.migrateLegacy()).toEqual({ status: 'migrated', slot: 1 });
    const r = store.read(1);
    expect(r.status).toBe('ok');
    if (r.status !== 'ok') return;
    expect(r.data.v).toBe(SCHEMA_V);
    expect(r.data.seen.seongdo).toBe(4);
    expect(r.data.seen.minjun).toBe(2);
    expect(r.data.flags).toEqual({ banmal_seongdo: true, tut_done: true, v5_migrated: true, v6_migrated: true }); // v4 → v5, v5 → v6 이관이 안내 장면용 표시를 하나씩 더한다
    expect(r.data.aff).toEqual(moved({ seongdo: 60, minjun: 10 })); // v6 → v7: 새 문턱의 같은 자리로
    expect(r.data.daily).toEqual({});
    expect([r.data.name, r.data.week, r.data.day, r.data.total]).toEqual(['옛날', 5, 3, 90000]);
    expect(store.getActive()).toBe(1);
  });
  it('원본은 백업 키에 남고 옛 키는 비운다', () => {
    const { mem, store } = setup(), raw = JSON.stringify(legacyNoV());
    mem.setItem(LEGACY_KEY, raw);
    store.migrateLegacy();
    expect(mem.getItem(LEGACY_BACKUP_KEY)).toBe(raw);
    expect(mem.getItem(LEGACY_KEY)).toBeNull();
    expect(store.migrateLegacy()).toEqual({ status: 'none' });
  });
  it('v4 저장: seen 을 자르지 않고 tut_done 을 건드리지 않는다', () => {
    const { mem, store } = setup(), s = played();
    s.seen.seongdo = 7; delete s.flags.tut_done;
    mem.setItem(LEGACY_KEY, JSON.stringify(s));
    expect(store.migrateLegacy()).toEqual({ status: 'migrated', slot: 1 });
    const r = store.read(1);
    expect(r.status === 'ok' && r.data).toEqual(s);
  });
  it('슬롯 1 이 차 있으면 다음 빈 슬롯으로, 다 찼으면 옛 키를 그대로 둔다', () => {
    const { mem, store } = setup(), raw = JSON.stringify(legacyNoV());
    store.write(1, played());
    mem.setItem(LEGACY_KEY, raw);
    expect(store.migrateLegacy()).toEqual({ status: 'migrated', slot: 2 });
    store.write(3, played());
    mem.setItem(LEGACY_KEY, raw);
    expect(store.migrateLegacy()).toEqual({ status: 'noslot' });
    expect(mem.getItem(LEGACY_KEY)).toBe(raw);
  });
  it('읽을 수 없는 옛 저장은 슬롯을 만들지 않고 원본만 남긴다', () => {
    const { mem, store } = setup();
    mem.setItem(LEGACY_KEY, '{"name":"깨짐","week":');
    expect(store.migrateLegacy()).toEqual({ status: 'invalid' });
    expect(store.read(1)).toEqual({ status: 'empty' });
    expect(mem.getItem(LEGACY_BACKUP_KEY)).toBe('{"name":"깨짐","week":');
  });
  it('쓸 수 없으면 옛 키를 지우지 않는다', () => {
    const { mem, store } = setup(), raw = JSON.stringify(legacyNoV());
    mem.setItem(LEGACY_KEY, raw);
    mem.failOn = () => true;
    expect(store.migrateLegacy()).toEqual({ status: 'failed', reason: 'quota' });
    expect(mem.getItem(LEGACY_KEY)).toBe(raw);
  });
});

describe('체크섬과 백업 복구', () => {
  it('본 판의 내용이 바뀌면 직전 판으로 되돌리고 recovered 를 돌려준다', () => {
    const { mem, store } = setup(), a = played('가', 2, 1), b = played('가', 2, 2);
    store.write(1, a); store.write(1, b);
    mem.map.set(slotKey(1), mem.getItem(slotKey(1))!.replace('"week":2', '"week":9'));
    const r = store.read(1);
    expect(r).toMatchObject({ status: 'recovered', lost: 'checksum' });
    expect(r.status === 'recovered' && r.data).toEqual(a);
    expect(store.read(1).status).toBe('ok'); // 본 판을 되돌려 놓았다
  });
  it('본 판이 잘린 JSON 이어도 되돌린다', () => {
    const { mem, store } = setup();
    store.write(1, played('가', 2, 1)); store.write(1, played('가', 2, 2));
    mem.map.set(slotKey(1), mem.getItem(slotKey(1))!.slice(0, 40));
    expect(store.read(1)).toMatchObject({ status: 'recovered', lost: 'format' });
  });
  it('백업도 없으면 corrupt', () => {
    const { mem, store } = setup();
    store.write(1, played());
    mem.map.set(slotKey(1), 'not json');
    expect(store.read(1)).toEqual({ status: 'corrupt', reason: 'format' });
  });
  it('깨진 본 판 위에 써도 좋은 백업을 깨진 것으로 덮지 않는다', () => {
    const { mem, store } = setup(), a = played('가', 2, 1);
    store.write(1, a); store.write(1, played('가', 2, 2));
    const bak = mem.getItem(backupKey(1));
    mem.map.set(slotKey(1), 'garbage');
    expect(store.write(1, played('가', 2, 3)).ok).toBe(true);
    expect(mem.getItem(backupKey(1))).toBe(bak);
  });
  it('이 판보다 새 버전의 저장은 백업으로 덮지 않는다', () => {
    const { mem, store } = setup(), s = played();
    store.write(1, played('가', 1, 1)); store.write(1, s);
    const savedAt = T0, v = SCHEMA_V + 1, raw = JSON.stringify({ v, slot: 1, savedAt, checksum: checksumOf(v, 1, savedAt, s), data: s });
    mem.map.set(slotKey(1), raw);
    expect(store.read(1)).toEqual({ status: 'corrupt', reason: 'newer' });
    expect(mem.getItem(slotKey(1))).toBe(raw);
  });
});

describe('쓰기 실패', () => {
  it('용량 초과: 실패를 돌려주고 있던 저장은 그대로다', () => {
    const { mem, store } = setup(), a = played('가', 2, 1);
    store.write(1, a);
    mem.failOn = k => k === slotKey(1);
    expect(store.write(1, played('가', 2, 2))).toEqual({ ok: false, reason: 'quota' });
    mem.failOn = null;
    const r = store.read(1);
    expect(r.status === 'ok' && r.data).toEqual(a);
  });
  it('접근 거부는 denied', () => {
    const { mem, store } = setup();
    mem.failOn = () => true; mem.failName = 'SecurityError';
    expect(store.write(1, played())).toEqual({ ok: false, reason: 'denied' });
  });
  it('저장소가 없으면 unavailable 이고 읽기는 빈 슬롯', () => {
    const store = createSaveStore({ storage: null, crewIds: CREW, blank, ...GROWTH_OPT });
    expect(store.write(1, played())).toEqual({ ok: false, reason: 'unavailable' });
    expect(store.read(1)).toEqual({ status: 'empty' });
    expect(store.list().map(s => s.state)).toEqual(['empty', 'empty', 'empty']);
  });
  it('던지지 않고 조용히 버리는 저장소: 다시 읽어 잡아내고 있던 것을 되돌린다', () => {
    const { mem, store } = setup(), a = played('가', 2, 1);
    store.write(1, a);
    const real = mem.setItem.bind(mem);
    mem.setItem = (k, v) => { if (k === slotKey(1)) mem.map.set(k, v.slice(0, 30)); else real(k, v); }; // 본 판을 잘라서 쓴다
    expect(store.write(1, played('가', 2, 2))).toEqual({ ok: false, reason: 'verify' });
    mem.setItem = real;
    expect(store.read(1).status).toBe('recovered'); // 잘린 본 판은 백업으로 되돌아온다
    const r = store.read(1);
    expect(r.status === 'ok' && r.data).toEqual(a);
  });
  it('읽기가 던지는 저장소에서도 죽지 않는다', () => {
    const bad: StorageLike = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() { throw new Error('x'); } };
    const store = createSaveStore({ storage: bad, crewIds: CREW, blank, ...GROWTH_OPT });
    expect(store.read(1)).toEqual({ status: 'empty' });
    expect(store.write(1, played()).ok).toBe(false);
    expect(store.remove(1).ok).toBe(false);
    expect(store.migrateLegacy()).toEqual({ status: 'none' });
  });
});

describe('슬롯', () => {
  it('슬롯은 서로 건드리지 않는다', () => {
    const { store } = setup(), a = played('하나', 1, 2), b = played('둘', 4, 5);
    store.write(1, a); store.write(3, b);
    expect(store.list().map(s => [s.slot, s.state, s.name, s.week, s.day])).toEqual([[1, 'ok', '하나', 1, 2], [2, 'empty', undefined, undefined, undefined], [3, 'ok', '둘', 4, 5]]);
    store.remove(1);
    expect(store.read(1)).toEqual({ status: 'empty' });
    const r = store.read(3);
    expect(r.status === 'ok' && r.data).toEqual(b);
  });
  it('지우면 백업도 같이 지운다 (지운 저장이 되살아나지 않는다)', () => {
    const { mem, store } = setup();
    store.write(2, played('가', 1, 1)); store.write(2, played('가', 1, 2));
    expect(mem.getItem(backupKey(2))).not.toBeNull();
    store.remove(2);
    expect(mem.getItem(backupKey(2))).toBeNull();
    expect(store.read(2)).toEqual({ status: 'empty' });
  });
  it('없는 슬롯 번호는 거부한다', () => {
    const { store } = setup();
    for (const n of [0, SLOT_COUNT + 1, 1.5, NaN]) expect(store.write(n, played())).toEqual({ ok: false, reason: 'slot' });
  });
  it('요약에 호감도와 저장 시각이 들어간다', () => {
    const { store } = setup();
    store.write(2, played());
    const s = store.list()[1];
    expect(s.aff!.seongdo).toBe(42.5);
    expect(s.savedAt).toBeGreaterThan(T0);
  });
  it('마지막으로 쓴 슬롯을 기억한다', () => {
    const { store } = setup();
    expect(store.getActive()).toBe(0);
    store.setActive(2);
    expect(store.getActive()).toBe(2);
    store.setActive(9);
    expect(store.getActive()).toBe(2);
  });
});

describe('내보내기와 가져오기', () => {
  it('내보낸 것을 다른 저장소의 다른 슬롯에 가져온다', () => {
    const a = setup(), b = setup(), s = played('이사', 6, 4);
    a.store.write(1, s);
    const ex = a.store.exportSlot(1);
    expect(ex.ok).toBe(true);
    if (!ex.ok) return;
    expect(ex.text).toMatch(/^GBSAVE1:[A-Za-z0-9+/=]+$/);
    expect(b.store.importSlot(3, ex.text).ok).toBe(true);
    const r = b.store.read(3);
    expect(r.status === 'ok' && r.data).toEqual(s);
  });
  it('줄바꿈과 공백이 섞여도 읽는다', () => {
    const { store } = setup();
    store.write(1, played());
    const ex = store.exportSlot(1);
    if (!ex.ok) throw new Error('export');
    const messy = '  ' + ex.text.replace(/(.{40})/g, '$1\n') + '\n';
    expect(store.importText(messy).ok).toBe(true);
  });
  it('빈 슬롯은 내보낼 것이 없다', () => {
    expect(setup().store.exportSlot(1)).toEqual({ ok: false, reason: 'empty' });
  });
  it('가져오면 그 슬롯에 있던 것은 백업으로 남는다', () => {
    const { mem, store } = setup(), old = played('전', 1, 1);
    store.write(1, old); store.write(2, played('후', 2, 2));
    const ex = store.exportSlot(2);
    if (!ex.ok) throw new Error('export');
    store.importSlot(1, ex.text);
    expect(JSON.parse(mem.getItem(backupKey(1))!).data).toEqual(old);
  });
  const broken: [string, (t: string) => string, string][] = [
    ['빈 문자열', () => '', 'format'],
    ['아무 글자', () => '안녕하세요 저장입니다', 'format'],
    ['base64 지만 JSON 이 아님', () => 'GBSAVE1:' + btoa('hello world'), 'format'],
    ['봉투가 아닌 JSON', () => 'GBSAVE1:' + btoa('{"week":3}'), 'format'],
    ['뒤가 잘림', t => t.slice(0, t.length - 25), 'format'],
    ['가운데 한 글자가 바뀜', t => { const i = Math.floor(t.length / 2), c = t[i] === 'A' ? 'B' : 'A'; return t.slice(0, i) + c + t.slice(i + 1); }, ''],
  ];
  for (const [name, breakIt, reason] of broken) {
    it(`거부: ${name}`, () => {
      const { mem, store } = setup();
      store.write(1, played());
      const ex = store.exportSlot(1);
      if (!ex.ok) throw new Error('export');
      const r = store.importSlot(2, breakIt(ex.text));
      expect(r.ok).toBe(false);
      if (reason && !r.ok) expect(r.reason).toBe(reason);
      expect(mem.getItem(slotKey(2))).toBeNull();
    });
  }
  it('거부: 내용을 고치고 체크섬을 그대로 둔 것', () => {
    const { store } = setup();
    store.write(1, played());
    const ex = store.exportSlot(1);
    if (!ex.ok) throw new Error('export');
    const env = JSON.parse(Buffer.from(ex.text.slice(8), 'base64').toString('utf8'));
    env.data.total = 99999999;
    const forged = 'GBSAVE1:' + Buffer.from(JSON.stringify(env), 'utf8').toString('base64');
    expect(store.importSlot(2, forged)).toMatchObject({ ok: false, reason: 'checksum' });
  });
  it('거부: 체크섬은 맞지만 범위를 벗어난 값', () => {
    const { store } = setup(), s = played();
    s.day = 40;
    const savedAt = T0, env = { v: SCHEMA_V, slot: 1, savedAt, checksum: checksumOf(SCHEMA_V, 1, savedAt, s), data: s };
    const text = 'GBSAVE1:' + Buffer.from(JSON.stringify(env), 'utf8').toString('base64');
    expect(store.importSlot(2, text)).toMatchObject({ ok: false, reason: 'invalid', detail: 'day' });
  });
  it('옛 버전(v3) 봉투를 가져오면 지금 버전으로 올린다', () => {
    const { store } = setup(), s = played();
    s.v = 3; s.seen.seongdo = 9; delete s.flags.tut_done;
    const savedAt = T0, env = { v: 3, slot: 1, savedAt, checksum: checksumOf(3, 1, savedAt, s), data: s };
    const r = store.importText('GBSAVE1:' + Buffer.from(JSON.stringify(env), 'utf8').toString('base64'));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect([r.data.v, r.data.seen.seongdo, r.data.flags.tut_done]).toEqual([SCHEMA_V, 4, true]);
  });
});

describe('마이그레이션 체인', () => {
  // 앞으로 버전이 오를 때의 모양: 5 → 6 은 필드 이름을 바꾸고, 6 → 7 은 새 필드를 만든다
  const NEXT = SCHEMA_V + 2;
  const migrations: Record<number, Migration> = {
    ...MIGRATIONS,
    [SCHEMA_V]: s => { s.money = s.total; return s; },
    [SCHEMA_V + 1]: s => { s.title = s.week > 2 ? 'senior' : 'junior'; return s; },
  };
  const blankNext = (name: string) => ({ ...blank(name), v: NEXT });
  const next = (mem: MemStorage, m = migrations) => createSaveStore({ storage: mem, crewIds: CREW, blank: blankNext, schemaV: NEXT, migrations: m, ...GROWTH_OPT });
  const now = (mem: MemStorage) => createSaveStore({ storage: mem, crewIds: CREW, blank, ...GROWTH_OPT });
  it('옛 버전을 한 단계씩 차례로 올린다 (3 → 4 → 5 → 6 → 7)', () => {
    const mem = new MemStorage();
    mem.setItem(LEGACY_KEY, JSON.stringify({ name: '옛날', week: 5, day: 3, aff: {}, count: {}, seen: { seongdo: 9 }, dates: {}, flags: {}, grades: [], sales: 0, total: 700, stamina: 4 }));
    const store = next(mem);
    expect(store.migrateLegacy()).toEqual({ status: 'migrated', slot: 1 });
    const r = store.read(1);
    expect(r.status).toBe('ok');
    if (r.status !== 'ok') return;
    expect([r.data.v, r.data.seen.seongdo, r.data.flags.tut_done, r.data.money, r.data.title]).toEqual([NEXT, 4, true, 700, 'senior']);
    expect(r.data.workDays).toBe((5 - 1) * WEEK_DAYS + (3 - 1)); // 4 → 5 도 그 사이에 돌았다
  });
  it('지금 판이 쓴 슬롯을 새 판이 읽어 올린다', () => {
    const mem = new MemStorage(), s = played('가', 2, 2);
    now(mem).write(1, s);
    const store = next(mem), r = store.read(1);
    expect(r.status).toBe('ok');
    if (r.status !== 'ok') return;
    expect([r.data.v, r.data.money, r.data.title, r.data.seen.seongdo]).toEqual([NEXT, s.total, 'junior', 3]); // 3 → 4 규칙은 다시 돌지 않는다
    expect(r.data.wallet).toBe(s.wallet); // 4 → 5 도 다시 돌지 않는다
    expect(store.write(1, r.data)).toMatchObject({ ok: true, changed: true }); // 올린 것을 새 버전 봉투로 다시 쓴다
    expect(JSON.parse(mem.getItem(slotKey(1))!).v).toBe(NEXT);
  });
  it('중간 단계가 없으면 읽지 않는다', () => {
    const mem = new MemStorage();
    now(mem).write(1, played());
    expect(next(mem, { [SCHEMA_V + 1]: migrations[SCHEMA_V + 1] }).read(1)).toEqual({ status: 'corrupt', reason: 'invalid' });
  });
  it('새 판이 쓴 저장을 옛 판은 newer 로 알아본다', () => {
    const mem = new MemStorage();
    next(mem).write(1, { ...played(), v: NEXT });
    expect(now(mem).read(1)).toEqual({ status: 'corrupt', reason: 'newer' });
  });
});

/** 봉투로 싼다 (그 버전이 쓴 것처럼). */
function sealed(v: number, data: unknown, slot = 1): string {
  return JSON.stringify({ v, slot, savedAt: T0, checksum: checksumOf(v, slot, T0, data), data });
}

describe('v5 이관: 성장 필드 (설계 4.10)', () => {
  it('v4 저장(3주차 2일, 감자) → 근무 110점, 크루, 지갑 250,000', () => {
    const { mem, store } = setup(), old = v4Save();
    mem.setItem(slotKey(1), sealed(4, old));
    const r = store.read(1);
    expect(r.status).toBe('ok');
    if (r.status !== 'ok') return;
    const d = r.data, days = (3 - 1) * WEEK_DAYS + (2 - 1), per = PROGRESSION.migrateV4.xpPerDay;
    expect([d.v, d.workPts, d.workDays, d.rank, d.wallet, d.diff]).toEqual([SCHEMA_V, 110, days, 1, 250000, 'normal']);
    expect(PROGRESSION.ranks[d.rank].id).toBe('crew');
    expect(d.xp).toEqual({ assemble: per * days, grill: per * days, fry: per * days, drink: per * days, cone: per * (days - 1), service: per * days, delivery: per * (days - 2) });
    expect(d.rideCount).toEqual({ daeheon: 6, rider: 5 });
    expect(Number.isInteger(d.seedBase)).toBe(true);
    expect(d.flags.v5_hello).toBeUndefined(); // 안내 장면이 아직 안 나왔다
  });
  it('기존 필드는 한 글자도 안 바뀐다', () => {
    const { mem, store } = setup(), old = v4Save();
    mem.setItem(slotKey(1), sealed(4, old));
    const r = store.read(1);
    if (r.status !== 'ok') throw new Error('read');
    for (const k of Object.keys(old)) if (k !== 'v' && k !== 'flags' && k !== 'aff') expect(r.data[k], k).toEqual(old[k]);
    expect(r.data.aff).toEqual(moved(old.aff as Record<string, number>)); // 호감도만 새 문턱의 같은 자리로 (v6 → v7)
    expect(r.data.flags).toEqual({ ...(old.flags as object), v5_migrated: true, v6_migrated: true }); // 표시는 그대로에 이관 표시만 더한다 (v5hello, v6hello 장면을 한 번 보여 주려고)
  });
  it('새 칸은 빈 저장의 값으로 채워진다 (사건의 기억, 오늘의 계획, 주간 상태 …)', () => {
    const { mem, store } = setup();
    mem.setItem(slotKey(1), sealed(4, v4Save()));
    const r = store.read(1);
    if (r.status !== 'ok') throw new Error('read');
    const b = blank('');
    for (const k of ['pay', 'earned', 'owned', 'wear', 'gifts', 'giftPending', 'giftWeek', 'bought', 'streak', 'review', 'inc', 'today', 'weekly', 'goalsDone', 'lastGoal', 'lastLen']) expect(r.data[k], k).toEqual(b[k]);
  });
  it('같은 저장은 몇 번을 올려도 같은 시드가 나온다 (사건이 흔들리지 않는다)', () => {
    const a = setup(), b = setup();
    a.mem.setItem(slotKey(1), sealed(4, v4Save())); b.mem.setItem(slotKey(1), sealed(4, v4Save()));
    const ra = a.store.read(1), rb = b.store.read(1);
    expect(ra.status === 'ok' && rb.status === 'ok' && ra.data.seedBase === rb.data.seedBase).toBe(true);
  });
  it('문턱: 끝낸 근무일 9일은 수습, 10일은 크루, 26일은 시니어 크루', () => {
    const rankAt = (week: number, day: number) => {
      const { mem, store } = setup();
      mem.setItem(slotKey(1), sealed(4, v4Save('문턱', week, day)));
      const r = store.read(1);
      return r.status === 'ok' ? r.data.rank : -1;
    };
    expect([rankAt(2, 5), rankAt(2, 6), rankAt(6, 1), rankAt(6, 2)]).toEqual([0, 1, 1, 2]); // 2주차 5일 = 9일 끝냄, 6일(주간 평가 대기) = 10일
  });
  it('지갑은 상한에서 멈춘다', () => {
    const { mem, store } = setup();
    mem.setItem(slotKey(1), sealed(4, v4Save('오래', 40, 1)));
    const r = store.read(1);
    expect(r.status === 'ok' && r.data.wallet).toBe(PROGRESSION.migrateV4.walletCap);
  });
  it('v3 원본(봉투 없는 한 칸) → v4 → v5 를 차례로 거친다', () => {
    const { mem, store } = setup();
    mem.setItem(LEGACY_KEY, JSON.stringify({ name: '옛날', week: 2, day: 4, aff: { seongdo: 12 }, count: { seongdo: 6 }, seen: { seongdo: 9 }, dates: {}, flags: {}, grades: ['A'], sales: 5000, total: 700, stamina: 4 }));
    expect(store.migrateLegacy()).toEqual({ status: 'migrated', slot: 1 });
    const r = store.read(1);
    if (r.status !== 'ok') throw new Error('read');
    const d = r.data, days = (2 - 1) * WEEK_DAYS + (4 - 1);
    expect([d.v, d.seen.seongdo, d.flags.tut_done]).toEqual([SCHEMA_V, 4, true]); // 3 → 4
    expect([d.workPts, d.rank, d.wallet, d.aff.seongdo, d.count.seongdo, d.total]).toEqual([days * 10, 0, 30000 + 20000 * days, moved({ seongdo: 12 }).seongdo, 6, 700]); // 4 → 5 (8일은 아직 수습)
    expect(store.validate(d)).toBeNull();
  });
  it('내보낸 v4 코드를 가져와도 같은 이관을 거친다', () => {
    const { store } = setup();
    const r = store.importText('GBSAVE1:' + Buffer.from(sealed(4, v4Save()), 'utf8').toString('base64'));
    expect(r.ok && [r.data.v, r.data.workPts, r.data.rank, r.data.wallet]).toEqual([SCHEMA_V, 110, 1, 250000]);
  });
  it('직급 데이터를 받지 못한 저장소는 v4 를 올리지 않는다 (지어내지 않는다)', () => {
    const mem = new MemStorage();
    mem.setItem(slotKey(1), sealed(4, v4Save()));
    expect(createSaveStore({ storage: mem, crewIds: CREW, blank }).read(1)).toEqual({ status: 'corrupt', reason: 'invalid' });
  });
  it('안쪽 키가 빠진 v5 저장은 빈 저장의 값으로 채운다 (구역이 나중에 늘어도 읽힌다)', () => {
    const { mem, store } = setup(), s = played() as Record<string, unknown> & SaveData;
    const xp: Record<string, number> = { ...s.xp }; delete xp.cone;
    const inc: Record<string, unknown> = { ...s.inc }; delete inc.queue;
    mem.setItem(slotKey(1), sealed(SCHEMA_V, { ...s, xp, inc, rideCount: {} }));
    const r = store.read(1);
    if (r.status !== 'ok') throw new Error('read');
    expect([r.data.xp.cone, r.data.inc.queue, r.data.rideCount]).toEqual([0, [], { daeheon: 0, rider: 0 }]);
  });
});

describe('v5 검증: 범위를 벗어난 저장을 거른다', () => {
  const bad: [string, (s: SaveData) => void, string][] = [
    ['직급이 범위 밖', s => { s.rank = 9; }, 'rank'],
    ['직급이 음수', s => { s.rank = -1; }, 'rank'],
    ['직급이 정수가 아님', s => { s.rank = 1.5; }, 'rank'],
    ['지갑이 음수', s => { s.wallet = -1; }, 'wallet'],
    ['지갑이 숫자가 아님', s => { (s as Record<string, unknown>).wallet = '많음'; }, 'wallet'],
    ['근무 점수가 음수', s => { s.workPts = -10; }, 'workPts'],
    ['모르는 난이도', s => { (s as Record<string, unknown>).diff = 'nightmare'; }, 'diff'],
    ['시드가 정수가 아님', s => { s.seedBase = 0.5; }, 'seedBase'],
    ['경험치가 음수', s => { s.xp.fry = -5; }, 'xp.fry'],
    ['경험치 칸이 숫자가 아님', s => { (s.xp as Record<string, unknown>).grill = null; }, 'xp.grill'],
    ['급여 기록이 깨짐', s => { (s.pay as unknown as Record<string, unknown>).tips = 'x'; }, 'pay.tips'],
    ['사건 기록이 너무 김', s => { s.inc.log = Array.from({ length: 61 }, (_, i) => ({ id: 'rain', day: i, choice: null })); }, 'inc.log'],
    ['사건 기록의 모양이 다름', s => { (s.inc as unknown as Record<string, unknown>).log = [{ id: 3 }]; }, 'inc.log'],
    ['사건 예약이 배열이 아님', s => { (s.inc as unknown as Record<string, unknown>).queue = {}; }, 'inc.queue'],
    ['사건 횟수가 숫자가 아님', s => { (s.inc.count as Record<string, unknown>).rain = 'x'; }, 'inc.count'],
    ['오늘의 계획의 날짜가 없음', s => { (s as Record<string, unknown>).today = { goals: [] }; }, 'today'],
    ['오늘의 목표 후보가 글자가 아님', s => { (s as Record<string, unknown>).today = { day: 3, goals: [1], param: {}, at: -1, len: 'normal', incident: null, choice: null, goal: null, promo: null, rider: null }; }, 'today.goals'],
    ['모르는 근무 길이', s => { (s as Record<string, unknown>).lastLen = 'long'; }, 'lastLen'],
    ['받은 선물의 모양이 다름', s => { (s.gifts as Record<string, unknown>).seongdo = 3; }, 'gifts'],
    ['주간 상태가 없음', s => { (s as Record<string, unknown>).weekly = null; }, 'weekly'],
  ];
  for (const [name, breakIt, where] of bad) {
    it(`거부: ${name}`, () => {
      const { mem, store } = setup(), s = played();
      breakIt(s);
      expect(store.validate(s)).toBe(where);
      expect(store.write(1, s)).toMatchObject({ ok: false, reason: 'invalid', detail: where });
      mem.setItem(slotKey(2), sealed(SCHEMA_V, s, 2)); // 체크섬은 맞지만 내용이 틀린 저장(조작)
      expect(store.read(2)).toEqual({ status: 'corrupt', reason: 'invalid' });
    });
  }
  it('문턱: 직급 0 과 최고 직급, 지갑 0 은 받는다', () => {
    const { store } = setup(), top = PROGRESSION.ranks.length - 1;
    for (const rank of [0, top]) { const s = played(); s.rank = rank; s.wallet = 0; expect(store.validate(s)).toBeNull(); }
    const s = played(); s.rank = top + 1;
    expect(store.validate(s)).toBe('rank');
  });
  it('진행한 성장 필드를 쓰고 다시 읽으면 같다', () => {
    const { store } = setup(), s = played();
    s.rank = 3; s.workPts = 316; s.workDays = 33; s.wallet = 481300; s.earned = 2_000_000; s.diff = 'hard';
    for (const st of STATION_IDS) s.xp[st] = 700;
    s.pay = { base: 128000, grade: 8000, tips: 9100, extra: 15000, days: 2 }; s.owned = { notebook: 1, nest: 2 }; s.wear.tag = 'tag_mint';
    s.gifts = { seongdo: { cookie: 2 } }; s.giftPending = { minjun: 'novel' }; s.giftWeek = { seongdo: 6, minjun: 7 }; s.bought = { snackDay: 32, shareWeek: 7, treatWeek: 6 };
    s.streak = { partner: 'seongdo', n: 2 }; s.review = { fails: 1 }; s.goalsDone = { fast: 4 }; s.lastGoal = 'fast'; s.lastLen = 'short';
    s.inc = { log: [{ id: 'rain', day: 30, choice: 'towel' }, { id: 'hoesik', day: 31, choice: null }], last: { rain: 30, hoesik: 31 }, lastCat: { weather: 30, social: 31 }, count: { rain: 2, hoesik: 1 }, streak: 2, quiet: 0, queue: [{ id: 'absent_return', day: 34, param: { who: 'minjun' } }] };
    s.today = { day: 33, incident: 'break_grill', param: { station: 'grill', rider: 'daeheon' }, choice: null, at: 0.31, goals: ['fast', 'nowaste', 'gradeA'], goal: 'fast', len: 'short', promo: 'fries', rider: null };
    s.weekly = { focus: 'training', launch: true, targetSold: 12, riderSwaps: 1, diffDays: { normal: 1, hard: 2 } };
    expect(store.write(1, s)).toMatchObject({ ok: true });
    const r = store.read(1);
    expect(r.status === 'ok' && r.data).toEqual(s);
  });
});

/** v5 가 쓰던 모양의 저장 (관계 축 필드가 없다). */
function v5Save(s: SaveData): Record<string, unknown> {
  const o: Record<string, unknown> = JSON.parse(JSON.stringify({ ...s, v: 5 }));
  for (const k of Object.keys(blankBondSave({}, BOND_CFG))) delete o[k];
  return o;
}
const axSum = (b: { trust: number; close: number; heart: number }) => b.trust + b.close + b.heart;

describe('v6 이관: 관계 축 (relationships.md 4.3, AC-R1)', () => {
  const fixtures: [string, (s: SaveData) => void][] = [
    ['새 게임', () => {}],
    ['단계 2 진행', s => { s.aff.minjun = BOND_CFG.rel2 + 3; s.seen.minjun = 4; s.flags.mj_box = true; s.daily.minjun_d2 = 1; s.before.minjun_b1 = 1; }],
    ['아홉 이야기 다 봄', s => { for (const c of CREW) { s.aff[c] = 61.5; s.seen[c] = 9; } s.weekend.seongdo_w1 = 1; s.dates.daeheon = { night: 2 }; s.flags.dh_rest = true; }],
  ];
  for (const [name, f] of fixtures) it(`${name}: 옛 칸은 그대로, 호감도는 새 문턱의 같은 자리로, 축의 합 = aff 의 정수 몫`, () => {
    const { mem, store } = setup(), s = played('축', 4, 3);
    f(s);
    const old = v5Save(s);
    mem.setItem(slotKey(1), sealed(5, old));
    const r = store.read(1);
    if (r.status !== 'ok') throw new Error(JSON.stringify(r));
    const d = r.data;
    expect(d.aff).toEqual(moved(old.aff as Record<string, number>));
    for (const k of ['seen', 'daily', 'before', 'weekend', 'dates', 'count'] as const) expect(d[k], k).toEqual(old[k]);
    for (const c of CREW) expect(axSum(d.bond[c]), c).toBe(Math.max(0, Math.floor(d.aff[c])));
    for (const c of CREW) expect(d.bond[c].strain).toBe(0);
    expect([d.v, d.partner, d.flags.v6_migrated, d.promises.length]).toEqual([SCHEMA_V, null, true, 0]);
    for (const f2 of Object.keys(old.flags as object)) expect(d.flagAt[f2], f2).toBe(0);
    expect(Object.keys(d.pair)).toHaveLength(CREW.length * (CREW.length - 1) / 2);
    expect(store.validate(d)).toBeNull();
  });
  it('이야기 9 를 본 크루는 이관한 날을 본 날로 친다 (E-01)', () => {
    const { mem, store } = setup(), s = played('구', 4, 3);
    s.seen.minjun = 9;
    mem.setItem(slotKey(1), sealed(5, v5Save(s)));
    const r = store.read(1);
    if (r.status !== 'ok') throw new Error('read');
    expect(r.data.seenAt).toEqual({ minjun9: 3 * WEEK_DAYS + 3 });
  });
  it('같은 v5 저장은 언제나 같은 v6 저장이 된다', () => {
    const a = setup(), b = setup(), s = v5Save(played());
    a.mem.setItem(slotKey(1), sealed(5, s)); b.mem.setItem(slotKey(1), sealed(5, s));
    expect(a.store.read(1)).toEqual(b.store.read(1));
  });
  it('v3 원본 → v4 → v5 → v6 를 차례로 거친다', () => {
    const { mem, store } = setup();
    mem.setItem(LEGACY_KEY, JSON.stringify({ name: '옛날', week: 2, day: 4, aff: { seongdo: 12 }, count: { seongdo: 6 }, seen: { seongdo: 9 }, dates: {}, flags: {}, grades: ['A'], sales: 5000, total: 700, stamina: 4 }));
    expect(store.migrateLegacy()).toEqual({ status: 'migrated', slot: 1 });
    const r = store.read(1);
    if (r.status !== 'ok') throw new Error('read');
    const d = r.data;
    expect([d.v, d.aff.seongdo, axSum(d.bond.seongdo), d.flags.v6_migrated, d.route.seongdo]).toEqual([SCHEMA_V, moved({ seongdo: 12 }).seongdo, moved({ seongdo: 12 }).seongdo, true, 'none']);
    expect(store.validate(d)).toBeNull();
  });
});

describe('v7 이관: 오른 관계 문턱 (relationships.md 3.5)', () => {
  /** v6 저장: 필드는 지금과 같고 호감도와 축이 옛 문턱의 값이다. */
  function v6Save(f: (s: SaveData) => void): SaveData {
    const s = played('칠', 4, 3); f(s); (s as Record<string, unknown>).v = 6;
    const weekly = s.weekly as unknown as Record<string, unknown>; delete weekly.diffDays; // 6 판에는 없던 칸
    return s;
  }
  function up(f: (s: SaveData) => void): SaveData {
    const { mem, store } = setup(); mem.setItem(slotKey(1), sealed(6, v6Save(f)));
    const r = store.read(1); if (r.status !== 'ok') throw new Error(JSON.stringify(r));
    expect(store.validate(r.data)).toBeNull();
    return r.data;
  }
  it('관계 단계와 답 장면의 자리가 내려가지 않는다: 옛 문턱에 딱 있던 저장은 새 문턱에 딱 있다', () => {
    const d = up(s => { s.aff.seongdo = 36; s.aff.minjun = 44; s.aff.daeheon = 20; s.aff.gwangsik = 19; });
    expect([d.aff.seongdo, d.aff.minjun, d.aff.daeheon]).toEqual([cutsOf('seongdo', BOND_CFG)[2], cutsOf('minjun', BOND_CFG)[3], cutsOf('daeheon', BOND_CFG)[1]]);
    expect(d.aff.gwangsik).toBeLessThan(cutsOf('gwangsik', BOND_CFG)[1]);
  });
  it('축은 늘어난 몫만큼 비율대로 늘고, 연애 길·서운함·연인은 그대로다', () => {
    const d = up(s => {
      s.aff.minjun = 50; s.bond.minjun = { ...s.bond.minjun, trust: 10, close: 10, heart: 30, strain: 2, base: 50 };
      s.route.minjun = 'dating'; s.routeAt.minjun = 12; s.partner = 'minjun'; s.partnerSince = 12;
    });
    expect(axSum(d.bond.minjun)).toBe(d.aff.minjun);
    expect(d.bond.minjun.heart).toBeGreaterThan(d.bond.minjun.trust * 2);
    expect([d.bond.minjun.strain, d.route.minjun, d.routeAt.minjun, d.partner, d.partnerSince]).toEqual([2, 'dating', 12, 'minjun', 12]);
  });
  it('난이도별 근무 수 칸이 없던 저장도 읽힌다', () => expect(up(() => {}).weekly.diffDays).toEqual({}));
});

describe('v6 검증: 관계 필드가 틀린 저장을 거른다', () => {
  const bad: [string, (s: SaveData) => void][] = [
    ['서운함이 10 초과', s => { s.bond.minjun.strain = 11; }],
    ['사귀는 크루가 둘', s => { s.route.minjun = 'dating'; s.route.seongdo = 'dating'; s.partner = 'minjun'; s.partnerSince = 3; }],
    ['partner 와 길이 다름', s => { s.partner = 'seongdo'; s.partnerSince = 3; s.route.minjun = 'dating'; }],
    ['쌍 키가 틀림', s => { s.pair['nobody|seongdo'] = { bond: 1, rival: 0 }; }],
    ['약속이 넷', s => { s.promises = [1, 2, 3, 4].map(i => ({ id: 'p' + i, crew: 'minjun', keep: 'pick:minjun', due: 9, made: 1 })); }],
    ['축 필드가 없음', s => { delete (s as Record<string, unknown>).bond; }],
  ];
  for (const [name, breakIt] of bad) it(`거부: ${name}`, () => {
    const { store } = setup(), s = played();
    breakIt(s);
    expect(store.validate(s)).not.toBeNull();
    expect(store.write(1, s)).toMatchObject({ ok: false, reason: 'invalid' });
  });
});
