// 저장소(src/save/store.ts): 왕복, 옛 저장 이관, 체크섬과 백업 복구, 쓰기 실패, 슬롯, 내보내기·가져오기, 마이그레이션 체인.
// 저장소는 메모리 구현으로 준다: 브라우저 없이 돈다.
import { describe, expect, it } from 'vitest';
import {
  LEGACY_BACKUP_KEY, LEGACY_KEY, MIGRATIONS, SCHEMA_V, SLOT_COUNT, backupKey, checksumOf, createSaveStore, slotKey,
} from '../../src/save/store';
import type { Migration, StorageLike } from '../../src/save/store';
import type { SaveData } from '../../src/core/types';

const CREW = ['seongdo', 'minjun', 'gwangsik', 'daeheon', 'yuna', 'rider'];
const STAMINA_START = 5, T0 = 1_700_000_000_000;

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
    sales: 0, total: 0, stamina: STAMINA_START, daily: {}, before: {}, weekend: {} };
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
  const store = createSaveStore({ storage: mem, crewIds: CREW, blank, now: () => (t += 1000), ...over });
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
  ];
  for (const [name, breakIt] of bad) {
    it(`거부: ${name}`, () => {
      const { mem, store } = setup(), s = played();
      breakIt(s);
      expect(store.write(1, s)).toMatchObject({ ok: false, reason: 'invalid' });
      expect(mem.getItem(slotKey(1))).toBeNull();
    });
  }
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
    expect(r.data.flags).toEqual({ banmal_seongdo: true, tut_done: true });
    expect(r.data.aff).toEqual({ seongdo: 60, minjun: 10, gwangsik: 0, daeheon: 0, yuna: 0, rider: 0 });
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
    const store = createSaveStore({ storage: null, crewIds: CREW, blank });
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
    const store = createSaveStore({ storage: bad, crewIds: CREW, blank });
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
  // 앞으로 버전이 오를 때의 모양: 4 → 5 는 필드 이름을 바꾸고, 5 → 6 은 새 필드를 만든다
  const migrations: Record<number, Migration> = {
    ...MIGRATIONS,
    4: s => { s.money = s.total; return s; },
    5: s => { s.rank = s.week > 2 ? 'senior' : 'junior'; return s; },
  };
  const blank6 = (name: string) => ({ ...blank(name), v: 6 });
  it('옛 버전을 한 단계씩 차례로 올린다 (3 → 4 → 5 → 6)', () => {
    const mem = new MemStorage();
    mem.setItem(LEGACY_KEY, JSON.stringify({ name: '옛날', week: 5, day: 3, aff: {}, count: {}, seen: { seongdo: 9 }, dates: {}, flags: {}, grades: [], sales: 0, total: 700, stamina: 4 }));
    const store = createSaveStore({ storage: mem, crewIds: CREW, blank: blank6, schemaV: 6, migrations });
    expect(store.migrateLegacy()).toEqual({ status: 'migrated', slot: 1 });
    const r = store.read(1);
    expect(r.status).toBe('ok');
    if (r.status !== 'ok') return;
    expect([r.data.v, r.data.seen.seongdo, r.data.flags.tut_done, r.data.money, r.data.rank]).toEqual([6, 4, true, 700, 'senior']);
  });
  it('지금 판(v4)이 쓴 슬롯을 새 판(v6)이 읽어 올린다', () => {
    const mem = new MemStorage(), s = played('가', 2, 2);
    createSaveStore({ storage: mem, crewIds: CREW, blank }).write(1, s);
    const next = createSaveStore({ storage: mem, crewIds: CREW, blank: blank6, schemaV: 6, migrations });
    const r = next.read(1);
    expect(r.status).toBe('ok');
    if (r.status !== 'ok') return;
    expect([r.data.v, r.data.money, r.data.rank, r.data.seen.seongdo]).toEqual([6, s.total, 'junior', 3]); // 3 → 4 규칙은 다시 돌지 않는다
    expect(next.write(1, r.data)).toMatchObject({ ok: true, changed: true }); // 올린 것을 새 버전 봉투로 다시 쓴다
    expect(JSON.parse(mem.getItem(slotKey(1))!).v).toBe(6);
  });
  it('중간 단계가 없으면 읽지 않는다', () => {
    const mem = new MemStorage();
    createSaveStore({ storage: mem, crewIds: CREW, blank }).write(1, played());
    const gap = createSaveStore({ storage: mem, crewIds: CREW, blank: blank6, schemaV: 6, migrations: { 5: migrations[5] } });
    expect(gap.read(1)).toEqual({ status: 'corrupt', reason: 'invalid' });
  });
  it('새 판이 쓴 저장을 옛 판은 newer 로 알아본다', () => {
    const mem = new MemStorage();
    createSaveStore({ storage: mem, crewIds: CREW, blank: blank6, schemaV: 6, migrations }).write(1, { ...played(), v: 6 });
    expect(createSaveStore({ storage: mem, crewIds: CREW, blank }).read(1)).toEqual({ status: 'corrupt', reason: 'newer' });
  });
});
